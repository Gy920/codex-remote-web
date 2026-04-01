#!/usr/bin/env node

import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';

const BRIDGE_HOST = process.env.CODEX_REMOTE_BRIDGE_HOST || '127.0.0.1';
const BRIDGE_PORT = Number(process.env.CODEX_REMOTE_BRIDGE_PORT || '9240');
const APP_SERVER_URL =
  process.env.CODEX_REMOTE_APP_SERVER_URL || 'ws://127.0.0.1:9234';
const AUTOSTART_APP_SERVER =
  (process.env.CODEX_REMOTE_AUTOSTART_APP_SERVER || '1') !== '0';
const BRIDGE_TOKEN =
  process.env.CODEX_REMOTE_BEARER_TOKEN || randomUUID().replaceAll('-', '');
const SESSION_BACKLOG_LIMIT = 200;
const THREAD_TAIL_READ_BYTES = 2 * 1024 * 1024;
const THREAD_PREVIEW_TURN_LIMIT = 6;
const GIT_CHANGE_STATS_CACHE_TTL_MS = 4000;

let appServerProcess = null;
let appServerManagedByBridge = false;
const threadTailSummaryCache = new Map();
const workspaceChangeStatsCache = new Map();

class AppServerSession {
  constructor({ id, url }) {
    this.id = id;
    this.url = url;
    this.ws = null;
    this.createdAt = new Date().toISOString();
    this.closedAt = null;
    this.lastMessageAt = null;
    this.state = 'created';
    this.pending = new Map();
    this.nextRequestId = 1;
    this.eventBacklog = [];
    this.eventClients = new Set();
  }

  async connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    this.state = 'connecting';
    this.ws = new WebSocket(this.url);

    await new Promise((resolve, reject) => {
      const cleanup = () => {
        this.ws.removeEventListener('open', onOpen);
        this.ws.removeEventListener('error', onError);
      };
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = (event) => {
        cleanup();
        reject(event.error || new Error('failed to connect to app-server'));
      };

      this.ws.addEventListener('open', onOpen, { once: true });
      this.ws.addEventListener('error', onError, { once: true });
    });

    this.state = 'open';

    this.ws.addEventListener('message', (event) => {
      this.lastMessageAt = new Date().toISOString();

      let message;
      try {
        message = JSON.parse(event.data.toString());
      } catch (error) {
        this.pushEvent({
          type: 'bridge.parse_error',
          message: error instanceof Error ? error.message : String(error),
          raw: event.data.toString(),
        });
        return;
      }

      const id = message?.id == null ? null : String(message.id);
      if (id && this.pending.has(id)) {
        const pending = this.pending.get(id);
        this.pending.delete(id);
        pending.resolve(message);
        return;
      }

      this.pushEvent(message);
    });

    this.ws.addEventListener('close', (event) => {
      this.state = 'closed';
      this.closedAt = new Date().toISOString();
      this.pushEvent({
        type: 'bridge.session_closed',
        code: event.code,
        reason: event.reason || '',
      });

      for (const pending of this.pending.values()) {
        pending.reject(new Error('session closed before receiving response'));
      }
      this.pending.clear();
    });

