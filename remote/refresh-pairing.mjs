#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const CONTROL_URL =
  process.env.CODEX_REMOTE_CONTROL_URL || 'http://127.0.0.1:9250';
const STATE_PATH =
  process.env.CODEX_REMOTE_AGENT_STATE ||
  path.join(process.cwd(), 'remote', '.state', 'relay-agent.json');

async function readState() {
  const text = await fs.readFile(STATE_PATH, 'utf8');
  return JSON.parse(text);
}

async function main() {
  const state = await readState();
  if (!state?.deviceId || !state?.deviceSecret) {
    throw new Error(
      `missing device credentials in ${STATE_PATH}; start the relay agent first`
    );
  }

  const response = await fetch(`${CONTROL_URL}/api/desktop/pairing/refresh`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      deviceId: state.deviceId,
      deviceSecret: state.deviceSecret,
    }),
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(
      `pairing refresh failed: ${response.status} ${response.statusText}: ${text}`
    );
  }

  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

main().catch((error) => {
  process.stderr.write(
    `${JSON.stringify(
      {
        at: new Date().toISOString(),
        message: 'pairing refresh failed',
        error: error instanceof Error ? error.message : String(error),
        controlUrl: CONTROL_URL,
        statePath: STATE_PATH,
      },
      null,
      2
    )}\n`
  );
  process.exit(1);
});
