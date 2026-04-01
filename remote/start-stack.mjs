#!/usr/bin/env node

import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

const repoRoot = process.cwd();
const token =
  process.env.CODEX_REMOTE_BEARER_TOKEN || randomUUID().replaceAll('-', '');
const publicMode = (process.env.CODEX_REMOTE_STACK_PUBLIC || '0') !== '0';
const includeWeb = (process.env.CODEX_REMOTE_STACK_WEB || '1') !== '0';

const controlHost =
  process.env.CODEX_REMOTE_CONTROL_HOST || (publicMode ? '0.0.0.0' : '127.0.0.1');
const controlPort = Number(process.env.CODEX_REMOTE_CONTROL_PORT || '9250');
const defaultPairingTtlMs = 24 * 60 * 60 * 1000;
const pairingTtlMs = Number(process.env.CODEX_REMOTE_PAIRING_TTL_MS || `${defaultPairingTtlMs}`);
const fixedPairingCode = Object.prototype.hasOwnProperty.call(
  process.env,
  'CODEX_REMOTE_FIXED_PAIRING_CODE'
)
  ? process.env.CODEX_REMOTE_FIXED_PAIRING_CODE ?? ''
  : '158200';
const bridgeHost = process.env.CODEX_REMOTE_BRIDGE_HOST || '127.0.0.1';
const bridgePort = Number(process.env.CODEX_REMOTE_BRIDGE_PORT || '9240');
const webHost =
  process.env.CODEX_REMOTE_WEB_HOST || (publicMode ? '0.0.0.0' : '127.0.0.1');
const webPort = Number(process.env.CODEX_REMOTE_WEB_PORT || '9312');
const agentStatePath =
  process.env.CODEX_REMOTE_AGENT_STATE ||
  path.join(repoRoot, 'remote', '.state', 'relay-agent.json');

const children = [];

function log(message, extra = {}) {
  process.stderr.write(
    `${JSON.stringify({ at: new Date().toISOString(), message, ...extra })}\n`
  );
}

function prefixStream(stream, label) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.length > 0) {
        process.stderr.write(`[${label}] ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stderr.write(`[${label}] ${buffer}\n`);
    }
  });
}

function spawnManaged(label, command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd: repoRoot,
    env: {
      ...process.env,
      CODEX_REMOTE_BEARER_TOKEN: token,
      CODEX_REMOTE_CONTROL_HOST: controlHost,
      CODEX_REMOTE_CONTROL_PORT: String(controlPort),
      CODEX_REMOTE_FIXED_PAIRING_CODE: fixedPairingCode,
      CODEX_REMOTE_BRIDGE_HOST: bridgeHost,
      CODEX_REMOTE_BRIDGE_PORT: String(bridgePort),
      CODEX_REMOTE_WEB_HOST: webHost,
      CODEX_REMOTE_WEB_PORT: String(webPort),
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  prefixStream(child.stdout, label);
  prefixStream(child.stderr, label);
  child.on('exit', (code, signal) => {
    log('stack child exited', { label, code, signal });
  });
  children.push(child);
  return child;
}

async function waitForJson(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return await response.json();
      }
    } catch {
      // retry until timeout
    }
    await delay(250);
  }
  throw new Error(`timed out waiting for ${url}`);
}

async function waitForAgent(statePath, controlUrl, timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const stats = await fs.stat(statePath);
      const state = JSON.parse(await fs.readFile(statePath, 'utf8'));
      if (state?.deviceId && state?.deviceSecret) {
        const meUrl = new URL('/api/desktop/me', controlUrl);
        meUrl.searchParams.set('deviceId', state.deviceId);
        meUrl.searchParams.set('deviceSecret', state.deviceSecret);
        const response = await fetch(meUrl);
        if (response.ok) {
          const payload = await response.json();
          const lastSeenAt = Date.parse(payload.device?.lastSeenAt || '');
          const pairingCode = payload.device?.pairingCode || null;
          const pairingExpiresAt = Date.parse(payload.device?.pairingExpiresAt || '');
          if (
            stats.mtimeMs >= startedAt - 1000 &&
            Number.isFinite(lastSeenAt) &&
            lastSeenAt >= startedAt - 1000 &&
            pairingCode &&
            Number.isFinite(pairingExpiresAt) &&
            pairingExpiresAt - Date.now() >= pairingTtlMs * 0.9
          ) {
            return {
              deviceId: state.deviceId,
              deviceSecret: state.deviceSecret,
              payload,
            };
          }
        }
      }
    } catch {
      // retry until timeout
    }
    await delay(500);
  }
  throw new Error(`timed out waiting for relay agent registration in ${statePath}`);
}

function collectLanUrls(port) {
  const urls = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        urls.push(`http://${entry.address}:${port}`);
      }
    }
  }
  return Array.from(new Set(urls)).sort();
}