    this.ws.addEventListener('error', (event) => {
      this.pushEvent({
        type: 'bridge.session_error',
        message:
          event.error instanceof Error
            ? event.error.message
            : 'unknown websocket error',
      });
    });
  }

  async initialize(options = {}) {
    const clientInfo = options.clientInfo || {
      name: 'codex-remote-bridge',
      title: 'Codex Remote Bridge',
      version: '0.1.0',
    };
    const capabilities = options.capabilities || {
      experimentalApi: true,
      optOutNotificationMethods: [],
    };

    const initializeResponse = await this.request({
      method: 'initialize',
      params: { clientInfo, capabilities },
    });

    if (options.sendInitialized !== false) {
      await this.notify({ method: 'initialized' });
    }

    return initializeResponse;
  }

  async request(message) {
    if (!message || typeof message.method !== 'string') {
      throw new Error('request body must include a string method');
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('session is not connected');
    }

    const id = String(message.id ?? this.nextRequestId++);
    const payload = {
      id,
      method: message.method,
      params: message.params ?? {},
    };

    const responsePromise = new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.delete(id)) {
          reject(new Error(`request timed out: ${message.method}`));
        }
      }, Number(message.timeoutMs || 60000)).unref?.();
    });

    this.ws.send(JSON.stringify(payload));
    return await responsePromise;
  }

  async notify(message) {
    if (!message || typeof message.method !== 'string') {
      throw new Error('notify body must include a string method');
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('session is not connected');
    }

    const payload = {
      method: message.method,
      ...(message.params == null ? {} : { params: message.params }),
    };
    this.ws.send(JSON.stringify(payload));
  }

  async respond(message) {
    if (!message || (message.id == null && message.requestId == null)) {
      throw new Error('response body must include id or requestId');
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('session is not connected');
    }

    const responseId = message.id ?? message.requestId;
    const payload = {
      id: responseId,
      ...(Object.prototype.hasOwnProperty.call(message, 'result')
        ? { result: message.result }
        : {}),
      ...(Object.prototype.hasOwnProperty.call(message, 'error')
        ? { error: message.error }
        : {}),
    };

    if (!Object.prototype.hasOwnProperty.call(payload, 'result') && !Object.prototype.hasOwnProperty.call(payload, 'error')) {
      throw new Error('response body must include result or error');
    }

    this.ws.send(JSON.stringify(payload));
  }

  addEventClient(res) {
    this.eventClients.add(res);
    for (const item of this.eventBacklog) {
      writeSse(res, item);
    }
  }

  removeEventClient(res) {
    this.eventClients.delete(res);
  }

  pushEvent(event) {
    const envelope = {
      at: new Date().toISOString(),
      sessionId: this.id,
      event,
    };

    this.eventBacklog.push(envelope);
    if (this.eventBacklog.length > SESSION_BACKLOG_LIMIT) {
      this.eventBacklog.shift();
    }

    for (const res of this.eventClients) {
      writeSse(res, envelope);
    }
  }

  close() {
    if (this.ws && this.ws.readyState < WebSocket.CLOSING) {
      this.ws.close();
    }
    this.state = 'closed';
    this.closedAt = this.closedAt || new Date().toISOString();
    for (const res of this.eventClients) {
      res.end();
    }
    this.eventClients.clear();
  }

  toJSON() {
    return {
      id: this.id,
      url: this.url,
      state: this.state,
      createdAt: this.createdAt,
      closedAt: this.closedAt,
      lastMessageAt: this.lastMessageAt,
      backlogSize: this.eventBacklog.length,
      waitingRequests: this.pending.size,
    };
  }
}

const sessions = new Map();

function log(message, extra = {}) {
  const payload = { at: new Date().toISOString(), message, ...extra };
  process.stderr.write(`${JSON.stringify(payload)}\n`);
}

function json(res, statusCode, body) {
  res.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body, null, 2));
}

