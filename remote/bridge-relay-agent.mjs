#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

const CONTROL_URL =
  process.env.CODEX_REMOTE_CONTROL_URL || 'http://127.0.0.1:9250';
const CONTROL_WS_URL =
  process.env.CODEX_REMOTE_CONTROL_WS_URL || deriveControlWsUrl(CONTROL_URL);
const BRIDGE_URL =
  process.env.CODEX_REMOTE_LOCAL_BRIDGE_URL || 'http://127.0.0.1:9240';
const BRIDGE_TOKEN = process.env.CODEX_REMOTE_BEARER_TOKEN || '';
const DEVICE_NAME = process.env.CODEX_REMOTE_DEVICE_NAME || 'codex-desktop';
const STATE_PATH =
  process.env.CODEX_REMOTE_AGENT_STATE ||
  path.join(process.cwd(), 'remote', '.state', 'relay-agent.json');
const HEARTBEAT_INTERVAL_MS = Number(
  process.env.CODEX_REMOTE_AGENT_HEARTBEAT_MS || '30000'
);

const bridgeSessions = new Map();
const bridgeEventControllers = new Map();

function log(message, extra = {}) {
  process.stderr.write(
    `${JSON.stringify({ at: new Date().toISOString(), message, ...extra })}\n`
  );
}