async function shutdown(exitCode = 0) {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  await delay(200);
  process.exit(exitCode);
}

async function main() {
  spawnManaged('control', process.execPath, ['remote/relay-control-plane.mjs']);
  spawnManaged('bridge', process.execPath, ['remote/desktop-bridge.mjs']);
  spawnManaged('agent', process.execPath, ['remote/bridge-relay-agent.mjs']);
  if (includeWeb) {
    spawnManaged('web', process.execPath, ['serve.mjs']);
  }

  const controlUrl = `http://127.0.0.1:${controlPort}`;
  const bridgeUrl = `http://127.0.0.1:${bridgePort}`;
  const webUrl = `http://127.0.0.1:${webPort}`;

  const [, bridgeHealth, agentStatus] = await Promise.all([
    waitForJson(`${controlUrl}/healthz`),
    waitForJson(`${bridgeUrl}/healthz`),
    waitForAgent(agentStatePath, controlUrl),
    ...(includeWeb ? [waitForJson(`${webUrl}/healthz`)] : []),
  ]);
  const controlHealth = await waitForJson(`${controlUrl}/healthz`);

  process.stdout.write(`Control-plane: ${controlUrl}\n`);
  process.stdout.write('Control impl:  node\n');
  process.stdout.write(`Bridge:        ${bridgeUrl}\n`);
  if (includeWeb) {
    process.stdout.write(`Web client:    ${webUrl}\n`);
  }
  process.stdout.write(
    `Pairing mode:  ${
      fixedPairingCode && fixedPairingCode.trim().length > 0
        ? `fixed ${fixedPairingCode}`
        : 'random'
    }\n`
  );
  if (publicMode) {
    for (const lanUrl of collectLanUrls(controlPort)) {
      process.stdout.write(`LAN control:   ${lanUrl}\n`);
    }
    if (includeWeb) {
      for (const lanUrl of collectLanUrls(webPort)) {
        process.stdout.write(`LAN web:       ${lanUrl}\n`);
      }
    }
  }
  process.stdout.write(`Bearer token:  ${token}\n`);
  process.stdout.write(`Device ID:     ${agentStatus.deviceId}\n`);
  process.stdout.write(
    `Pairing code:  ${agentStatus.payload.device?.pairingCode || 'unavailable'}\n`
  );
  process.stdout.write(
    `Expires at:    ${agentStatus.payload.device?.pairingExpiresAt || 'unavailable'}\n`
  );
  if (agentStatus.payload.device?.fixedPairingCode) {
    process.stdout.write(
      `Fixed code:    ${agentStatus.payload.device.fixedPairingCode}\n`
    );
  }
  process.stdout.write('\n');
  process.stdout.write('Health summary:\n');
  process.stdout.write(
    `${JSON.stringify(
      {
        control: controlHealth.counts,
        bridge: {
          appServerReachable: bridgeHealth.appServer?.reachable,
          managedByBridge: bridgeHealth.appServer?.managedByBridge,
          startupMode: bridgeHealth.appServer?.startupMode,
          readyForFirstSession: bridgeHealth.appServer?.readyForFirstSession,
          sessions: bridgeHealth.sessions?.length || 0,
        },
      },
      null,
      2
    )}\n`
  );
  process.stdout.write('\nPress Ctrl+C to stop the stack.\n');
}

process.on('SIGINT', () => {
  shutdown(0).catch((error) => {
    log('failed to stop stack cleanly', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  shutdown(0).catch((error) => {
    log('failed to stop stack cleanly', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  });
});

main().catch(async (error) => {
  log('failed to start remote stack', {
    error: error instanceof Error ? error.message : String(error),
  });
  await shutdown(1);
});