function writeSse(res, payload) {
  res.write(`event: message\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function unauthorized(res) {
  json(res, 401, { error: 'unauthorized' });
}

function notFound(res) {
  json(res, 404, { error: 'not_found' });
}

async function enrichAppServerResponse(method, response) {
  if (!response || !response.result) {
    return response;
  }

  if (method === 'thread/list' && Array.isArray(response.result.data)) {
    response.result.data = await Promise.all(
      response.result.data.map((thread) => enrichThreadFromSessionFile(thread))
    );
    return response;
  }

  if ((method === 'thread/read' || method === 'thread/resume') && response.result.thread) {
    response.result.thread = await enrichThreadFromSessionFile(response.result.thread, {
      includeRecentTurns: method === 'thread/read',
    });
  }

  return response;
}

async function enrichThreadFromSessionFile(thread, options = {}) {
  const { includeRecentTurns = false } = options;
  if (!thread || typeof thread !== 'object') {
    return thread;
  }

  const summary = await getThreadTailSummary(thread.path);
  const workspaceChangeStats = await getWorkspaceChangeStats(thread.cwd || '');
  let nextThread = thread;
  const derivedStatus = summary?.status || (await deriveThreadStatusFromSessionFile(thread.path));
  const currentType = String(thread.status?.type || '').toLowerCase();
  const shouldRestoreActive =
    derivedStatus?.type === 'active' &&
    ['', 'idle', 'notloaded', 'not_loaded'].includes(currentType);
  const shouldClearStaleRuntime =
    derivedStatus?.type === 'idle' &&
    !['', 'idle', 'notloaded', 'not_loaded'].includes(currentType);

  if (derivedStatus && (shouldRestoreActive || shouldClearStaleRuntime)) {
    const nextStatus = {
      ...(nextThread.status || {}),
      ...derivedStatus,
    };
    if (derivedStatus.type === 'idle') {
      delete nextStatus.activeFlags;
    }
    nextThread = {
      ...nextThread,
      status: nextStatus,
    };
  }

  if (summary && includeRecentTurns && (!Array.isArray(thread.turns) || !thread.turns.length) && summary.recentTurns.length) {
    nextThread = {
      ...nextThread,
      turns: summary.recentTurns,
    };
  }

  if (summary && Array.isArray(nextThread.turns) && nextThread.turns.length && summary.turnsById) {
    nextThread = {
      ...nextThread,
      turns: nextThread.turns.map((turn) => mergeSessionSummaryIntoTurn(turn, summary.turnsById[turn.id] || null)),
    };
  }

  if (Array.isArray(nextThread.turns) && nextThread.turns.length > 1) {
    nextThread = {
      ...nextThread,
      turns: sortThreadTurns(nextThread.turns),
    };
  }

  if (summary?.changeStats && (summary.changeStats.linesAdded || summary.changeStats.linesDeleted)) {
    nextThread = {
      ...nextThread,
      changeStats: summary.changeStats,
    };
  }

  if (workspaceChangeStats) {
    nextThread = {
      ...nextThread,
      workspaceChangeStats,
    };
  }

  return nextThread;
}

async function getWorkspaceChangeStats(cwd) {
  const value = String(cwd || '').trim();
  if (!value) {
    return null;
  }

  const cached = workspaceChangeStatsCache.get(value);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const topLevel = (await runGitCommand(value, ['rev-parse', '--show-toplevel'])).trim();
  if (!topLevel) {
    workspaceChangeStatsCache.set(value, {
      expiresAt: Date.now() + GIT_CHANGE_STATS_CACHE_TTL_MS,
      value: null,
    });
    return null;
  }

  const output =
    (await runGitCommand(value, ['diff', '--numstat', 'HEAD', '--'])) ||
    (await runGitCommand(value, ['diff', '--numstat', '--'])) ||
    '';

  let linesAdded = 0;
  let linesDeleted = 0;
  for (const line of output.split('\n')) {
    const match = line.match(/^(\d+|-)\s+(\d+|-)\s+/);
    if (!match) {
      continue;
    }
    linesAdded += Number(match[1]) || 0;
    linesDeleted += Number(match[2]) || 0;
  }

  const valueToCache = linesAdded || linesDeleted ? { linesAdded, linesDeleted } : null;
  workspaceChangeStatsCache.set(value, {
    expiresAt: Date.now() + GIT_CHANGE_STATS_CACHE_TTL_MS,
    value: valueToCache,
  });
  return valueToCache;
}

async function runGitCommand(cwd, args) {
  return new Promise((resolve) => {
    const child = spawn('git', ['-C', cwd, ...args], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let stdout = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.on('error', () => resolve(''));
    child.on('close', (code) => resolve(code === 0 ? stdout.trim() : ''));
  });
}

async function deriveThreadStatusFromSessionFile(filePath) {
  if (!filePath) {
    return null;
  }

  const records = await readJsonlTail(filePath, 1024 * 1024);
  for (let index = records.length - 1; index >= 0; index -= 1) {
    const record = records[index];
    if (record?.type !== 'event_msg' || typeof record.payload !== 'object' || !record.payload) {
      continue;
    }

    const eventType = String(record.payload.type || '').toLowerCase();
    if (eventType === 'task_started') {
      return { type: 'active' };
    }
    if (eventType === 'task_complete' || eventType === 'turn_aborted') {
      return { type: 'idle' };
    }
  }

  return null;
}

async function getThreadTailSummary(filePath) {
  if (!filePath) {
    return null;
  }

  let stat;
  try {
    stat = await fs.stat(filePath);
  } catch {
    return null;
  }

  const cacheKey = `${filePath}:${stat.size}:${stat.mtimeMs}`;
  const cached = threadTailSummaryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const records = await readJsonlTail(filePath, THREAD_TAIL_READ_BYTES);
  const summary = summarizeThreadTailRecords(records);
  threadTailSummaryCache.clear();
  threadTailSummaryCache.set(cacheKey, summary);
  return summary;
}

function summarizeThreadTailRecords(records) {
  const turns = [];
  const turnsById = new Map();
  const callItemsByCallId = new Map();
  const sessionItemsBySessionId = new Map();
  let currentTurn = null;
  let currentTurnId = '';
  let currentTurnIndex = 0;
  let status = null;

  const ensureCurrentTurn = (turnId = '', turnStatus = 'completed') => {
    const resolvedId = turnId || currentTurnId || `tail-turn-${currentTurnIndex + 1}`;
    currentTurnId = resolvedId;
    if (turnsById.has(resolvedId)) {
      currentTurn = turnsById.get(resolvedId);
      if (turnStatus === 'active') {
        currentTurn.status = { type: 'active' };
      }
      return currentTurn;
    }
    if (!currentTurn || currentTurn.id !== resolvedId) {
      currentTurnIndex += 1;
      currentTurn = {
        id: resolvedId,
        items: [],
        status: { type: turnStatus },
        startedAt: null,
        completedAt: null,
        durationMs: null,
      };
      turns.push(currentTurn);
      turnsById.set(resolvedId, currentTurn);
    }
    return currentTurn;
  };

  const finalizeCurrentTurn = (turnStatus = 'completed', completedAt = null) => {
    if (!currentTurn) {
      return;
    }
    currentTurn.status = { type: turnStatus };
    if (!currentTurn.completedAt && Number.isFinite(completedAt)) {
      currentTurn.completedAt = completedAt;
    }
    if (
      Number.isFinite(currentTurn.startedAt) &&
      Number.isFinite(currentTurn.completedAt) &&
      currentTurn.completedAt >= currentTurn.startedAt
    ) {
      currentTurn.durationMs = currentTurn.completedAt - currentTurn.startedAt;
    }
    for (const item of currentTurn.items) {
      if (isStructuredActivityItem(item) && String(item.status || '').toLowerCase() !== 'completed') {
        item.status = turnStatus === 'active' ? 'active' : 'completed';
        item.live = turnStatus === 'active';
      }
    }
    currentTurn = null;
  };

  for (const record of records) {
    if (!record || typeof record !== 'object') {
      continue;
    }

    if (record.type === 'turn_context' && typeof record.payload === 'object' && record.payload?.turn_id) {
      currentTurnId = String(record.payload.turn_id);
      const turn = ensureCurrentTurn(currentTurnId, 'active');
      if (!Number.isFinite(turn.startedAt)) {
        turn.startedAt = parseRecordTimestamp(record.timestamp);
      }
      continue;
    }

    if (record.type === 'event_msg' && typeof record.payload === 'object' && record.payload) {
      const eventType = String(record.payload.type || '').toLowerCase();
      if (eventType === 'task_started') {
        finalizeCurrentTurn('completed', parseRecordTimestamp(record.timestamp));
        currentTurnId = String(record.payload.turn_id || currentTurnId || '');
        currentTurn = ensureCurrentTurn(currentTurnId, 'active');
        currentTurn.status = { type: 'active' };
        currentTurn.startedAt = parseRecordTimestamp(record.timestamp);
        status = { type: 'active' };
        continue;
      }
      if (eventType === 'task_complete') {
        finalizeCurrentTurn('completed', parseRecordTimestamp(record.timestamp));
        status = { type: 'idle' };
        continue;
      }
      if (eventType === 'turn_aborted') {
        finalizeCurrentTurn('interrupted', parseRecordTimestamp(record.timestamp));
        status = { type: 'idle' };
        continue;
      }
      continue;
    }

    if (record.type !== 'response_item' || typeof record.payload !== 'object' || !record.payload) {
      continue;
    }

    if (record.payload.type === 'function_call') {
      const nextItem = structuredItemFromFunctionCall(record.payload);
      if (nextItem) {
        ensureCurrentTurn(currentTurnId).items.push(nextItem);
        if (record.payload.call_id) {
          callItemsByCallId.set(String(record.payload.call_id), nextItem);
        }
      } else if (record.payload.name === 'write_stdin') {
        const args = parseJsonObject(record.payload.arguments);
        if (record.payload.call_id && args?.session_id) {
          callItemsByCallId.set(String(record.payload.call_id), {
            type: 'sessionPoll',
            sessionId: String(args.session_id),
          });
        }
      }
      continue;
    }

    if (record.payload.type === 'function_call_output') {
      updateStructuredItemFromCallOutput({
        payload: record.payload,
        callItemsByCallId,
        sessionItemsBySessionId,
      });
      continue;
    }

    if (record.payload.type !== 'message') {
      continue;
    }

    if (record.payload.role === 'user') {
      const text = extractTextFromResponseContent(record.payload.content);
      if (!text || isTurnAbortMessage(text)) {
        continue;
      }
      const turn = ensureCurrentTurn(currentTurnId);
      if (!Number.isFinite(turn.startedAt)) {
        turn.startedAt = parseRecordTimestamp(record.timestamp);
      }
      turn.items.push({
        type: 'userMessage',
        id: `tail-user-${currentTurnIndex}-${currentTurn?.items.length || 0}`,
        content: [{ type: 'text', text }],
      });
      continue;
    }

    if (record.payload.role === 'assistant') {
      const text = extractTextFromResponseContent(record.payload.content);
      if (!text) {
        continue;
      }
      const turn = ensureCurrentTurn(currentTurnId);
      if (!Number.isFinite(turn.startedAt)) {
        turn.startedAt = parseRecordTimestamp(record.timestamp);
      }
      turn.items.push({
        type: 'agentMessage',
        id: `tail-assistant-${currentTurnIndex}-${currentTurn?.items.length || 0}`,
        text,
      });
    }
  }

  if (currentTurn) {
    finalizeCurrentTurn(String(currentTurn.status?.type || 'completed'));
  }

  const filteredTurns = turns.filter((turn) => Array.isArray(turn.items) && turn.items.length);
  const recentTurns = filteredTurns.slice(-THREAD_PREVIEW_TURN_LIMIT);
  const changeStats = aggregateThreadChangeStats(filteredTurns);

  return {
    status,
    changeStats,
    recentTurns,
    turnsById: Object.fromEntries(recentTurns.map((turn) => [turn.id, turn])),
  };
}

function aggregateThreadChangeStats(turns) {
  let linesAdded = 0;
  let linesDeleted = 0;

  for (const turn of Array.isArray(turns) ? turns : []) {
    for (const item of Array.isArray(turn?.items) ? turn.items : []) {
      if (String(item?.type || '') !== 'fileChange') {
        continue;
      }
      for (const change of Array.isArray(item.changes) ? item.changes : []) {
        linesAdded += Number(change?.linesAdded) || 0;
        linesDeleted += Number(change?.linesDeleted) || 0;
      }
    }
  }

  return { linesAdded, linesDeleted };
}

function sortThreadTurns(turns) {
  return turns.slice().sort((left, right) => compareThreadTurns(left, right));
}

function compareThreadTurns(left, right) {
  const leftKey = threadTurnSortKey(left);
  const rightKey = threadTurnSortKey(right);
  if (leftKey !== rightKey) {
    return leftKey - rightKey;
  }
  return String(left?.id || '').localeCompare(String(right?.id || ''));
}

function threadTurnSortKey(turn) {
  const startedAt = Number(turn?.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0) {
    return startedAt;
  }
  const completedAt = Number(turn?.completedAt);
  if (Number.isFinite(completedAt) && completedAt > 0) {
    return completedAt;
  }
  return threadTurnIdSortKey(turn?.id);
}

function threadTurnIdSortKey(value) {
  const text = String(value || '').trim();
  if (!text) {
    return 0;
  }
  const compact = text.replace(/-/g, '');
  const prefix = compact.slice(0, 12);
  if (/^[0-9a-f]+$/i.test(prefix)) {
    try {
      return Number.parseInt(prefix, 16);
    } catch {
      return 0;
    }
  }
  return 0;
}

function extractTextFromResponseContent(content) {
  if (!Array.isArray(content)) {
    return '';
  }
  const parts = [];
  for (const item of content) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    if ((item.type === 'input_text' || item.type === 'output_text') && item.text) {
      parts.push(String(item.text));
    }
  }
  return parts.join('\n').trim();
}

function isTurnAbortMessage(text) {
  return String(text || '').includes('<turn_aborted>');
}

function mergeSessionSummaryIntoTurn(turn, summaryTurn) {
  if (!turn || !summaryTurn || !Array.isArray(summaryTurn.items) || !summaryTurn.items.length) {
    if (!turn || !summaryTurn) {
      return turn;
    }
    return {
      ...turn,
      ...(turn.startedAt == null && summaryTurn.startedAt != null ? { startedAt: summaryTurn.startedAt } : {}),
      ...(turn.completedAt == null && summaryTurn.completedAt != null ? { completedAt: summaryTurn.completedAt } : {}),
      ...(turn.durationMs == null && summaryTurn.durationMs != null ? { durationMs: summaryTurn.durationMs } : {}),
    };
  }

  const existingItems = Array.isArray(turn.items) ? turn.items : [];
  const existingIds = new Set(existingItems.map((item) => item?.id).filter(Boolean));
  const extras = summaryTurn.items.filter(
    (item) => isStructuredActivityItem(item) && item.id && !existingIds.has(item.id)
  );
  if (!extras.length) {
    return {
      ...turn,
      ...(turn.startedAt == null && summaryTurn.startedAt != null ? { startedAt: summaryTurn.startedAt } : {}),
      ...(turn.completedAt == null && summaryTurn.completedAt != null ? { completedAt: summaryTurn.completedAt } : {}),
      ...(turn.durationMs == null && summaryTurn.durationMs != null ? { durationMs: summaryTurn.durationMs } : {}),
    };
  }

  return {
    ...turn,
    items: existingItems.concat(extras),
    ...(turn.startedAt == null && summaryTurn.startedAt != null ? { startedAt: summaryTurn.startedAt } : {}),
    ...(turn.completedAt == null && summaryTurn.completedAt != null ? { completedAt: summaryTurn.completedAt } : {}),
    ...(turn.durationMs == null && summaryTurn.durationMs != null ? { durationMs: summaryTurn.durationMs } : {}),
  };
}

function isStructuredActivityItem(item) {
  return ['commandExecution', 'fileChange', 'mcpToolCall', 'reasoning', 'plan'].includes(
    String(item?.type || '')
  );
}

function structuredItemFromFunctionCall(payload) {
  const name = String(payload?.name || '');
  const args = parseJsonObject(payload?.arguments);
  const callId = String(payload?.call_id || `tail-call-${Date.now()}`);

  if (name === 'exec_command') {
    const command = String(args?.cmd || '').trim();
    return {
      type: 'commandExecution',
      id: callId,
      command,
      commandActions: command ? [{ command }] : [],
      shell: String(args?.shell || ''),
      workdir: String(args?.workdir || ''),
      rawOutput: '',
      status: 'active',
      live: true,
    };
  }

  if (name === 'apply_patch') {
    const patchText = String(payload?.arguments || '');
    const parsedPatches = parseApplyPatchFiles(patchText);
    const patchSummary = summarizePatchText(patchText, parsedPatches);
    return {
      type: 'fileChange',
      id: callId,
      path: patchSummary.path,
      changes: patchSummary.changes,
      patches: parsedPatches,
      patchText,
      status: 'active',
      live: true,
    };
  }

  if (name === 'update_plan') {
    const plan = normalizeStructuredPlan(args);
    if (!plan.items.length) {
      return null;
    }
    return {
      type: 'plan',
      id: callId,
      items: plan.items,
      explanation: plan.explanation,
      status: 'active',
      live: true,
    };
  }

  if (name.startsWith('mcp__') || name.includes('playwright') || name.includes('browser_')) {
    const { server, tool } = parseToolCallName(name);
    return {
      type: 'mcpToolCall',
      id: callId,
      server,
      tool,
      toolName: tool,
      status: 'active',
      live: true,
    };
  }

  return null;
}

function updateStructuredItemFromCallOutput({ payload, callItemsByCallId, sessionItemsBySessionId }) {
  const callId = String(payload?.call_id || '');
  if (!callId) {
    return;
  }

  const tracked = callItemsByCallId.get(callId);
  if (!tracked) {
    return;
  }

  if (tracked.type === 'plan') {
    tracked.status = 'completed';
    tracked.live = false;
    return;
  }

  const output = String(payload?.output || '');
  if (tracked.type === 'sessionPoll') {
    const sessionItem = sessionItemsBySessionId.get(String(tracked.sessionId || ''));
    if (sessionItem) {
      appendStructuredOutput(sessionItem, output);
      if (/Process exited with code/i.test(output)) {
        sessionItem.status = 'completed';
        sessionItem.live = false;
      }
    }
    return;
  }

  const sessionId = extractRunningSessionId(output);
  if (sessionId) {
    sessionItemsBySessionId.set(sessionId, tracked);
    tracked.status = 'active';
    tracked.live = true;
    appendStructuredOutput(tracked, output);
    return;
  }

  appendStructuredOutput(tracked, output);
  if (/Process exited with code/i.test(output) || /Exit code:/i.test(output)) {
    tracked.status = 'completed';
    tracked.live = false;
  }
}

function extractRunningSessionId(output) {
  const match = String(output || '').match(/session ID[: ]+(\d+)/i);
  return match ? match[1] : '';
}

function parseJsonObject(value) {
  if (!value || typeof value !== 'string') {
    return null;
  }
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeStructuredPlan(value) {
  const rawItems =
    value?.plan ||
    value?.items ||
    value?.steps ||
    value?.structuredOutput?.plan?.items ||
    value?.structuredOutput?.items ||
    [];
  const items = Array.isArray(rawItems)
    ? rawItems
        .map((entry) => {
          const text = String(entry?.text || entry?.step || entry?.title || '').trim();
          if (!text) {
            return null;
          }
          return {
            text,
            status: normalizeStructuredPlanStatus(entry?.status),
          };
        })
        .filter(Boolean)
    : [];
  return {
    explanation: String(value?.explanation || '').trim(),
    items,
  };
}

function normalizeStructuredPlanStatus(value) {
  const status = String(value || '').toLowerCase();
  if (status === 'completed' || status === 'done') {
    return 'completed';
  }
  if (status === 'in_progress' || status === 'inprogress' || status === 'active' || status === 'running') {
    return 'in_progress';
  }
  return 'pending';
}

function parseToolCallName(name) {
  const value = String(name || '');
  if (value.startsWith('mcp__')) {
    const trimmed = value.slice('mcp__'.length);
    const [server, tool = trimmed] = trimmed.split('__');
    return { server, tool };
  }
  return { server: 'tool', tool: value };
}

function inferFilePathFromPatch(patchText) {
  const match = String(patchText || '').match(/\*\*\* (?:Add|Update|Delete) File: ([^\n]+)/);
  return match ? match[1] : '';
}

function parseApplyPatchFiles(patchText) {
  const lines = String(patchText || '').split('\n');
  const files = [];
  let current = null;

  const flushCurrent = () => {
    if (!current) {
      return;
    }
    const patchLines = current.patchLines.slice();
    files.push({
      changeType: current.changeType,
      path: current.path,
      oldPath: current.oldPath,
      newPath: current.newPath,
      linesAdded: current.linesAdded,
      linesDeleted: current.linesDeleted,
      patchText: patchLines.join('\n').trimEnd(),
    });
    current = null;
  };

  for (const line of lines) {
    const fileMatch = line.match(/^\*\*\* (Add|Update|Delete) File: ([^\n]+)$/);
    if (fileMatch) {
      flushCurrent();
      const changeType = fileMatch[1].toLowerCase();
      const path = fileMatch[2];
      current = {
        changeType,
        path,
        oldPath: changeType === 'add' ? '' : path,
        newPath: changeType === 'delete' ? '' : path,
        linesAdded: 0,
        linesDeleted: 0,
        patchLines: [line],
      };
      continue;
    }

    if (!current) {
      continue;
    }

    if (line === '*** End Patch') {
      flushCurrent();
      break;
    }

    current.patchLines.push(line);
    if (line.startsWith('*** Move to: ')) {
      current.newPath = line.slice('*** Move to: '.length).trim();
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) {
      current.linesAdded += 1;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      current.linesDeleted += 1;
    }
  }

  flushCurrent();
  return files;
}

function summarizePatchText(patchText, parsedFiles = parseApplyPatchFiles(patchText)) {
  const text = String(patchText || '');
  const normalizedFiles = Array.isArray(parsedFiles) ? parsedFiles.filter(Boolean) : [];
  const path = normalizedFiles[0]?.newPath || normalizedFiles[0]?.oldPath || inferFilePathFromPatch(text);
  let linesAdded = 0;
  let linesDeleted = 0;

  if (normalizedFiles.length) {
    for (const file of normalizedFiles) {
      linesAdded += Number(file.linesAdded) || 0;
      linesDeleted += Number(file.linesDeleted) || 0;
    }
  } else {
    for (const line of text.split('\n')) {
      if (!line || line.startsWith('+++') || line.startsWith('---')) {
        continue;
      }
      if (line.startsWith('+')) {
        linesAdded += 1;
      } else if (line.startsWith('-')) {
        linesDeleted += 1;
      }
    }
  }

  const changes = normalizedFiles.length
    ? normalizedFiles.map((file) => ({
        newPath: file.newPath,
        oldPath: file.oldPath,
        linesAdded: file.linesAdded,
        linesDeleted: file.linesDeleted,
      }))
    : path
      ? [
          {
            newPath: path,
            oldPath: path,
            linesAdded,
            linesDeleted,
          },
        ]
      : [];

  return { path, linesAdded, linesDeleted, changes };
}

function parseRecordTimestamp(value) {
  const time = Date.parse(String(value || ''));
  return Number.isFinite(time) ? time : null;
}

function appendStructuredOutput(item, output) {
  if (!item || !output) {
    return;
  }
  const next = item.rawOutput ? `${item.rawOutput}\n${output}` : output;
  item.rawOutput = truncateTail(next, 24 * 1024);
}

function truncateTail(value, limit) {
  const text = String(value || '');
  if (text.length <= limit) {
    return text;
  }
  return text.slice(text.length - limit);
}

async function readJsonlTail(filePath, byteLimit) {
  const handle = await fs.open(filePath, 'r');
  try {
    const stat = await handle.stat();
    const length = Math.max(0, Math.min(byteLimit, stat.size));
    if (!length) {
      return [];
    }

    const start = Math.max(0, stat.size - length);
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, start);
    let text = buffer.toString('utf8');
    if (start > 0) {
      const firstNewline = text.indexOf('\n');
      text = firstNewline === -1 ? '' : text.slice(firstNewline + 1);
    }

    const records = [];
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }
      try {
        records.push(JSON.parse(trimmed));
      } catch {
        // Ignore partial or malformed tail lines.
      }
    }
    return records;
  } catch {
    return [];
  } finally {
    await handle.close();
  }
}

function requireAuth(req, res) {
  if (!req.url.startsWith('/v1/')) {
    return true;
  }

  const auth = req.headers.authorization || '';
  if (auth === `Bearer ${BRIDGE_TOKEN}`) {
    return true;
  }

  unauthorized(res);
  return false;
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) {
    return {};
  }

  return JSON.parse(text);
}

function parseSessionPath(pathname) {
  const match = pathname.match(
    /^\/v1\/sessions\/([A-Za-z0-9-]+)(?:\/(request|notify|respond|events))?$/
  );
  if (!match) {
    return null;
  }
  return {
    sessionId: match[1],
    action: match[2] || 'detail',
  };
}

function appServerHealthUrl() {
  const url = new URL(APP_SERVER_URL);
  const protocol = url.protocol === 'wss:' ? 'https:' : 'http:';
  return `${protocol}//${url.host}/healthz`;
}

async function waitForAppServer() {
  const healthUrl = appServerHealthUrl();
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(healthUrl);
      if (response.ok) {
        return true;
      }
    } catch {
      // keep retrying
    }
    await delay(250);
  }
  return false;
}