function deriveControlWsUrl(controlUrl) {
  const url = new URL('/api/desktop/connect', controlUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}

async function ensureDir(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function readState() {
  try {
    return JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
  } catch {
    return null;
  }
}

async function writeState(state) {
  await ensureDir(STATE_PATH);
  await fs.writeFile(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
}

async function postJson(url, body, extraHeaders = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const error = new Error(`${response.status} ${response.statusText}: ${text}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function deleteJson(url, extraHeaders = {}) {
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      ...extraHeaders,
    },
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const error = new Error(`${response.status} ${response.statusText}: ${text}`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function isInvalidDeviceCredentials(error) {
  return (
    error?.status === 401 ||
    error?.payload?.error === 'invalid_device_credentials' ||
    error?.code === 'invalid_device_credentials'
  );
}

async function createBridgeSession() {
  const response = await postJson(
    `${BRIDGE_URL}/v1/sessions`,
    {},
    { authorization: `Bearer ${BRIDGE_TOKEN}` }
  );

  return {
    bridgeSessionId: response.session.id,
    initializeResponse: response.initializeResponse,
  };
}

async function closeBridgeSession(bridgeSessionId) {
  await deleteJson(`${BRIDGE_URL}/v1/sessions/${bridgeSessionId}`, {
    authorization: `Bearer ${BRIDGE_TOKEN}`,
  });
}

async function bridgeRequest(bridgeSessionId, message) {
  return await postJson(
    `${BRIDGE_URL}/v1/sessions/${bridgeSessionId}/request`,
    message,
    { authorization: `Bearer ${BRIDGE_TOKEN}` }
  );
}

async function bridgeNotify(bridgeSessionId, message) {
  return await postJson(
    `${BRIDGE_URL}/v1/sessions/${bridgeSessionId}/notify`,
    message,
    { authorization: `Bearer ${BRIDGE_TOKEN}` }
  );
}

async function bridgeRespond(bridgeSessionId, message) {
  return await postJson(
    `${BRIDGE_URL}/v1/sessions/${bridgeSessionId}/respond`,
    message,
    { authorization: `Bearer ${BRIDGE_TOKEN}` }
  );
}

async function consumeSse(url, { headers = {}, signal, onEvent }) {
  const response = await fetch(url, { headers, signal });
  if (!response.ok || !response.body) {
    const error = new Error(`failed SSE connect: ${response.status} ${response.statusText}`);
    error.status = response.status;
    throw error;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });

    while (true) {
      const boundary = buffer.indexOf('\n\n');
      if (boundary === -1) {
        break;
      }

      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      const lines = rawEvent.split('\n');
      const eventName =
        lines.find((line) => line.startsWith('event: '))?.slice('event: '.length) ||
        'message';
      const dataLines = lines
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice('data: '.length));

      if (dataLines.length === 0 || eventName === 'ping') {
        continue;
      }

      const data = dataLines.join('\n');
      await onEvent({
        event: eventName,
        data: JSON.parse(data),
      });
    }
  }
}

function sendRelayMessage(websocket, payload) {
  if (!websocket || websocket.readyState !== WebSocket.OPEN) {
    throw new Error('relay websocket is not open');
  }
  websocket.send(JSON.stringify(payload));
}

async function forwardBridgeEvents(websocket, remoteSessionId, bridgeSessionId, signal) {
  const controller = new AbortController();
  bridgeEventControllers.set(remoteSessionId, controller);
  signal.addEventListener('abort', () => controller.abort(), { once: true });

  try {
    await consumeSse(`${BRIDGE_URL}/v1/sessions/${bridgeSessionId}/events`, {
      headers: {
        authorization: `Bearer ${BRIDGE_TOKEN}`,
      },
      signal: controller.signal,
      onEvent: async ({ data: envelope }) => {
        if (!envelope || typeof envelope !== 'object' || envelope.event == null) {
          return;
        }

        sendRelayMessage(websocket, {
          type: 'event',
          remoteSessionId,
          bridgeSessionId,
          payload: envelope.event,
        });
      },
    });
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }
    log('bridge event forwarder stopped', {
      remoteSessionId,
      bridgeSessionId,
      error: error instanceof Error ? error.message : String(error),
    });
  } finally {
    if (bridgeEventControllers.get(remoteSessionId) === controller) {
      bridgeEventControllers.delete(remoteSessionId);
    }
  }
}

async function ensureRemoteSession(websocket, remoteSessionId, signal) {
  let session = bridgeSessions.get(remoteSessionId);
  if (!session) {
    session = await createBridgeSession();
    bridgeSessions.set(remoteSessionId, session);
    sendRelayMessage(websocket, {
      type: 'session.bound',
      remoteSessionId,
      bridgeSessionId: session.bridgeSessionId,
    });
    forwardBridgeEvents(websocket, remoteSessionId, session.bridgeSessionId, signal).catch(
      (error) => {
        log('failed to forward bridge events', {
          remoteSessionId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    );
  }
  return session;
}

async function closeRemoteSession(remoteSessionId) {
  const controller = bridgeEventControllers.get(remoteSessionId);
  if (controller) {
    controller.abort();
    bridgeEventControllers.delete(remoteSessionId);
  }

  const session = bridgeSessions.get(remoteSessionId) || null;
  if (!session) {
    return;
  }

  bridgeSessions.delete(remoteSessionId);
  try {
    await closeBridgeSession(session.bridgeSessionId);
  } catch (error) {
    log('failed to close bridge session', {
      remoteSessionId,
      bridgeSessionId: session.bridgeSessionId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function clearBridgeSessions() {
  const tasks = [];
  for (const controller of bridgeEventControllers.values()) {
    controller.abort();
  }
  bridgeEventControllers.clear();

  for (const session of bridgeSessions.values()) {
    tasks.push(
      closeBridgeSession(session.bridgeSessionId).catch((error) => {
        log('failed to close bridge session', {
          bridgeSessionId: session.bridgeSessionId,
          error: error instanceof Error ? error.message : String(error),
        });
      })
    );
  }
  bridgeSessions.clear();
  await Promise.allSettled(tasks);
}

async function sendBridgeFailure(websocket, message, session, errorCode, error) {
  sendRelayMessage(websocket, {
    type: 'response',
    remoteSessionId: message.remoteSessionId,
    requestId: message.requestId,
    bridgeSessionId: session?.bridgeSessionId || null,
    error: errorCode,
    payload: {
      error: errorCode,
      message: error instanceof Error ? error.message : String(error),
    },
  });
}

async function handleDesktopMessage(websocket, signal, message) {
  if (!message || typeof message.type !== 'string') {
    return;
  }

  if (message.type === 'connected' || message.type === 'ping') {
    if (message.type === 'ping') {
      sendRelayMessage(websocket, { type: 'pong' });
    }
    return;
  }

  if (message.type === 'session.created') {
    try {
      await ensureRemoteSession(websocket, message.remoteSessionId, signal);
    } catch (error) {
      log('failed to create local bridge session for remote session', {
        remoteSessionId: message.remoteSessionId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  if (message.type === 'session.closed') {
    await closeRemoteSession(message.remoteSessionId);
    return;
  }

  if (message.type === 'request') {
    let session = null;
    try {
      session = await ensureRemoteSession(websocket, message.remoteSessionId, signal);
      const response = await bridgeRequest(session.bridgeSessionId, {
        method: message.method,
        params: message.params,
      });

      sendRelayMessage(websocket, {
        type: 'response',
        remoteSessionId: message.remoteSessionId,
        requestId: message.requestId,
        bridgeSessionId: session.bridgeSessionId,
        payload: response,
      });
    } catch (error) {
      await sendBridgeFailure(
        websocket,
        message,
        session,
        'bridge_request_failed',
        error
      );
    }
    return;
  }

  if (message.type === 'notify') {
    try {
      const session = await ensureRemoteSession(websocket, message.remoteSessionId, signal);
      await bridgeNotify(session.bridgeSessionId, {
        method: message.method,
        params: message.params,
      });
    } catch (error) {
      log('failed to forward desktop notify to local bridge', {
        remoteSessionId: message.remoteSessionId,
        method: message.method,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  if (message.type === 'respond') {
    try {
      const session = await ensureRemoteSession(websocket, message.remoteSessionId, signal);
      await bridgeRespond(session.bridgeSessionId, {
        id: message.requestId ?? message.id,
        ...(Object.prototype.hasOwnProperty.call(message, 'result') && message.result !== null
          ? { result: message.result }
          : {}),
        ...(Object.prototype.hasOwnProperty.call(message, 'error') && message.error !== null
          ? { error: message.error }
          : {}),
      });
    } catch (error) {
      log('failed to forward desktop response to local bridge', {
        remoteSessionId: message.remoteSessionId,
        requestId: message.requestId ?? message.id ?? null,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }
}

async function registerDevice() {
  const state = await readState();
  const payload = {
    deviceName: DEVICE_NAME,
    ...(state?.deviceId ? { deviceId: state.deviceId } : {}),
    ...(state?.deviceSecret ? { deviceSecret: state.deviceSecret } : {}),
  };

  const response = await postJson(`${CONTROL_URL}/api/desktop/register`, payload);
  await writeState({
    deviceId: response.deviceId,
    deviceSecret: response.deviceSecret,
  });

  return response;
}

async function registerDeviceWithRetry() {
  while (true) {
    try {
      return await registerDevice();
    } catch (error) {
      if (isInvalidDeviceCredentials(error)) {
        await writeState({});
      }
      log('device registration failed; retrying', {
        error: error instanceof Error ? error.message : String(error),
      });
      await delay(2000);
    }
  }
}

async function runRelayWebSocket(deviceAuth) {
  await clearBridgeSessions();

  const url = new URL(CONTROL_WS_URL);
  url.searchParams.set('deviceId', deviceAuth.deviceId);
  url.searchParams.set('deviceSecret', deviceAuth.deviceSecret);

  const websocket = new WebSocket(url);
  const controller = new AbortController();

  return await new Promise((resolve, reject) => {
    let settled = false;
    let heartbeat = null;

    const finish = async (error = null) => {
      if (settled) {
        return;
      }
      settled = true;
      controller.abort();
      if (heartbeat) {
        clearInterval(heartbeat);
      }
      try {
        websocket.close();
      } catch {}
      await clearBridgeSessions();
      if (error) {
        reject(error);
        return;
      }
      resolve();
    };

    websocket.addEventListener('open', () => {
      heartbeat = setInterval(() => {
        try {
          sendRelayMessage(websocket, { type: 'heartbeat' });
        } catch (error) {
          finish(error);
        }
      }, HEARTBEAT_INTERVAL_MS);
      heartbeat.unref?.();
      try {
        sendRelayMessage(websocket, { type: 'ready' });
      } catch (error) {
        finish(error);
      }
    });

    websocket.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(String(event.data));
        if (message.type === 'unauthorized') {
          const error = new Error(message.error || 'invalid_device_credentials');
          error.code = 'invalid_device_credentials';
          finish(error);
          return;
        }
        if (message.type === 'connected') {
          log('desktop relay websocket connected', {
            deviceId: deviceAuth.deviceId,
            relayUrl: CONTROL_WS_URL,
          });
          return;
        }
        handleDesktopMessage(websocket, controller.signal, message).catch((error) => {
          log('failed to handle relay websocket message', {
            error: error instanceof Error ? error.message : String(error),
          });
        });
      } catch (error) {
        finish(error);
      }
    });

    websocket.addEventListener('close', () => {
      finish(new Error('relay websocket closed'));
    });

    websocket.addEventListener('error', () => {
      finish(new Error('relay websocket error'));
    });
  });
}

async function run() {
  if (!BRIDGE_TOKEN) {
    throw new Error('CODEX_REMOTE_BEARER_TOKEN is required for the local bridge');
  }

  while (true) {
    const registration = await registerDeviceWithRetry();
    const deviceAuth = {
      deviceId: registration.deviceId,
      deviceSecret: registration.deviceSecret,
    };

    log('desktop relay agent registered', {
      deviceId: registration.deviceId,
      deviceName: registration.deviceName,
      pairingCode: registration.pairingCode,
      pairingExpiresAt: registration.pairingExpiresAt,
      fixedPairingCode: registration.fixedPairingCode || null,
      controlUrl: CONTROL_URL,
      controlWsUrl: CONTROL_WS_URL,
      bridgeUrl: BRIDGE_URL,
      statePath: STATE_PATH,
    });

    try {
      await runRelayWebSocket(deviceAuth);
    } catch (error) {
      if (isInvalidDeviceCredentials(error)) {
        await writeState({});
        log('device credentials were rejected; re-registering with a new device identity', {
          error: error instanceof Error ? error.message : String(error),
        });
      } else {
        log('relay agent loop failed; retrying registration', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
      await delay(1000);
    }
  }
}

run().catch((error) => {
  log('relay agent failed', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
