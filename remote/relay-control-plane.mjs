#!/usr/bin/env node

import { createHash, createHmac, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const CONTROL_HOST = process.env.CODEX_REMOTE_CONTROL_HOST || '127.0.0.1';
const CONTROL_PORT = Number(process.env.CODEX_REMOTE_CONTROL_PORT || '9250');
const DEFAULT_PAIRING_TTL_MS = 24 * 60 * 60 * 1000;
const PAIRING_CODE_LENGTH = 6;
const PAIRING_CODE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const PAIRING_TTL_MS = Number(
  process.env.CODEX_REMOTE_PAIRING_TTL_MS || `${DEFAULT_PAIRING_TTL_MS}`
);
const FIXED_PAIRING_CODE = normalizeFixedPairingCode(
  process.env.CODEX_REMOTE_FIXED_PAIRING_CODE
);
const HEARTBEAT_STALE_MS = Number(
  process.env.CODEX_REMOTE_HEARTBEAT_STALE_MS || `${90 * 1000}`
);
const REQUEST_TTL_MS = Number(
  process.env.CODEX_REMOTE_REQUEST_TTL_MS || `${5 * 60 * 1000}`
);
const SESSION_IDLE_TTL_MS = Number(
  process.env.CODEX_REMOTE_SESSION_IDLE_TTL_MS || `${12 * 60 * 60 * 1000}`
);
const STATE_PATH =
  process.env.CODEX_REMOTE_CONTROL_STATE ||
  path.join(process.cwd(), 'remote', '.state', 'control-plane.json');
const FEISHU_WEBHOOK_URL = String(process.env.CODEX_REMOTE_FEISHU_WEBHOOK_URL || '').trim();
const FEISHU_WEBHOOK_SECRET = String(process.env.CODEX_REMOTE_FEISHU_WEBHOOK_SECRET || '').trim();
const FEISHU_WEB_OPEN_URL = String(
  process.env.CODEX_REMOTE_FEISHU_WEB_OPEN_URL || process.env.CODEX_REMOTE_PUBLIC_WEB_URL || ''
).trim();
const FEISHU_DEBUG_DRY_RUN =
  (process.env.CODEX_REMOTE_FEISHU_DEBUG_DRY_RUN || '0') !== '0';
const FEISHU_NOTIFY_ON_TURN_COMPLETED =
  FEISHU_WEBHOOK_URL && (process.env.CODEX_REMOTE_FEISHU_NOTIFY_ON_TURN_COMPLETED || '1') !== '0';
const FEISHU_NOTIFICATION_TTL_MS = Number(
  process.env.CODEX_REMOTE_FEISHU_NOTIFICATION_TTL_MS || `${24 * 60 * 60 * 1000}`
);
const BACKLOG_LIMIT = 200;
const AGENT_WS_PATH = '/api/desktop/connect';
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const devices = new Map();
const users = new Map();
const mobileClients = new Map();
const remoteSessions = new Map();
const requests = new Map();
const agentConnections = new Map();
const deliveredFeishuNotifications = new Map();
const feishuDebugState = {
  attempts: 0,
  sent: 0,
  deduped: 0,
  dryRun: 0,
  lastEventMethod: null,
  lastThreadId: null,
  lastAt: null,
};

let persistTimer = null;
const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'Authorization, Content-Type',
};

class EventChannel {
  constructor(limit = BACKLOG_LIMIT) {
    this.limit = limit;
    this.backlog = [];
    this.clients = new Set();
  }

  publish(payload) {
    this.backlog.push(payload);
    if (this.backlog.length > this.limit) {
      this.backlog.shift();
    }

    for (const res of this.clients) {
      writeSse(res, payload);
    }
  }

  attach(res) {
    this.clients.add(res);
    for (const item of this.backlog) {
      writeSse(res, item);
    }
  }

  detach(res) {
    this.clients.delete(res);
  }

  closeAll() {
    for (const res of this.clients) {
      try {
        res.end();
      } catch {}
    }
    this.clients.clear();
  }
}

class WebSocketConnection {
  constructor(socket, head = Buffer.alloc(0)) {
    this.socket = socket;
    this.buffer = head;
    this.closed = false;
    this.messageHandlers = new Set();
    this.closeHandlers = new Set();

    this.socket.on('data', (chunk) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      this.flushFrames();
    });
    this.socket.on('close', () => {
      this.finishClose();
    });
    this.socket.on('end', () => {
      this.finishClose();
    });
    this.socket.on('error', () => {
      this.finishClose();
    });
  }

  onMessage(handler) {
    this.messageHandlers.add(handler);
  }

  onClose(handler) {
    this.closeHandlers.add(handler);
  }

  sendJson(payload) {
    this.sendFrame(0x1, Buffer.from(JSON.stringify(payload), 'utf8'));
  }

  sendPong(payload = Buffer.alloc(0)) {
    this.sendFrame(0xA, payload);
  }

  close(code = 1000, reason = '') {
    if (this.closed) {
      return;
    }

    const reasonBuffer = Buffer.from(reason, 'utf8');
    const payload = Buffer.alloc(2 + reasonBuffer.length);
    payload.writeUInt16BE(code, 0);
    reasonBuffer.copy(payload, 2);
    this.sendFrame(0x8, payload);
    this.socket.end();
    this.finishClose();
  }

  sendFrame(opcode, payload) {
    if (this.closed) {
      throw new Error('websocket closed');
    }

    const length = payload.length;
    let header = null;
    if (length < 126) {
      header = Buffer.alloc(2);
      header[1] = length;
    } else if (length < 65536) {
      header = Buffer.alloc(4);
      header[1] = 126;
      header.writeUInt16BE(length, 2);
    } else {
      header = Buffer.alloc(10);
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(length), 2);
    }
    header[0] = 0x80 | opcode;
    this.socket.write(Buffer.concat([header, payload]));
  }

  flushFrames() {
    while (true) {
      const frame = this.parseFrame();
      if (!frame) {
        return;
      }

      if (frame.opcode === 0x8) {
        this.close();
        return;
      }
      if (frame.opcode === 0x9) {
        this.sendPong(frame.payload);
        continue;
      }
      if (frame.opcode === 0xA) {
        continue;
      }
      if (frame.opcode !== 0x1) {
        this.close(1003, 'unsupported frame');
        return;
      }

      const text = frame.payload.toString('utf8');
      for (const handler of this.messageHandlers) {
        handler(text);
      }
    }
  }

  parseFrame() {
    if (this.buffer.length < 2) {
      return null;
    }

    const first = this.buffer[0];
    const second = this.buffer[1];
    const fin = (first & 0x80) !== 0;
    const opcode = first & 0x0f;
    const masked = (second & 0x80) !== 0;
    let payloadLength = second & 0x7f;
    let offset = 2;

    if (!fin) {
      this.close(1003, 'fragmented frames unsupported');
      return null;
    }

    if (payloadLength === 126) {
      if (this.buffer.length < offset + 2) {
        return null;
      }
      payloadLength = this.buffer.readUInt16BE(offset);
      offset += 2;
    } else if (payloadLength === 127) {
      if (this.buffer.length < offset + 8) {
        return null;
      }
      const length = this.buffer.readBigUInt64BE(offset);
      if (length > BigInt(Number.MAX_SAFE_INTEGER)) {
        this.close(1009, 'frame too large');
        return null;
      }
      payloadLength = Number(length);
      offset += 8;
    }

    const maskLength = masked ? 4 : 0;
    if (this.buffer.length < offset + maskLength + payloadLength) {
      return null;
    }

    const maskingKey = masked ? this.buffer.subarray(offset, offset + 4) : null;
    offset += maskLength;
    const payload = this.buffer.subarray(offset, offset + payloadLength);
    this.buffer = this.buffer.subarray(offset + payloadLength);

    if (!masked && opcode !== 0x8 && opcode !== 0x9 && opcode !== 0xA) {
      this.close(1002, 'client frames must be masked');
      return null;
    }

    if (masked && maskingKey) {
      for (let index = 0; index < payload.length; index += 1) {
        payload[index] ^= maskingKey[index % 4];
      }
    }

    return { opcode, payload };
  }

  finishClose() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    for (const handler of this.closeHandlers) {
      handler();
    }
  }
}