async function ensureAppServer() {
  if (await waitForAppServer()) {
    return { managed: false, healthUrl: appServerHealthUrl() };
  }

  if (!AUTOSTART_APP_SERVER) {
    throw new Error('codex app-server is not reachable and autostart is disabled');
  }

  if (!appServerProcess) {
    appServerManagedByBridge = true;
    appServerProcess = spawn('codex', ['app-server', '--listen', APP_SERVER_URL], {
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    appServerProcess.stderr.on('data', (chunk) => {
      process.stderr.write(`[app-server] ${chunk}`);
    });

    appServerProcess.on('exit', (code, signal) => {
      log('app-server exited', { code, signal });
      appServerProcess = null;
    });
  }

  const ready = await waitForAppServer();
  if (!ready) {
    throw new Error('failed to start codex app-server');
  }

  return { managed: appServerManagedByBridge, healthUrl: appServerHealthUrl() };
}

async function createSession(body) {
  await ensureAppServer();

  const session = new AppServerSession({
    id: randomUUID(),
    url: body.appServerUrl || APP_SERVER_URL,
  });

  await session.connect();
  const initializeResponse = await session.initialize(body);
  sessions.set(session.id, session);

  return {
    session: session.toJSON(),
    initializeResponse,
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (!requireAuth(req, res)) {
      return;
    }

    if (
      req.method === 'GET' &&
      (url.pathname === '/health' || url.pathname === '/healthz')
    ) {
      const appServerReachable = await waitForAppServer();
      const appServerStartupMode = AUTOSTART_APP_SERVER ? 'lazy_on_first_session' : 'disabled';
      json(res, 200, {
        status: 'ok',
        bridge: {
          host: BRIDGE_HOST,
          port: BRIDGE_PORT,
          tokenConfigured: Boolean(process.env.CODEX_REMOTE_BEARER_TOKEN),
        },
        appServer: {
          url: APP_SERVER_URL,
          healthUrl: appServerHealthUrl(),
          reachable: appServerReachable,
          managedByBridge: appServerManagedByBridge,
          startupMode: appServerStartupMode,
          willAutostartOnSession: AUTOSTART_APP_SERVER,
          readyForFirstSession: appServerReachable || AUTOSTART_APP_SERVER,
        },
        sessions: Array.from(sessions.values()).map((session) => session.toJSON()),
        machine: {
          hostname: os.hostname(),
          platform: process.platform,
          arch: process.arch,
          node: process.version,
        },
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/v1/sessions') {
      const body = await readJson(req);
      const response = await createSession(body);
      json(res, 201, response);
      return;
    }

    const sessionPath = parseSessionPath(url.pathname);
    if (!sessionPath) {
      notFound(res);
      return;
    }

    const session = sessions.get(sessionPath.sessionId);
    if (!session) {
      notFound(res);
      return;
    }

    if (req.method === 'GET' && sessionPath.action === 'detail') {
      json(res, 200, { session: session.toJSON() });
      return;
    }

    if (req.method === 'DELETE' && sessionPath.action === 'detail') {
      session.close();
      sessions.delete(session.id);
      json(res, 200, { deleted: true, sessionId: session.id });
      return;
    }

    if (req.method === 'POST' && sessionPath.action === 'request') {
      const body = await readJson(req);
      const response = await session.request(body);
      const enrichedResponse = await enrichAppServerResponse(body.method, response);
      json(res, 200, enrichedResponse);
      return;
    }

    if (req.method === 'POST' && sessionPath.action === 'notify') {
      const body = await readJson(req);
      await session.notify(body);
      json(res, 202, { delivered: true });
      return;
    }

    if (req.method === 'POST' && sessionPath.action === 'respond') {
      const body = await readJson(req);
      await session.respond(body);
      json(res, 202, { delivered: true });
      return;
    }

    if (req.method === 'GET' && sessionPath.action === 'events') {
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      });
      res.write('\n');
      session.addEventClient(res);

      const ping = setInterval(() => {
        res.write(`event: ping\ndata: ${Date.now()}\n\n`);
      }, 25000);
      ping.unref?.();

      req.on('close', () => {
        clearInterval(ping);
        session.removeEventClient(res);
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

server.listen(BRIDGE_PORT, BRIDGE_HOST, async () => {
  log('remote bridge listening', {
    host: BRIDGE_HOST,
    port: BRIDGE_PORT,
    appServerUrl: APP_SERVER_URL,
    appServerHealthUrl: appServerHealthUrl(),
    autostartAppServer: AUTOSTART_APP_SERVER,
    bearerToken: BRIDGE_TOKEN,
  });
});

async function shutdown() {
  for (const session of sessions.values()) {
    session.close();
  }
  sessions.clear();

  await new Promise((resolve) => server.close(resolve));

  if (appServerProcess && appServerManagedByBridge) {
    const child = appServerProcess;
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 3000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
}

process.on('SIGINT', async () => {
  await shutdown();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await shutdown();
  process.exit(0);
});