function nowIso() {
  return new Date().toISOString();
}

function log(message, extra = {}) {
  process.stderr.write(
    `${JSON.stringify({ at: nowIso(), message, ...extra })}\n`
  );
}

function generateSecret() {
  return randomUUID().replaceAll('-', '');
}

function normalizeFixedPairingCode(value) {
  const normalized = String(value || '').trim();
  if (!normalized) {
    return null;
  }
  if (new RegExp(`^[A-Za-z0-9]{${PAIRING_CODE_LENGTH}}$`).test(normalized)) {
    return normalized;
  }
  process.stderr.write(
    `[remote-control-plane] ignoring invalid CODEX_REMOTE_FIXED_PAIRING_CODE=${JSON.stringify(
      normalized
    )}; expected exactly ${PAIRING_CODE_LENGTH} ASCII letters or digits\n`
  );
  return null;
}

function generatePairingCode() {
  let code = '';
  for (let index = 0; index < PAIRING_CODE_LENGTH; index += 1) {
    const nextIndex = Math.floor(Math.random() * PAIRING_CODE_ALPHABET.length);
    code += PAIRING_CODE_ALPHABET[nextIndex];
  }
  return code;
}

async function ensureStateDir() {
  await fs.mkdir(path.dirname(STATE_PATH), { recursive: true });
}

function serializeState() {
  return {
    devices: Array.from(devices.values()).map((device) => ({
      deviceId: device.deviceId,
      deviceSecret: device.deviceSecret,
      deviceName: device.deviceName,
      createdAt: device.createdAt,
      lastSeenAt: device.lastSeenAt,
      pairingCode: device.pairingCode,
      pairingExpiresAt: device.pairingExpiresAt,
      authorizedUserIds: Array.from(device.authorizedUserIds),
    })),
    users: Array.from(users.values()).map((user) => ({
      userId: user.userId,
      displayName: user.displayName,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deviceIds: Array.from(user.deviceIds),
      mobileTokens: Array.from(user.mobileTokens),
    })),
    mobileClients: Array.from(mobileClients.values()).map((client) => ({
      mobileToken: client.mobileToken,
      userId: client.userId,
      clientName: client.clientName,
      createdAt: client.createdAt,
      updatedAt: client.updatedAt,
    })),
  };
}

async function persistState() {
  persistTimer = null;
  await ensureStateDir();
  await fs.writeFile(STATE_PATH, `${JSON.stringify(serializeState(), null, 2)}\n`, 'utf8');
}

function schedulePersist() {
  if (persistTimer) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    persistState().catch((error) => {
      log('failed to persist control-plane state', {
        error: error instanceof Error ? error.message : String(error),
        statePath: STATE_PATH,
      });
    });
  }, 100);
  persistTimer.unref?.();
}

async function loadState() {
  let parsed = null;
  try {
    parsed = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      log('failed to read control-plane state; starting fresh', {
        error: error instanceof Error ? error.message : String(error),
        statePath: STATE_PATH,
      });
    }
    return;
  }

  for (const raw of parsed.devices || []) {
    devices.set(raw.deviceId, {
      deviceId: raw.deviceId,
      deviceSecret: raw.deviceSecret,
      deviceName: raw.deviceName,
      createdAt: raw.createdAt,
      lastSeenAt: raw.lastSeenAt,
      pairingCode: raw.pairingCode,
      pairingExpiresAt: raw.pairingExpiresAt,
      authorizedUserIds: new Set(raw.authorizedUserIds || []),
    });
  }

  for (const raw of parsed.users || []) {
    users.set(raw.userId, {
      userId: raw.userId,
      displayName: raw.displayName,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      deviceIds: new Set(raw.deviceIds || []),
      mobileTokens: new Set(raw.mobileTokens || []),
    });
  }

  for (const raw of parsed.mobileClients || []) {
    mobileClients.set(raw.mobileToken, {
      mobileToken: raw.mobileToken,
      userId: raw.userId,
      clientName: raw.clientName,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  log('loaded control-plane state', {
    statePath: STATE_PATH,
    devices: devices.size,
    users: users.size,
    mobileClients: mobileClients.size,
  });
}

function userPublic(user) {
  return {
    userId: user.userId,
    displayName: user.displayName,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    deviceCount: user.deviceIds.size,
  };
}

function clientPublic(mobileClient) {
  return {
    clientName: mobileClient.clientName,
    createdAt: mobileClient.createdAt,
    updatedAt: mobileClient.updatedAt,
  };
}

function devicePublicForMobile(device) {
  return {
    deviceId: device.deviceId,
    deviceName: device.deviceName,
    createdAt: device.createdAt,
    lastSeenAt: device.lastSeenAt,
    online: isDeviceOnline(device),
  };
}

function devicePublicForDesktop(device) {
  return {
    ...devicePublicForMobile(device),
    pairingCode: device.pairingCode,
    pairingExpiresAt: device.pairingExpiresAt,
    fixedPairingCode: FIXED_PAIRING_CODE,
    authorizedUserCount: device.authorizedUserIds.size,
  };
}

function sessionPublic(session, options = {}) {
  return {
    remoteSessionId: session.remoteSessionId,
    userId: session.userId,
    deviceId: session.deviceId,
    createdAt: session.createdAt,
    lastActivityAt: session.lastActivityAt,
    bridgeSessionId: session.bridgeSessionId,
    pendingRequests: countPendingRequestsForSession(session.remoteSessionId),
    isCurrentMobileClient: Boolean(options.currentMobileToken && session.mobileToken === options.currentMobileToken),
  };
}

function isDeviceOnline(device) {
  return agentConnections.has(device.deviceId);
}

function json(res, statusCode, body) {
  res.writeHead(statusCode, {
    ...CORS_HEADERS,
    'content-type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(body, null, 2));
}

function writeSse(res, payload) {
  res.write(`event: message\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function notFound(res, error = 'not_found') {
  json(res, 404, { error });
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

function getDesktopAuth(body) {
  const deviceId = body.deviceId || null;
  const deviceSecret = body.deviceSecret || null;
  if (!deviceId || !deviceSecret) {
    return null;
  }

  const device = devices.get(deviceId);
  if (!device || device.deviceSecret !== deviceSecret) {
    return null;
  }

  return device;
}

function getDesktopAuthFromQuery(url) {
  return getDesktopAuth({
    deviceId: url.searchParams.get('deviceId'),
    deviceSecret: url.searchParams.get('deviceSecret'),
  });
}

function getMobileToken(req, body = null, url = null) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice('Bearer '.length);
  }
  if (body?.mobileToken) {
    return body.mobileToken;
  }
  return url?.searchParams.get('mobileToken') || null;
}

function getMobileClient(req, body = null, url = null) {
  const mobileToken = getMobileToken(req, body, url);
  if (!mobileToken) {
    return null;
  }
  return mobileClients.get(mobileToken) || null;
}

function getMobileUser(req, body = null, url = null) {
  const mobileClient = getMobileClient(req, body, url);
  if (!mobileClient) {
    return null;
  }
  const user = users.get(mobileClient.userId) || null;
  if (!user) {
    return null;
  }
  return { mobileClient, user };
}

function setDeviceSeen(device, { persist = false } = {}) {
  device.lastSeenAt = nowIso();
  if (persist) {
    schedulePersist();
  }
}

function createDevice({ deviceId, deviceSecret, deviceName }) {
  const resolvedDeviceId = deviceId || randomUUID();
  const resolvedDeviceSecret = deviceSecret || generateSecret();
  const createdAt = nowIso();
  const device = {
    deviceId: resolvedDeviceId,
    deviceSecret: resolvedDeviceSecret,
    deviceName: deviceName || os.hostname(),
    createdAt,
    lastSeenAt: createdAt,
    pairingCode: generatePairingCode(),
    pairingExpiresAt: new Date(Date.now() + PAIRING_TTL_MS).toISOString(),
    authorizedUserIds: new Set(),
  };
  devices.set(device.deviceId, device);
  schedulePersist();
  return device;
}

function issuePairing(device) {
  device.pairingCode = generatePairingCode();
  device.pairingExpiresAt = new Date(Date.now() + PAIRING_TTL_MS).toISOString();
  schedulePersist();
  return {
    pairingCode: device.pairingCode,
    pairingExpiresAt: device.pairingExpiresAt,
    fixedPairingCode: FIXED_PAIRING_CODE,
  };
}

function doesPairingCodeMatch(device, code) {
  if (!code) {
    return false;
  }
  if (
    device.pairingCode === code &&
    device.pairingExpiresAt &&
    Date.parse(device.pairingExpiresAt) > Date.now()
  ) {
    return true;
  }
  return FIXED_PAIRING_CODE === code && isDeviceOnline(device);
}

function findDeviceByPairingCode(code) {
  const matches = Array.from(devices.values()).filter((device) =>
    doesPairingCodeMatch(device, code)
  );
  if (!matches.length) {
    return { device: null, error: null };
  }
  if (FIXED_PAIRING_CODE === code && matches.length > 1) {
    return { device: null, error: 'fixed_pairing_code_ambiguous' };
  }
  return { device: matches[0], error: null };
}

function createUser({ displayName }) {
  const user = {
    userId: randomUUID(),
    displayName: displayName || 'Anonymous User',
    createdAt: nowIso(),
    updatedAt: nowIso(),
    deviceIds: new Set(),
    mobileTokens: new Set(),
  };
  users.set(user.userId, user);
  schedulePersist();
  return user;
}

function createMobileClient({ userId, clientName }) {
  const mobileClient = {
    mobileToken: generateSecret(),
    userId,
    clientName: clientName || 'android-client',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  mobileClients.set(mobileClient.mobileToken, mobileClient);
  const user = users.get(userId);
  if (user) {
    user.mobileTokens.add(mobileClient.mobileToken);
    user.updatedAt = nowIso();
  }
  schedulePersist();
  return mobileClient;
}

function ensureUserForPairing({ req, body, url }) {
  const existing = getMobileUser(req, body, url);
  if (existing) {
    if (body?.displayName) {
      existing.user.displayName = body.displayName;
      existing.user.updatedAt = nowIso();
      schedulePersist();
    }
    return existing;
  }

  const user = createUser({ displayName: body?.displayName || body?.clientName });
  const mobileClient = createMobileClient({
    userId: user.userId,
    clientName: body?.clientName,
  });
  return { user, mobileClient };
}

function bindUserToDevice({ user, device }) {
  user.deviceIds.add(device.deviceId);
  user.updatedAt = nowIso();
  device.authorizedUserIds.add(user.userId);
  schedulePersist();
}

function ensureRemoteSession({ deviceId, userId, mobileToken, bridgeSessionId = null }) {
  const createdAt = nowIso();
  const remoteSessionId = randomUUID();
  const session = {
    remoteSessionId,
    userId,
    mobileToken,
    deviceId,
    bridgeSessionId,
    createdAt,
    lastActivityAt: createdAt,
    events: new EventChannel(),
    lastThreadId: '',
    lastThreadName: '',
    lastThreadCwd: '',
    lastPromptPreview: '',
    lastAssistantPreview: '',
    threadContextById: new Map(),
  };
  remoteSessions.set(remoteSessionId, session);
  return session;
}

function touchSession(session) {
  session.lastActivityAt = nowIso();
}

function truncateText(value, limit = 160) {
  const normalized = String(value || '').replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return '';
  }
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(0, limit - 1)).trimEnd()}…`;
}

function extractPromptPreview(input) {
  if (!Array.isArray(input)) {
    return '';
  }
  for (const item of input) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    if (item.type === 'text' && typeof item.text === 'string' && item.text.trim()) {
      return truncateText(item.text, 220);
    }
  }
  return '';
}

function ensureSessionThreadContextMap(session) {
  if (!session) {
    return null;
  }
  if (!(session.threadContextById instanceof Map)) {
    session.threadContextById = new Map();
  }
  return session.threadContextById;
}

function rememberSessionThreadContext(session, thread) {
  if (!session || !thread || typeof thread !== 'object') {
    return;
  }
  const threadId = thread.id ? String(thread.id) : '';
  const threadName = truncateText(thread.name || thread.title || thread.preview, 96);
  const threadCwd = thread.cwd ? String(thread.cwd) : '';
  const threadMap = ensureSessionThreadContextMap(session);
  if (threadId && threadMap) {
    const previous = threadMap.get(threadId) || {};
    threadMap.set(threadId, {
      id: threadId,
      name: threadName || previous.name || '',
      cwd: threadCwd || previous.cwd || '',
    });
  }
  if (threadId) {
    session.lastThreadId = threadId;
  }
  if (threadName) {
    session.lastThreadName = threadName;
  }
  if (threadCwd) {
    session.lastThreadCwd = threadCwd;
  }
}

function applyRememberedThreadContext(session, threadId) {
  const normalizedThreadId = String(threadId || '').trim();
  if (!session || !normalizedThreadId) {
    return null;
  }
  const remembered = ensureSessionThreadContextMap(session)?.get(normalizedThreadId) || null;
  if (!remembered) {
    return null;
  }
  session.lastThreadId = normalizedThreadId;
  if (remembered.name) {
    session.lastThreadName = remembered.name;
  }
  if (remembered.cwd) {
    session.lastThreadCwd = remembered.cwd;
  }
  return remembered;
}

function getRememberedThreadContext(session, threadId) {
  const normalizedThreadId = String(threadId || '').trim();
  const remembered = normalizedThreadId
    ? ensureSessionThreadContextMap(session)?.get(normalizedThreadId) || null
    : null;
  const lastThreadId = String(session?.lastThreadId || '').trim();
  const useLastSessionFields = normalizedThreadId && normalizedThreadId === lastThreadId;
  return {
    id: normalizedThreadId || lastThreadId,
    name: remembered?.name || (useLastSessionFields ? String(session?.lastThreadName || '').trim() : ''),
    cwd: remembered?.cwd || (useLastSessionFields ? String(session?.lastThreadCwd || '').trim() : ''),
  };
}

function extractThreadsFromPayload(body) {
  if (!body || typeof body !== 'object') {
    return [];
  }
  const threads = [];
  const appendThread = (value) => {
    if (value && typeof value === 'object') {
      threads.push(value);
    }
  };
  const appendThreadArray = (value) => {
    if (!Array.isArray(value)) {
      return;
    }
    for (const entry of value) {
      appendThread(entry);
    }
  };
  appendThread(body.thread);
  appendThreadArray(body.threads);
  if (body.result && typeof body.result === 'object') {
    appendThread(body.result.thread);
    appendThreadArray(body.result.threads);
  }
  return threads;
}

function rememberSessionRequestContext(session, method, params) {
  if (!session || !method || !params || typeof params !== 'object') {
    return;
  }
  if (params.threadId) {
    session.lastThreadId = String(params.threadId);
    applyRememberedThreadContext(session, params.threadId);
  }
  if (params.cwd) {
    session.lastThreadCwd = String(params.cwd);
  }
  if (params.threadId && (params.name || params.title || params.cwd)) {
    rememberSessionThreadContext(session, {
      id: params.threadId,
      name: params.name,
      title: params.title,
      cwd: params.cwd,
    });
  }
  if (method === 'turn/start' || method === 'turn/steer') {
    const promptPreview = extractPromptPreview(params.input);
    if (promptPreview) {
      session.lastPromptPreview = promptPreview;
    }
  }
}

function rememberSessionResponseContext(session, requestMethod, payload) {
  if (!session || !requestMethod) {
    return;
  }
  const threads = extractThreadsFromPayload(payload);
  for (const thread of threads) {
    rememberSessionThreadContext(session, thread);
  }
}

function rememberSessionEventContext(session, payload) {
  if (!session || !payload || typeof payload !== 'object') {
    return;
  }
  const params = payload.params && typeof payload.params === 'object' ? payload.params : {};
  const thread = params.thread && typeof params.thread === 'object' ? params.thread : null;
  if (thread) {
    rememberSessionThreadContext(session, thread);
  }
  if (params.threadId) {
    session.lastThreadId = String(params.threadId);
    applyRememberedThreadContext(session, params.threadId);
  }
  if (params.cwd) {
    session.lastThreadCwd = String(params.cwd);
  }
  if (params.threadId && (params.name || params.title || params.cwd)) {
    rememberSessionThreadContext(session, {
      id: params.threadId,
      name: params.name,
      title: params.title,
      cwd: params.cwd,
    });
  } else if (params.name || params.title) {
    session.lastThreadName = truncateText(params.name || params.title, 96);
  }
  if (payload.method === 'item/agentMessage/delta') {
    const delta = typeof params.delta === 'string' ? params.delta : '';
    if (delta) {
      session.lastAssistantPreview = truncateText(`${session.lastAssistantPreview || ''}${delta}`, 260);
    }
  }
  if (payload.method === 'item/completed' && params.item?.type === 'agentMessage') {
    const text = typeof params.item.text === 'string' ? params.item.text : '';
    if (text.trim()) {
      session.lastAssistantPreview = truncateText(text, 260);
    }
  }
}

function formatFeishuTimestamp(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString('zh-CN', {
    hour12: false,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getProjectDisplayFromCwd(cwd) {
  const normalizedCwd = String(cwd || '').trim();
  if (!normalizedCwd) {
    return null;
  }
  return {
    name: path.basename(normalizedCwd) || normalizedCwd,
    path: normalizedCwd,
  };
}

function buildFeishuTurnCompletedCard(session, payload) {
  const device = devices.get(session.deviceId) || null;
  const params = payload && typeof payload === 'object' && payload.params && typeof payload.params === 'object'
    ? payload.params
    : {};
  const threadId = String(params.threadId || session.lastThreadId || '');
  const turnId = String(params.turnId || '');
  const completedAt = nowIso();
  const threadContext = getRememberedThreadContext(session, threadId);
  const project = getProjectDisplayFromCwd(threadContext.cwd || session.lastThreadCwd || '');
  const threadLabel = threadContext.name || threadId || 'Unknown thread';
  const projectName = project?.name || 'Unknown project';
  const summaryTitle = truncateText(threadLabel, 72);

  const metaParts = [];
  if (device?.deviceName) {
    metaParts.push(`Device: ${device.deviceName}`);
  }
  if (turnId) {
    metaParts.push(`Turn: ${turnId}`);
  }
  metaParts.push(`Completed: ${formatFeishuTimestamp(completedAt)}`);

  const elements = [
    {
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: `**Project** ${projectName}`,
      },
    },
  ];

  if (session.lastAssistantPreview) {
    elements.push({
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: `**Response** ${truncateText(session.lastAssistantPreview, 180)}`,
      },
    });
  }

  elements.push({
    tag: 'note',
    elements: [
      {
        tag: 'plain_text',
        content: metaParts.join(' · '),
      },
      ...(threadId && threadLabel !== threadId
        ? [
            {
              tag: 'plain_text',
              content: `Thread ID: ${threadId}`,
            },
          ]
        : []),
    ],
  });

  if (FEISHU_WEB_OPEN_URL) {
    elements.push({
      tag: 'action',
      actions: [
        {
          tag: 'button',
          text: {
            tag: 'plain_text',
            content: 'Open Remote Web',
          },
          type: 'primary',
          url: FEISHU_WEB_OPEN_URL,
        },
      ],
    });
  }

  return {
    msg_type: 'interactive',
    card: {
      config: {
        wide_screen_mode: true,
      },
      header: {
        template: 'green',
        title: {
          tag: 'plain_text',
          content: summaryTitle,
        },
      },
      elements,
    },
  };
}

function signFeishuRequest(timestamp) {
  if (!FEISHU_WEBHOOK_SECRET) {
    return null;
  }
  const stringToSign = `${timestamp}\n${FEISHU_WEBHOOK_SECRET}`;
  return createHmac('sha256', stringToSign).digest('base64');
}

function buildFeishuNotificationKeys(session, payload) {
  const params = payload && typeof payload === 'object' && payload.params && typeof payload.params === 'object'
    ? payload.params
    : {};
  const threadId = String(params.threadId || session.lastThreadId || '');
  const completedItem = params.item && typeof params.item === 'object' ? params.item : null;
  const turnId = String(params.turnId || completedItem?.turnId || '');
  const itemId = String(params.itemId || completedItem?.id || '');
  const assistantPreviewKey = session.lastAssistantPreview
    ? createHash('sha1').update(session.lastAssistantPreview).digest('hex').slice(0, 12)
    : '';
  if (!threadId) {
    return [];
  }
  const prefixes = [session.deviceId || '', threadId];
  const keys = new Set();
  if (turnId) {
    keys.add([...prefixes, `turn:${turnId}`].join(':'));
  }
  if (itemId) {
    keys.add([...prefixes, `item:${itemId}`].join(':'));
  }
  if (assistantPreviewKey) {
    keys.add([...prefixes, `assistant:${assistantPreviewKey}`].join(':'));
  }
  if (!keys.size) {
    keys.add([...prefixes, `event:${payload?.method || 'unknown'}`].join(':'));
  }
  return Array.from(keys);
}

function pruneDeliveredFeishuNotifications() {
  if (!deliveredFeishuNotifications.size) {
    return;
  }
  const now = Date.now();
  for (const [key, deliveredAt] of deliveredFeishuNotifications.entries()) {
    if (deliveredAt + FEISHU_NOTIFICATION_TTL_MS <= now) {
      deliveredFeishuNotifications.delete(key);
    }
  }
}

function noteFeishuDebugAttempt({ eventMethod = null, threadId = null } = {}) {
  feishuDebugState.attempts += 1;
  feishuDebugState.lastEventMethod = eventMethod;
  feishuDebugState.lastThreadId = threadId;
  feishuDebugState.lastAt = nowIso();
}

function noteFeishuDebugResult(kind, { eventMethod = null, threadId = null } = {}) {
  if (kind === 'sent') {
    feishuDebugState.sent += 1;
  } else if (kind === 'deduped') {
    feishuDebugState.deduped += 1;
  } else if (kind === 'dry_run') {
    feishuDebugState.dryRun += 1;
  }
  feishuDebugState.lastEventMethod = eventMethod;
  feishuDebugState.lastThreadId = threadId;
  feishuDebugState.lastAt = nowIso();
}

async function sendFeishuTurnCompletedNotification(session, payload) {
  if (!FEISHU_NOTIFY_ON_TURN_COMPLETED) {
    return;
  }
  const payloadThreadId =
    payload?.params && typeof payload.params === 'object'
      ? payload.params.threadId || session.lastThreadId || null
      : session.lastThreadId || null;
  noteFeishuDebugAttempt({
    eventMethod: payload?.method || null,
    threadId: payloadThreadId,
  });
  const dedupeKeys = buildFeishuNotificationKeys(session, payload);
  if (dedupeKeys.some((key) => deliveredFeishuNotifications.has(key))) {
    noteFeishuDebugResult('deduped', {
      eventMethod: payload?.method || null,
      threadId: payloadThreadId,
    });
    return;
  }
  const reservedAt = Date.now();
  for (const key of dedupeKeys) {
    deliveredFeishuNotifications.set(key, reservedAt);
  }
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const body = buildFeishuTurnCompletedCard(session, payload);
  if (FEISHU_DEBUG_DRY_RUN) {
    log('dry-run Feishu webhook notification', {
      remoteSessionId: session.remoteSessionId,
      deviceId: session.deviceId,
      eventMethod: payload?.method || null,
      threadId: payloadThreadId,
      dedupeKeys,
    });
    noteFeishuDebugResult('dry_run', {
      eventMethod: payload?.method || null,
      threadId: payloadThreadId,
    });
    return;
  }
  const sign = signFeishuRequest(timestamp);
  if (sign) {
    body.timestamp = timestamp;
    body.sign = sign;
  }
  const response = await fetch(FEISHU_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    for (const key of dedupeKeys) {
      if (deliveredFeishuNotifications.get(key) === reservedAt) {
        deliveredFeishuNotifications.delete(key);
      }
    }
    const responseText = truncateText(await response.text().catch(() => ''), 240);
    throw new Error(`feishu webhook failed (${response.status}): ${responseText}`);
  }
  log('sent Feishu webhook notification', {
    remoteSessionId: session.remoteSessionId,
    deviceId: session.deviceId,
    eventMethod: payload?.method || null,
    threadId: payloadThreadId,
  });
  noteFeishuDebugResult('sent', {
    eventMethod: payload?.method || null,
    threadId: payloadThreadId,
  });
  const deliveredAt = Date.now();
  for (const key of dedupeKeys) {
    deliveredFeishuNotifications.set(key, deliveredAt);
  }
}

function maybeSendSessionWebhookNotification(session, payload) {
  if (!session || !payload || typeof payload !== 'object' || payload.type !== 'event') {
    return;
  }
  const inner = payload.payload;
  if (!inner || typeof inner !== 'object') {
    return;
  }
  const params = inner.params && typeof inner.params === 'object' ? inner.params : {};
  const completedItem = params.item && typeof params.item === 'object' ? params.item : null;
  const isCompletedTurn = inner.method === 'turn/completed';
  const isCompletedAssistantItem =
    inner.method === 'item/completed' && completedItem?.type === 'agentMessage';
  const isLegacyCompletedAssistantItem =
    inner.method === 'codex/event/item_completed' &&
    (completedItem?.type === 'agentMessage' || Boolean(session.lastAssistantPreview));
  const isLegacyCompletedAssistantMessage =
    inner.method === 'codex/event/agent_message' && Boolean(session.lastAssistantPreview);
  if (
    !isCompletedTurn &&
    !isCompletedAssistantItem &&
    !isLegacyCompletedAssistantItem &&
    !isLegacyCompletedAssistantMessage
  ) {
    return;
  }
  void sendFeishuTurnCompletedNotification(session, inner).catch((error) => {
    log('failed to send Feishu webhook notification', {
      remoteSessionId: session.remoteSessionId,
      deviceId: session.deviceId,
      eventMethod: inner.method || null,
      error: error instanceof Error ? error.message : String(error),
    });
  });
}

function countPendingRequestsForSession(remoteSessionId) {
  let count = 0;
  for (const request of requests.values()) {
    if (request.remoteSessionId === remoteSessionId) {
      count += 1;
    }
  }
  return count;
}

function describePublishedEvent(payload) {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  if (payload.type === 'response') {
    return `response:${payload.requestMethod || 'unknown'}`;
  }
  if (payload.type !== 'event') {
    return payload.type || null;
  }
  const inner = payload.payload;
  if (!inner || typeof inner !== 'object') {
    return 'event:unknown';
  }
  return `event:${inner.method || inner.type || 'unknown'}`;
}

function shouldLogPublishedEvent(payload) {
  const description = describePublishedEvent(payload);
  if (!description) {
    return false;
  }
  if (!description.startsWith('event:')) {
    return true;
  }
  return (
    description === 'event:thread/started' ||
    description === 'event:thread/status/changed' ||
    description === 'event:turn/started' ||
    description === 'event:turn/completed'
  );
}

function logSessionTrace(message, session, extra = {}) {
  if (!session) {
    return;
  }
  log(message, {
    remoteSessionId: session.remoteSessionId,
    deviceId: session.deviceId,
    bridgeSessionId: session.bridgeSessionId,
    eventBacklog: session.events.backlog.length,
    sseClients: session.events.clients.size,
    pendingRequests: countPendingRequestsForSession(session.remoteSessionId),
    ...extra,
  });
}

function rejectRequestsForSession(remoteSessionId, { error, message, reason }) {
  let rejected = 0;
  const session = remoteSessions.get(remoteSessionId) || null;
  for (const [requestId, request] of requests.entries()) {
    if (request.remoteSessionId !== remoteSessionId) {
      continue;
    }
    requests.delete(requestId);
    rejected += 1;
    if (session) {
      publishSessionEvent(session, {
        type: 'response',
        requestId,
        requestMethod: request.method,
        error,
        payload: {
          error,
          message,
        },
      });
    }
  }
  if (rejected > 0) {
    log('cleared pending requests for remote session', {
      remoteSessionId,
      reason,
      rejected,
    });
  }
  return rejected;
}

function rejectRequestsForDevice(deviceId, { error, message, reason }) {
  let rejected = 0;
  for (const session of remoteSessions.values()) {
    if (session.deviceId !== deviceId) {
      continue;
    }
    rejected += rejectRequestsForSession(session.remoteSessionId, {
      error,
      message,
      reason,
    });
  }
  return rejected;
}

function removeRemoteSession(remoteSessionId, reason, extra = {}) {
  const session = remoteSessions.get(remoteSessionId) || null;
  if (!session) {
    return;
  }

  const clearedRequests = rejectRequestsForSession(remoteSessionId, {
    error: 'remote_session_closed',
    message: `remote session closed: ${reason}`,
    reason,
  });
  session.events.closeAll();
  remoteSessions.delete(remoteSessionId);
  logSessionTrace('removed remote session', session, {
    reason,
    clearedRequests,
    ...extra,
  });
}

function publishSessionEvent(session, payload) {
  touchSession(session);
  if (payload && typeof payload === 'object') {
    if (payload.type === 'response') {
      rememberSessionResponseContext(session, payload.requestMethod, payload.payload);
    }
    if (payload.type === 'event') {
      rememberSessionEventContext(session, payload.payload);
    }
  }
  session.events.publish({
    at: nowIso(),
    remoteSessionId: session.remoteSessionId,
    ...payload,
  });
  if (shouldLogPublishedEvent(payload)) {
    logSessionTrace('published session event', session, {
      published: describePublishedEvent(payload),
      requestId:
        payload && typeof payload === 'object' && 'requestId' in payload
          ? payload.requestId
          : null,
    });
  }
  maybeSendSessionWebhookNotification(session, payload);
}

function collectUserDevices(user) {
  return Array.from(user.deviceIds)
    .map((deviceId) => devices.get(deviceId))
    .filter(Boolean)
    .map((device) => devicePublicForMobile(device));
}

function collectUserSessions(user, currentMobileToken = '') {
  return Array.from(remoteSessions.values())
    .filter((session) => session.userId === user.userId)
    .sort(
      (left, right) =>
        Date.parse(right.lastActivityAt || right.createdAt || 0) -
        Date.parse(left.lastActivityAt || left.createdAt || 0)
    )
    .map((session) => sessionPublic(session, { currentMobileToken }));
}

function scrubExpiredPairings() {
  const now = Date.now();
  let changed = false;
  for (const device of devices.values()) {
    if (device.pairingExpiresAt && Date.parse(device.pairingExpiresAt) <= now) {
      device.pairingCode = generatePairingCode();
      device.pairingExpiresAt = new Date(Date.now() + PAIRING_TTL_MS).toISOString();
      changed = true;
    }
  }
  if (changed) {
    schedulePersist();
  }
}

function removeAgentConnection(deviceId, socket = null) {
  const agent = agentConnections.get(deviceId);
  if (!agent) {
    return;
  }
  if (socket && agent.socket !== socket) {
    return;
  }
  agentConnections.delete(deviceId);
  rejectRequestsForDevice(deviceId, {
    error: 'device_offline',
    message: 'desktop agent disconnected before responding',
    reason: 'agent_disconnected',
  });
}

function agentConnectionFor(deviceId) {
  const agent = agentConnections.get(deviceId) || null;
  if (!agent) {
    return null;
  }
  if (agent.socket.closed) {
    removeAgentConnection(deviceId, agent.socket);
    return null;
  }
  return agent;
}

function sendAgentMessage(deviceId, payload) {
  const agent = agentConnectionFor(deviceId);
  if (!agent) {
    const error = new Error('device_offline');
    error.code = 'device_offline';
    throw error;
  }

  try {
    agent.socket.sendJson(payload);
  } catch (error) {
    removeAgentConnection(deviceId, agent.socket);
    const wrapped = new Error('device_offline');
    wrapped.code = 'device_offline';
    wrapped.cause = error;
    throw wrapped;
  }
}

function bindBridgeSession(session, bridgeSessionId) {
  if (bridgeSessionId) {
    session.bridgeSessionId = bridgeSessionId;
  }
}

function rejectExpiredRequests() {
  const now = Date.now();
  for (const [requestId, request] of requests.entries()) {
    if (Date.parse(request.createdAt) + REQUEST_TTL_MS > now) {
      continue;
    }

    const session = remoteSessions.get(request.remoteSessionId) || null;
    if (session) {
      publishSessionEvent(session, {
        type: 'response',
        requestId,
        requestMethod: request.method,
        error: 'request_timeout',
        payload: {
          error: 'request_timeout',
          message: `${request.method} timed out waiting for the desktop agent`,
        },
      });
    }
    requests.delete(requestId);
  }
}

function scrubIdleSessions() {
  const now = Date.now();
  for (const [remoteSessionId, session] of remoteSessions.entries()) {
    const lastActivityAt = Date.parse(session.lastActivityAt || session.createdAt);
    if (lastActivityAt + SESSION_IDLE_TTL_MS > now) {
      continue;
    }
    removeRemoteSession(remoteSessionId, 'idle_timeout', {
      lastActivityAt: session.lastActivityAt,
    });
  }
}

function scrubStaleAgentConnections() {
  const now = Date.now();
  for (const [deviceId, agent] of agentConnections.entries()) {
    if (Date.parse(agent.lastActivityAt) + HEARTBEAT_STALE_MS > now) {
      continue;
    }

    log('desktop agent heartbeat timed out', {
      deviceId,
      lastActivityAt: agent.lastActivityAt,
    });
    removeAgentConnection(deviceId, agent.socket);
    agent.socket.close(1001, 'heartbeat timeout');
  }
}

function scrubRuntimeState() {
  scrubExpiredPairings();
  rejectExpiredRequests();
  scrubIdleSessions();
  scrubStaleAgentConnections();
  pruneDeliveredFeishuNotifications();
}

function buildHealthPayload() {
  const deviceList = Array.from(devices.values());
  const onlineDevices = deviceList.filter((device) => isDeviceOnline(device));
  const activePairings = deviceList.filter(
    (device) =>
      device.pairingCode &&
      device.pairingExpiresAt &&
      Date.parse(device.pairingExpiresAt) > Date.now()
  );

  return {
    status: 'ok',
    controlPlane: {
      host: CONTROL_HOST,
      port: CONTROL_PORT,
      pairingTtlMs: PAIRING_TTL_MS,
      heartbeatStaleMs: HEARTBEAT_STALE_MS,
      requestTtlMs: REQUEST_TTL_MS,
      sessionIdleTtlMs: SESSION_IDLE_TTL_MS,
      statePath: STATE_PATH,
      desktopConnectPath: AGENT_WS_PATH,
      fixedPairingCodeEnabled: Boolean(FIXED_PAIRING_CODE),
      feishuWebhookEnabled: Boolean(FEISHU_NOTIFY_ON_TURN_COMPLETED),
      feishuDebugDryRun: FEISHU_DEBUG_DRY_RUN,
    },
    counts: {
      devices: devices.size,
      onlineDevices: onlineDevices.length,
      offlineDevices: deviceList.length - onlineDevices.length,
      activePairings: activePairings.length,
      users: users.size,
      mobileClients: mobileClients.size,
      remoteSessions: remoteSessions.size,
      requests: requests.size,
      agentConnections: agentConnections.size,
    },
    devices: deviceList.map((device) => ({
      ...devicePublicForDesktop(device),
      online: isDeviceOnline(device),
    })),
    feishuDebug: {
      ...feishuDebugState,
      deliveredKeys: deliveredFeishuNotifications.size,
    },
  };
}

function parseUpgradeUrl(req) {
  return new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
}

function acceptWebSocket(req, socket, head) {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
    socket.destroy();
    return null;
  }

  const accept = createHash('sha1').update(`${key}${WS_GUID}`).digest('base64');
  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n',
    ].join('\r\n')
  );

  return new WebSocketConnection(socket, head);
}

function installDesktopAgentConnection(req, socket, head) {
  const ws = acceptWebSocket(req, socket, head);
  if (!ws) {
    return;
  }

  const url = parseUpgradeUrl(req);
  const device = getDesktopAuthFromQuery(url);
  if (!device) {
    ws.sendJson({ type: 'unauthorized', error: 'invalid_device_credentials' });
    ws.close(4001, 'invalid device credentials');
    return;
  }

  const existing = agentConnections.get(device.deviceId) || null;
  if (existing) {
    existing.socket.close(1000, 'replaced by newer connection');
  }

  const connection = {
    deviceId: device.deviceId,
    socket: ws,
    connectedAt: nowIso(),
    lastActivityAt: nowIso(),
  };
  agentConnections.set(device.deviceId, connection);
  setDeviceSeen(device);

  log('desktop agent connected', {
    deviceId: device.deviceId,
    deviceName: device.deviceName,
  });

  ws.onMessage((text) => {
    connection.lastActivityAt = nowIso();
    setDeviceSeen(device);

    let message = null;
    try {
      message = JSON.parse(text);
    } catch {
      ws.sendJson({ type: 'error', error: 'invalid_json' });
      return;
    }

    handleDesktopSocketMessage(device, connection, message).catch((error) => {
      log('desktop websocket message handling failed', {
        deviceId: device.deviceId,
        error: error instanceof Error ? error.message : String(error),
      });
      try {
        ws.sendJson({ type: 'error', error: 'internal_error' });
      } catch {}
    });
  });

  ws.onClose(() => {
    removeAgentConnection(device.deviceId, ws);
    log('desktop agent disconnected', {
      deviceId: device.deviceId,
      deviceName: device.deviceName,
    });
  });

  ws.sendJson({
    type: 'connected',
    device: devicePublicForDesktop(device),
  });
}

async function handleDesktopSocketMessage(device, connection, message) {
  if (!message || typeof message.type !== 'string') {
    return;
  }

  if (message.type === 'ready' || message.type === 'heartbeat' || message.type === 'pong') {
    return;
  }

  if (message.type === 'session.bound') {
    const session = remoteSessions.get(message.remoteSessionId) || null;
    if (!session || session.deviceId !== device.deviceId) {
      log('dropping desktop session.bound for unknown remote session', {
        remoteSessionId: message.remoteSessionId || null,
        deviceId: device.deviceId,
      });
      return;
    }
    bindBridgeSession(session, message.bridgeSessionId || null);
    logSessionTrace('desktop session bound', session);
    return;
  }

  if (message.type === 'response') {
    const session = remoteSessions.get(message.remoteSessionId) || null;
    if (!session || session.deviceId !== device.deviceId) {
      log('dropping desktop response for unknown remote session', {
        remoteSessionId: message.remoteSessionId || null,
        requestId: message.requestId || null,
        deviceId: device.deviceId,
      });
      return;
    }

    bindBridgeSession(session, message.bridgeSessionId || null);
    const requestInfo = requests.get(message.requestId) || null;
    requests.delete(message.requestId);
    logSessionTrace('desktop response received', session, {
      requestId: message.requestId || null,
      requestMethod: requestInfo?.method || null,
      desktopError: message.error || null,
    });
    publishSessionEvent(session, {
      type: 'response',
      requestId: message.requestId,
      requestMethod: requestInfo?.method || null,
      ...(message.error ? { error: message.error } : {}),
      payload: message.payload,
    });
    return;
  }

  if (message.type === 'event') {
    const session = remoteSessions.get(message.remoteSessionId) || null;
    if (!session || session.deviceId !== device.deviceId) {
      log('dropping desktop event for unknown remote session', {
        remoteSessionId: message.remoteSessionId || null,
        deviceId: device.deviceId,
        eventType:
          message.payload && typeof message.payload === 'object'
            ? message.payload.method || message.payload.type || null
            : null,
      });
      return;
    }

    bindBridgeSession(session, message.bridgeSessionId || null);
    logSessionTrace('desktop event received', session, {
      eventType:
        message.payload && typeof message.payload === 'object'
          ? message.payload.method || message.payload.type || null
          : null,
    });
    publishSessionEvent(session, {
      type: 'event',
      payload: message.payload,
    });
    return;
  }

  log('ignoring unknown desktop websocket message', {
    deviceId: device.deviceId,
    messageType: message.type,
  });
}

const server = http.createServer(async (req, res) => {
  try {
    scrubRuntimeState();
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS_HEADERS);
      res.end();
      return;
    }

    if (
      req.method === 'GET' &&
      (url.pathname === '/health' || url.pathname === '/healthz')
    ) {
      json(res, 200, buildHealthPayload());
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/mobile/auth/anonymous') {
      const body = await readJson(req);
      const user = createUser({ displayName: body.displayName || body.clientName });
      const mobileClient = createMobileClient({
        userId: user.userId,
        clientName: body.clientName,
      });

      json(res, 201, {
        mobileToken: mobileClient.mobileToken,
        client: clientPublic(mobileClient),
        user: userPublic(user),
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/mobile/me') {
      const auth = getMobileUser(req, null, url);
      if (!auth) {
        json(res, 401, { error: 'invalid_mobile_token' });
        return;
      }

      json(res, 200, {
        user: userPublic(auth.user),
        client: clientPublic(auth.mobileClient),
        devices: collectUserDevices(auth.user),
        sessions: collectUserSessions(auth.user, auth.mobileClient.mobileToken),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/desktop/register') {
      const body = await readJson(req);
      let device = null;

      if (body.deviceId && body.deviceSecret) {
        device = devices.get(body.deviceId) || null;
        if (!device || device.deviceSecret !== body.deviceSecret) {
          json(res, 401, { error: 'invalid_device_credentials' });
          return;
        }
        if (body.deviceName) {
          device.deviceName = body.deviceName;
        }
        setDeviceSeen(device, { persist: true });
      } else {
        device = createDevice({
          deviceName: body.deviceName,
        });
      }

      const pairing = issuePairing(device);
      json(res, 200, {
        deviceId: device.deviceId,
        deviceSecret: device.deviceSecret,
        deviceName: device.deviceName,
        pairingCode: pairing.pairingCode,
        pairingExpiresAt: pairing.pairingExpiresAt,
        fixedPairingCode: pairing.fixedPairingCode,
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/desktop/pairing/refresh') {
      const body = await readJson(req);
      const device = getDesktopAuth(body);
      if (!device) {
        json(res, 401, { error: 'invalid_device_credentials' });
        return;
      }

      setDeviceSeen(device, { persist: true });
      const pairing = issuePairing(device);
      json(res, 200, {
        device: devicePublicForDesktop(device),
        pairingCode: pairing.pairingCode,
        pairingExpiresAt: pairing.pairingExpiresAt,
        fixedPairingCode: pairing.fixedPairingCode,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/desktop/me') {
      const device = getDesktopAuthFromQuery(url);
      if (!device) {
        json(res, 401, { error: 'invalid_device_credentials' });
        return;
      }

      setDeviceSeen(device);
      json(res, 200, {
        device: devicePublicForDesktop(device),
        users: Array.from(device.authorizedUserIds)
          .map((userId) => users.get(userId))
          .filter(Boolean)
          .map((user) => userPublic(user)),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/mobile/pair') {
      const body = await readJson(req);
      const code = String(body.pairingCode || '').trim();
      const { device, error } = findDeviceByPairingCode(code);

      if (error) {
        json(res, 409, { error });
        return;
      }

      if (!device) {
        json(res, 404, { error: 'pairing_code_not_found' });
        return;
      }

      const { user, mobileClient } = ensureUserForPairing({ req, body, url });
      bindUserToDevice({ user, device });

      json(res, 200, {
        mobileToken: mobileClient.mobileToken,
        client: clientPublic(mobileClient),
        user: userPublic(user),
        device: devicePublicForMobile(device),
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/mobile/devices') {
      const auth = getMobileUser(req, null, url);
      if (!auth) {
        json(res, 401, { error: 'invalid_mobile_token' });
        return;
      }

      json(res, 200, {
        user: userPublic(auth.user),
        devices: collectUserDevices(auth.user),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/mobile/sessions') {
      const body = await readJson(req);
      const auth = getMobileUser(req, body, url);
      if (!auth) {
        json(res, 401, { error: 'invalid_mobile_token' });
        return;
      }

      const device = devices.get(body.deviceId) || null;
      if (!device || !auth.user.deviceIds.has(device.deviceId)) {
        json(res, 404, { error: 'device_not_found' });
        return;
      }
      if (!isDeviceOnline(device)) {
        json(res, 409, { error: 'device_offline' });
        return;
      }

      const session = ensureRemoteSession({
        deviceId: device.deviceId,
        userId: auth.user.userId,
        mobileToken: auth.mobileClient.mobileToken,
      });

      try {
        sendAgentMessage(device.deviceId, {
          type: 'session.created',
          remoteSessionId: session.remoteSessionId,
        });
      } catch (error) {
        remoteSessions.delete(session.remoteSessionId);
        json(res, 409, { error: 'device_offline' });
        return;
      }

      logSessionTrace('created remote session', session, {
        userId: auth.user.userId,
      });
      json(res, 201, { session: sessionPublic(session) });
      return;
    }

    const disconnectMatch = url.pathname.match(
      /^\/api\/mobile\/sessions\/([A-Za-z0-9-]+)\/disconnect$/
    );
    if (disconnectMatch && req.method === 'POST') {
      const remoteSessionId = disconnectMatch[1];
      const session = remoteSessions.get(remoteSessionId) || null;
      if (!session) {
        notFound(res, 'remote_session_not_found');
        return;
      }

      const body = await readJson(req);
      const auth = getMobileUser(req, body, url);
      if (!auth || session.mobileToken !== auth.mobileClient.mobileToken) {
        json(res, 401, { error: 'invalid_mobile_token' });
        return;
      }

      const device = devices.get(session.deviceId) || null;
      if (device && isDeviceOnline(device)) {
        try {
          sendAgentMessage(device.deviceId, {
            type: 'session.closed',
            remoteSessionId,
          });
        } catch {
          // Best effort; still remove the remote session locally.
        }
      }

      removeRemoteSession(remoteSessionId, 'mobile_disconnect', {
        requestedBy: auth.user.userId,
      });
      json(res, 200, {
        disconnected: true,
        remoteSessionId,
      });
      return;
    }

    const sessionMatch = url.pathname.match(
      /^\/api\/mobile\/sessions\/([A-Za-z0-9-]+)\/(request|notify|response|events)$/
    );
    if (!sessionMatch) {
      notFound(res);
      return;
    }

    const remoteSessionId = sessionMatch[1];
    const action = sessionMatch[2];
    const session = remoteSessions.get(remoteSessionId) || null;
    if (!session) {
      notFound(res, 'remote_session_not_found');
      return;
    }

    const body = req.method === 'POST' ? await readJson(req) : {};
    const auth = getMobileUser(req, body, url);
    if (!auth || session.mobileToken !== auth.mobileClient.mobileToken) {
      json(res, 401, { error: 'invalid_mobile_token' });
      return;
    }

    const device = devices.get(session.deviceId) || null;
    if (!device) {
      notFound(res, 'device_not_found');
      return;
    }
    touchSession(session);

    if (req.method === 'GET' && action === 'events') {
      res.writeHead(200, {
        ...CORS_HEADERS,
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      res.write('\n');
      session.events.attach(res);
      logSessionTrace('mobile events attached', session);

      const ping = setInterval(() => {
        res.write(`event: ping\ndata: ${Date.now()}\n\n`);
      }, 25000);
      ping.unref?.();

      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) {
          return;
        }
        cleanedUp = true;
        clearInterval(ping);
        session.events.detach(res);
        logSessionTrace('mobile events detached', session);
      };
      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
      return;
    }

    if (!isDeviceOnline(device)) {
      json(res, 409, { error: 'device_offline' });
      return;
    }

    if (req.method === 'POST' && action === 'request') {
      const requestId = randomUUID();
      requests.set(requestId, {
        requestId,
        remoteSessionId,
        method: body.method,
        createdAt: nowIso(),
      });
      rememberSessionRequestContext(session, body.method, body.params ?? {});
      logSessionTrace('accepted mobile request', session, {
        requestId,
        requestMethod: body.method || null,
      });

      try {
        sendAgentMessage(device.deviceId, {
          type: 'request',
          remoteSessionId,
          requestId,
          method: body.method,
          params: body.params ?? {},
        });
      } catch (error) {
        requests.delete(requestId);
        json(res, 409, { error: 'device_offline' });
        return;
      }

      json(res, 202, { accepted: true, requestId, remoteSessionId });
      return;
    }

    if (req.method === 'POST' && action === 'notify') {
      try {
        sendAgentMessage(device.deviceId, {
          type: 'notify',
          remoteSessionId,
          method: body.method,
          params: body.params ?? {},
        });
      } catch (error) {
        json(res, 409, { error: 'device_offline' });
        return;
      }

      json(res, 202, { accepted: true, remoteSessionId });
      return;
    }

    if (req.method === 'POST' && action === 'response') {
      try {
        sendAgentMessage(device.deviceId, {
          type: 'respond',
          remoteSessionId,
          requestId: body.requestId ?? body.id ?? null,
          ...(Object.prototype.hasOwnProperty.call(body, 'result')
            ? { result: body.result }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(body, 'error')
            ? { error: body.error }
            : {}),
        });
      } catch (error) {
        json(res, 409, { error: 'device_offline' });
        return;
      }

      json(res, 202, {
        accepted: true,
        remoteSessionId,
        requestId: body.requestId ?? body.id ?? null,
      });
      return;
    }

    notFound(res);
  } catch (error) {
    json(res, 500, {
      error: 'internal_error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

server.on('upgrade', (req, socket, head) => {
  try {
    const url = parseUpgradeUrl(req);
    if (url.pathname !== AGENT_WS_PATH) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    installDesktopAgentConnection(req, socket, head);
  } catch {
    socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
    socket.destroy();
  }
});

await loadState();

server.listen(CONTROL_PORT, CONTROL_HOST, () => {
  log('relay control-plane listening', {
    host: CONTROL_HOST,
    port: CONTROL_PORT,
    pairingTtlMs: PAIRING_TTL_MS,
    heartbeatStaleMs: HEARTBEAT_STALE_MS,
    requestTtlMs: REQUEST_TTL_MS,
    sessionIdleTtlMs: SESSION_IDLE_TTL_MS,
    statePath: STATE_PATH,
    desktopConnectPath: AGENT_WS_PATH,
  });
});
