(function () {
  'use strict';

  const config = window.__CODEX_WEB_HOST_CONFIG__ || {};
  const hostId = config.hostId || 'local';
  const bridgeBaseUrl = (config.bridgeBaseUrl || '').replace(/\/$/, '');
  const bridgeToken = config.bridgeToken || '';
  const controlBaseUrl = (config.controlBaseUrl || '/control').replace(/\/$/, '');
  const defaultModelProvider =
    typeof config.defaultModelProvider === 'string' && config.defaultModelProvider
      ? config.defaultModelProvider
      : null;
  const defaultModel =
    typeof config.defaultModel === 'string' && config.defaultModel ? config.defaultModel : null;
  const defaultServiceTier =
    typeof config.defaultServiceTier === 'string' && config.defaultServiceTier
      ? config.defaultServiceTier
      : null;
  const defaultPersonality =
    typeof config.defaultPersonality === 'string' && config.defaultPersonality
      ? config.defaultPersonality
      : null;
  const defaultReasoningEffort =
    typeof config.defaultReasoningEffort === 'string' && config.defaultReasoningEffort
      ? config.defaultReasoningEffort
      : null;
  const defaultWorkspaceRoot = config.defaultWorkspaceRoot || '/';
  const deviceApiBaseUrl = (config.deviceApiBaseUrl || '/device-api').replace(/\/$/, '');
  const homeDir = config.homeDir || '';
  const deviceHost = window.location.hostname || '127.0.0.1';
  const platform = config.platform || 'linux';
  const arch = config.arch || 'x64';
  const appVersion = config.appVersion || '0.1.0';
  const buildFlavor = config.buildFlavor || 'dev';
  const buildNumber = config.buildNumber || null;
  const requestedAuthMethod =
    config.authMethod === 'none'
      ? null
      : config.authMethod === 'apikey'
        ? 'apikey'
        : 'chatgpt';
  const browserAuth = {
    accountId:
      typeof config.authAccountId === 'string' && config.authAccountId
        ? config.authAccountId
        : 'codex-web-device-account',
    authMethod: requestedAuthMethod,
    email:
      typeof config.authEmail === 'string' && config.authEmail
        ? config.authEmail
        : 'device@codex.local',
    enabled: requestedAuthMethod != null,
    openAIAuth: requestedAuthMethod,
    plan:
      typeof config.authPlan === 'string' && config.authPlan ? config.authPlan : null,
    requiresAuth: requestedAuthMethod == null,
    userId:
      typeof config.authUserId === 'string' && config.authUserId
        ? config.authUserId
        : 'codex-web-device-user',
  };
  const managedRemoteHostPrefix = 'remote-ssh-codex-managed:';
  const relayBridgeSessionPrefix = 'relay-session:';
  const storagePrefix = 'codex-web-host';
  const currentUrl = new URL(window.location.href);
  const requestedHostIdFromUrl = currentUrl.searchParams.get('hostId');

  let sessionId = null;
  let sessionReadyPromise = null;
  let streamAbortController = null;
  let remoteEventSource = null;
  let remoteEventHostId = null;
  let remoteEventSessionId = null;
  let remoteSessionReadyPromise = null;
  let bootstrapReady = false;
  let bootstrapPromise = null;
  let reconnectTimer = null;
  let isBridgeShutdown = false;

  const sharedObjects = new Map([
    [
      'host_config',
      {
        id: hostId,
        display_name: 'Device',
        kind: 'local',
      },
    ],
    [
      'remote_connections',
      [],
    ],
  ]);
  const sharedObjectSubscribers = new Map();
  const pendingFetches = new Map();
  const pendingStreams = new Map();
  const pendingRemoteResponses = new Map();
  const completedRemoteResponses = new Map();
  const workspaceLabels = loadJsonStorage('workspace-labels', {});
  const workspaceRootState = loadJsonStorage('workspace-root-state', {
    activeRoots: [defaultWorkspaceRoot],
    roots: [defaultWorkspaceRoot],
  });
  const globalState = loadJsonStorage('global-state', {});
  const configurationState = loadJsonStorage('configuration-state', {
    appearanceDarkChromeTheme: null,
    appearanceDarkCodeThemeId: null,
    appearanceLightChromeTheme: null,
    appearanceLightCodeThemeId: null,
    appearanceTheme: 'system',
    codeFontSize: null,
    followUpQueueMode: null,
    localeOverride: null,
    preventSleepWhileRunning: null,
    runCodexInWindowsSubsystemForLinux: false,
    sansFontSize: null,
    usePointerCursors: true,
  });
  const remoteConnectionOverrides = loadJsonStorage('remote-connection-overrides', {});
  const relayDeviceState = loadJsonStorage('relay-device-state', {
    clientName: 'codex-web',
    displayName: 'Codex Web Host',
    mobileToken: '',
    sessionsByHostId: {},
    statesByHostId: {},
  });
  const persistedAtoms = sanitizePersistedAtomsState(
    loadJsonStorage('persisted-atoms', {
      selectedRemoteHostId: null,
    })
  );
  const initialSelectedRemoteHostId = normalizeInitialRemoteHostSelection(
    persistedAtoms.selectedRemoteHostId
  );
  persistedAtoms.selectedRemoteHostId = initialSelectedRemoteHostId;
  saveJsonStorage('persisted-atoms', persistedAtoms);

  if (
    typeof globalState['selected-remote-host-id'] === 'string' &&
    globalState['selected-remote-host-id'].length > 0 &&
    globalState['selected-remote-host-id'] !== initialSelectedRemoteHostId
  ) {
    globalState['selected-remote-host-id'] = initialSelectedRemoteHostId;
    saveJsonStorage('global-state', globalState);
  }

  if (initialSelectedRemoteHostId) {
    if (currentUrl.searchParams.get('hostId') !== initialSelectedRemoteHostId) {
      currentUrl.searchParams.set('hostId', initialSelectedRemoteHostId);
      window.history.replaceState(window.history.state, '', currentUrl.toString());
    }
    sharedObjects.set('host_config', {
      id: initialSelectedRemoteHostId,
      display_name: getManagedHostDisplayName(initialSelectedRemoteHostId) || 'Device',
      kind: 'ssh',
    });
  } else if (requestedHostIdFromUrl && requestedHostIdFromUrl !== hostId) {
    currentUrl.searchParams.delete('hostId');
    window.history.replaceState(window.history.state, '', currentUrl.toString());
  }

  if (window.location.pathname.startsWith('/settings')) {
    const currentState = window.history.state;
    const nextState =
      currentState && typeof currentState === 'object'
        ? { workspaceRoot: defaultWorkspaceRoot, ...currentState }
        : { workspaceRoot: defaultWorkspaceRoot };
    window.history.replaceState(nextState, '', window.location.href);
  }

  function loadJsonStorage(key, fallbackValue) {
    try {
      const raw = window.localStorage.getItem(`${storagePrefix}:${key}`);
      if (!raw) {
        return cloneValue(fallbackValue);
      }
      return JSON.parse(raw);
    } catch {
      return cloneValue(fallbackValue);
    }
  }

  function saveJsonStorage(key, value) {
    try {
      window.localStorage.setItem(`${storagePrefix}:${key}`, JSON.stringify(value));
    } catch {
      // Ignore storage write failures.
    }
  }

  function cloneValue(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function isValidEnvironmentAtom(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    if (!Array.isArray(value.repos)) {
      return false;
    }
    if (
      value.repo_map != null &&
      (typeof value.repo_map !== 'object' || Array.isArray(value.repo_map))
    ) {
      return false;
    }
    return true;
  }

  function createEmptyEnvironmentAtom() {
    return {
      repo_map: {},
      repos: [],
    };
  }

  function sanitizePersistedAtomsState(value) {
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const next = {};

    if (
      typeof source.selectedRemoteHostId === 'string' &&
      source.selectedRemoteHostId.trim().length > 0
    ) {
      next.selectedRemoteHostId = source.selectedRemoteHostId;
    } else {
      next.selectedRemoteHostId = null;
    }

    if (Object.prototype.hasOwnProperty.call(source, 'codexCloudAccess')) {
      next.codexCloudAccess = cloneValue(source.codexCloudAccess);
    }

    next.environment = isValidEnvironmentAtom(source.environment)
      ? cloneValue(source.environment)
      : createEmptyEnvironmentAtom();

    for (const [key, atomValue] of Object.entries(source)) {
      if (Object.prototype.hasOwnProperty.call(next, key)) {
        continue;
      }
      next[key] = cloneValue(atomValue);
    }

    return next;
  }

  function normalizeInitialRemoteHostSelection(value) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      return null;
    }
    if (requestedHostIdFromUrl === value) {
      return value;
    }
    return null;
  }

  function shouldHonorRendererRemoteSelection(value) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      return true;
    }
    if (!value.startsWith(managedRemoteHostPrefix)) {
      return true;
    }
    return requestedHostIdFromUrl === value;
  }

  function normalizeWorkspaceRoot(value) {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    if (/^[A-Za-z]:[\\/]+$/.test(trimmed)) {
      return trimmed;
    }
    return trimmed.length > 1 ? trimmed.replace(/[\\/]+$/, '') : trimmed;
  }

  function basenameForPath(value) {
    const normalized = normalizeWorkspaceRoot(value);
    if (!normalized || normalized === '/') {
      return normalized || '/';
    }
    const parts = normalized.split(/[\\/]/).filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1] : normalized;
  }

  function uniqueWorkspaceRoots(values) {
    const seen = new Set();
    const roots = [];
    for (const value of values || []) {
      const normalized = normalizeWorkspaceRoot(value);
      if (!normalized || seen.has(normalized)) {
        continue;
      }
      seen.add(normalized);
      roots.push(normalized);
    }
    const normalizedDefaultWorkspaceRoot = normalizeWorkspaceRoot(defaultWorkspaceRoot);
    if (
      normalizedDefaultWorkspaceRoot &&
      !seen.has(normalizedDefaultWorkspaceRoot)
    ) {
      roots.unshift(normalizedDefaultWorkspaceRoot);
    }
    return roots;
  }

  function saveWorkspaceLabels() {
    saveJsonStorage('workspace-labels', workspaceLabels);
  }

  function saveWorkspaceRootState() {
    saveJsonStorage('workspace-root-state', workspaceRootState);
  }

  function ensureWorkspaceLabel(root) {
    const normalizedRoot = normalizeWorkspaceRoot(root);
    if (!normalizedRoot) {
      return;
    }
    if (
      typeof workspaceLabels[normalizedRoot] === 'string' &&
      workspaceLabels[normalizedRoot].trim()
    ) {
      return;
    }
    workspaceLabels[normalizedRoot] = basenameForPath(normalizedRoot);
  }

  function ensureWorkspaceRootState() {
    const nextRoots = uniqueWorkspaceRoots(
      Array.isArray(workspaceRootState.roots) ? workspaceRootState.roots : []
    );
    const nextActiveRoots = uniqueWorkspaceRoots(
      Array.isArray(workspaceRootState.activeRoots) && workspaceRootState.activeRoots.length > 0
        ? workspaceRootState.activeRoots
        : nextRoots
    );
    workspaceRootState.roots = nextRoots;
    workspaceRootState.activeRoots = nextActiveRoots.length > 0 ? nextActiveRoots : nextRoots;
    for (const root of workspaceRootState.roots) {
      ensureWorkspaceLabel(root);
    }
  }

  function getWorkspaceRoots() {
    ensureWorkspaceRootState();
    return workspaceRootState.activeRoots.slice();
  }

  function getWorkspaceRootOptions() {
    ensureWorkspaceRootState();
    return workspaceRootState.roots.slice();
  }

  function mergeWorkspaceRoots(roots, options) {
    const settings = options || {};
    const discoveredRoots = uniqueWorkspaceRoots(Array.isArray(roots) ? roots : []);
    if (discoveredRoots.length === 0) {
      return false;
    }

    ensureWorkspaceRootState();
    const existingRoots = settings.prependExistingRoots
      ? [...workspaceRootState.roots, ...discoveredRoots]
      : [...discoveredRoots, ...workspaceRootState.roots];
    const existingActiveRoots = settings.prependExistingRoots
      ? [...workspaceRootState.activeRoots, ...discoveredRoots]
      : [...discoveredRoots, ...workspaceRootState.activeRoots];
    const nextRoots = uniqueWorkspaceRoots(existingRoots);
    const nextActiveRoots = uniqueWorkspaceRoots(
      settings.updateActiveRoots === false ? workspaceRootState.activeRoots : existingActiveRoots
    );

    let labelsChanged = false;
    for (const root of nextRoots) {
      const before = workspaceLabels[root];
      ensureWorkspaceLabel(root);
      if (workspaceLabels[root] !== before) {
        labelsChanged = true;
      }
    }

    const rootsChanged = JSON.stringify(nextRoots) !== JSON.stringify(workspaceRootState.roots);
    const activeRootsChanged =
      JSON.stringify(nextActiveRoots) !== JSON.stringify(workspaceRootState.activeRoots);
    if (!rootsChanged && !activeRootsChanged && !labelsChanged) {
      return false;
    }

    workspaceRootState.roots = nextRoots;
    workspaceRootState.activeRoots = nextActiveRoots;
    saveWorkspaceRootState();
    if (labelsChanged) {
      saveWorkspaceLabels();
    }
    return true;
  }

  function extractWorkspaceRootCandidate(value) {
    if (typeof value === 'string') {
      return normalizeWorkspaceRoot(value);
    }
    if (!value || typeof value !== 'object') {
      return null;
    }
    return normalizeWorkspaceRoot(
      value.workspaceRoot || value.root || value.path || value.cwd || value.value || null
    );
  }

  function learnWorkspaceRootsFromThreads(threads, options) {
    const roots = [];
    for (const thread of Array.isArray(threads) ? threads : []) {
      const root = extractWorkspaceRootCandidate(thread && thread.cwd ? thread.cwd : thread);
      if (root) {
        roots.push(root);
      }
    }
    return mergeWorkspaceRoots(roots, options);
  }

  function learnWorkspaceRootsFromPayload(method, payload, options) {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const result =
      payload && typeof payload === 'object' && payload.result && typeof payload.result === 'object'
        ? payload.result
        : payload;
    switch (method) {
      case 'thread/list':
        return learnWorkspaceRootsFromThreads(result.data, options);
      case 'thread/read':
      case 'thread/start':
        return learnWorkspaceRootsFromThreads(result.thread ? [result.thread] : [], options);
      default:
        return false;
    }
  }

  function learnWorkspaceRootsFromEvent(method, params) {
    if (!params || typeof params !== 'object') {
      return false;
    }
    if (params.thread) {
      return learnWorkspaceRootsFromThreads([params.thread], {
        prependExistingRoots: true,
      });
    }
    if (method === 'thread/started' || method === 'thread/updated') {
      const root = extractWorkspaceRootCandidate(params.cwd || params.workspaceRoot);
      return root
        ? mergeWorkspaceRoots([root], {
            prependExistingRoots: true,
          })
        : false;
    }
    return false;
  }

  function inferCommandActionType(action, command) {
    if (!action || typeof action !== 'object') {
      return 'unknown';
    }

    if (
      action.type === 'read' ||
      action.type === 'listFiles' ||
      action.type === 'search' ||
      action.type === 'unknown'
    ) {
      return action.type;
    }

    if (typeof action.query === 'string' && action.query.trim()) {
      return 'search';
    }

    if (typeof action.name === 'string' && action.name.trim()) {
      return 'read';
    }

    const normalizedCommand = typeof command === 'string' ? command.trim() : '';
    if (/^(cat|sed|head|tail|less|more)\b/.test(normalizedCommand)) {
      return 'read';
    }
    if (/^(ls|find|fd|tree)\b/.test(normalizedCommand) || /--files\b/.test(normalizedCommand)) {
      return 'listFiles';
    }
    if (/^(rg|grep)\b/.test(normalizedCommand)) {
      return 'search';
    }

    return 'unknown';
  }

  function sanitizeCommandAction(action) {
    if (!action || typeof action !== 'object') {
      return null;
    }

    const command =
      typeof action.command === 'string'
        ? action.command
        : typeof action.cmd === 'string'
          ? action.cmd
          : '';
    const type = inferCommandActionType(action, command);
    const nextAction = {
      ...action,
      type,
      command,
      cmd: command,
    };

    if (type !== 'read') {
      delete nextAction.name;
    } else if (typeof nextAction.name !== 'string') {
      nextAction.name =
        typeof nextAction.path === 'string' && nextAction.path
          ? nextAction.path.split(/[\\/]/).filter(Boolean).pop() || nextAction.path
          : '';
    }

    if (type !== 'search') {
      delete nextAction.query;
    } else if (typeof nextAction.query !== 'string') {
      nextAction.query = '';
    }

    if (
      type !== 'read' &&
      type !== 'listFiles' &&
      type !== 'search' &&
      type !== 'unknown'
    ) {
      nextAction.type = 'unknown';
    }

    if (typeof nextAction.path !== 'string') {
      delete nextAction.path;
    }

    return nextAction;
  }

  function sanitizeCommandExecutionItem(item) {
    if (!item || typeof item !== 'object') {
      return item;
    }

    const actions = Array.isArray(item.commandActions)
      ? item.commandActions
          .map(sanitizeCommandAction)
          .filter((action) => action && typeof action.command === 'string')
      : [];

    return {
      ...item,
      command: typeof item.command === 'string' ? item.command : '',
      commandActions: actions,
    };
  }

  function extractTranscriptText(value) {
    if (typeof value === 'string') {
      return value;
    }
    if (!Array.isArray(value)) {
      return '';
    }
    return value
      .map((part) => {
        if (!part || typeof part !== 'object') {
          return '';
        }
        return typeof part.text === 'string' ? part.text : '';
      })
      .filter(Boolean)
      .join('\n');
  }

  function normalizePlanStepStatus(value) {
    const status = String(value || '').trim().toLowerCase();
    if (status === 'completed' || status === 'done') {
      return 'completed';
    }
    if (
      status === 'in_progress' ||
      status === 'inprogress' ||
      status === 'active' ||
      status === 'running'
    ) {
      return 'in_progress';
    }
    return 'pending';
  }

  function normalizeTurnStatus(value) {
    const status =
      typeof value === 'string'
        ? value
        : value && typeof value === 'object' && typeof value.type === 'string'
          ? value.type
          : '';
    switch (String(status).trim().toLowerCase()) {
      case 'active':
      case 'running':
      case 'in_progress':
      case 'inprogress':
        return 'inProgress';
      case 'interrupted':
      case 'aborted':
      case 'cancelled':
      case 'canceled':
        return 'interrupted';
      default:
        return 'completed';
    }
  }

  function isTranscriptItemCompleted(item) {
    if (!item || typeof item !== 'object') {
      return true;
    }
    if (typeof item.completed === 'boolean') {
      return item.completed;
    }
    const status = String(item.status || '').trim().toLowerCase();
    if (status) {
      return !['active', 'running', 'in_progress', 'inprogress', 'pending'].includes(status);
    }
    if (item.live === true) {
      return false;
    }
    return true;
  }

  function normalizeExecParsedCommand(item) {
    const sanitized = sanitizeCommandExecutionItem(item);
    const action =
      Array.isArray(sanitized.commandActions) && sanitized.commandActions.length > 0
        ? sanitized.commandActions[0]
        : null;
    const type = action ? String(action.type || '').trim() : '';
    const base = {
      command: sanitized.command || '',
      isFinished: isTranscriptItemCompleted(item),
      raw: sanitized.command || '',
      type: 'unknown',
    };

    if (type === 'read') {
      return {
        ...base,
        name:
          typeof action.name === 'string'
            ? action.name
            : typeof action.path === 'string'
              ? action.path.split(/[\\/]/).filter(Boolean).pop() || action.path
              : '',
        path: typeof action.path === 'string' ? action.path : '',
        type: 'read',
      };
    }

    if (type === 'search') {
      return {
        ...base,
        query: typeof action.query === 'string' ? action.query : '',
        type: 'search',
      };
    }

    if (type === 'listFiles') {
      return {
        ...base,
        path: typeof action.path === 'string' ? action.path : '',
        type: 'list_files',
      };
    }

    return base;
  }

  function normalizeFileChangeMap(item) {
    const result = {};
    for (const change of Array.isArray(item && item.changes) ? item.changes : []) {
      if (!change || typeof change !== 'object') {
        continue;
      }
      const targetPath =
        typeof change.newPath === 'string' && change.newPath
          ? change.newPath
          : typeof change.oldPath === 'string' && change.oldPath
            ? change.oldPath
            : typeof item.path === 'string'
              ? item.path
              : '';
      if (!targetPath) {
        continue;
      }
      result[targetPath] = {
        additions: Number(change.linesAdded) || 0,
        deletions: Number(change.linesDeleted) || 0,
        move_path:
          typeof change.newPath === 'string' &&
          typeof change.oldPath === 'string' &&
          change.newPath !== change.oldPath
            ? change.newPath
            : undefined,
        type:
          change.oldPath == null
            ? 'add'
            : change.newPath == null
              ? 'delete'
              : 'update',
        unified_diff: typeof change.unifiedDiff === 'string' ? change.unifiedDiff : '',
      };
    }
    return result;
  }

  function normalizeMcpToolCallResult(item, completed) {
    if (!completed) {
      return null;
    }
    const content =
      typeof item.output === 'string'
        ? item.output
        : typeof item.rawOutput === 'string'
          ? item.rawOutput
          : '';
    if (String(item.status || '').trim().toLowerCase() === 'interrupted') {
      return {
        error: content || 'Tool call interrupted',
        type: 'error',
      };
    }
    return {
      content: content || null,
      structuredContent:
        item.structuredContent && typeof item.structuredContent === 'object'
          ? cloneValue(item.structuredContent)
          : null,
      type: 'success',
    };
  }

  function normalizeTranscriptItem(item) {
    if (!item || typeof item !== 'object') {
      return item;
    }

    const completed = isTranscriptItemCompleted(item);
    const type = String(item.type || '').trim();
    switch (type) {
      case 'userMessage':
        return {
          attachments: Array.isArray(item.attachments) ? item.attachments : [],
          autoResolveSync: Boolean(item.autoResolveSync),
          commentCount: Number(item.commentCount) || 0,
          id: item.id || '',
          images: Array.isArray(item.images) ? item.images : [],
          message: extractTranscriptText(item.content || item.message || ''),
          pullRequestFixMode: Boolean(item.pullRequestFixMode),
          referencesPriorConversation: Boolean(item.referencesPriorConversation),
          reviewMode: Boolean(item.reviewMode),
          type: 'user-message',
        };
      case 'agentMessage':
        return {
          completed,
          content: extractTranscriptText(item.content || item.text || item.message || ''),
          id: item.id || '',
          renderPlaceholderWhileStreaming: false,
          type: 'assistant-message',
        };
      case 'reasoning':
        return {
          completed,
          content: extractTranscriptText(item.content || item.text || item.message || ''),
          id: item.id || '',
          type: 'reasoning',
        };
      case 'commandExecution': {
        const normalized = sanitizeCommandExecutionItem(item);
        const executionStatus = completed
          ? String(item.status || '').trim().toLowerCase() === 'interrupted'
            ? 'interrupted'
            : 'completed'
          : 'in_progress';
        return {
          cmd: normalized.command || '',
          cwd:
            typeof item.cwd === 'string'
              ? item.cwd
              : typeof normalized.workdir === 'string'
                ? normalized.workdir
                : '',
          executionStatus,
          id: item.id || '',
          output: {
            exitCode:
              typeof item.exitCode === 'number' && Number.isFinite(item.exitCode)
                ? item.exitCode
                : null,
            output:
              typeof item.rawOutput === 'string'
                ? item.rawOutput
                : typeof item.output === 'string'
                  ? item.output
                  : '',
          },
          parsedCmd: normalizeExecParsedCommand(item),
          processId:
            typeof item.processId === 'number' && Number.isFinite(item.processId)
              ? item.processId
              : null,
          type: 'exec',
        };
      }
      case 'mcpToolCall':
        return {
          callId: item.id || '',
          completed,
          durationMs:
            typeof item.durationMs === 'number' && Number.isFinite(item.durationMs)
              ? item.durationMs
              : null,
          id: item.id || '',
          invocation: {
            arguments:
              item.arguments && typeof item.arguments === 'object'
                ? cloneValue(item.arguments)
                : null,
            server:
              typeof item.server === 'string' && item.server
                ? item.server
                : 'device',
            tool:
              typeof item.tool === 'string' && item.tool
                ? item.tool
                : typeof item.toolName === 'string' && item.toolName
                  ? item.toolName
                  : 'tool',
          },
          result: normalizeMcpToolCallResult(item, completed),
          type: 'mcp-tool-call',
        };
      case 'plan':
        return {
          completed,
          id: item.id || '',
          plan: Array.isArray(item.items)
            ? item.items
                .map((entry) => {
                  if (!entry || typeof entry !== 'object') {
                    return null;
                  }
                  const text = String(entry.text || entry.step || entry.title || '').trim();
                  if (!text) {
                    return null;
                  }
                  return {
                    status: normalizePlanStepStatus(entry.status),
                    text,
                  };
                })
                .filter(Boolean)
            : [],
          type: 'todo-list',
        };
      case 'fileChange':
        return {
          changes: normalizeFileChangeMap(item),
          grantRoot: typeof item.grantRoot === 'string' ? item.grantRoot : null,
          id: item.id || '',
          success:
            String(item.status || '').trim().toLowerCase() === 'interrupted'
              ? false
              : completed,
          type: 'patch',
        };
      case 'contextCompaction':
        return {
          completed,
          id: item.id || '',
          type: 'context-compaction',
        };
      case 'user-message':
        return {
          ...item,
          attachments: Array.isArray(item.attachments) ? item.attachments : [],
          images: Array.isArray(item.images) ? item.images : [],
          message: typeof item.message === 'string' ? item.message : '',
        };
      case 'assistant-message':
        return {
          ...item,
          completed,
          content: extractTranscriptText(item.content || ''),
        };
      case 'reasoning':
        return {
          ...item,
          completed,
          content: extractTranscriptText(item.content || ''),
        };
      case 'proposed-plan':
        return {
          ...item,
          completed,
          content: typeof item.content === 'string' ? item.content : '',
        };
      case 'todo-list':
        return {
          ...item,
          completed,
          plan: Array.isArray(item.plan) ? item.plan : [],
        };
      case 'mcp-tool-call':
        return {
          ...item,
          completed,
          invocation:
            item.invocation && typeof item.invocation === 'object'
              ? {
                  ...item.invocation,
                  server:
                    typeof item.invocation.server === 'string' && item.invocation.server
                      ? item.invocation.server
                      : 'device',
                  tool:
                    typeof item.invocation.tool === 'string' && item.invocation.tool
                      ? item.invocation.tool
                      : 'tool',
                }
              : {
                  server: 'device',
                  tool: 'tool',
                },
        };
      case 'exec':
        return {
          ...item,
          cmd: typeof item.cmd === 'string' ? item.cmd : '',
          executionStatus:
            typeof item.executionStatus === 'string' && item.executionStatus
              ? item.executionStatus
              : completed
                ? 'completed'
                : 'in_progress',
          output:
            item.output && typeof item.output === 'object'
              ? item.output
              : {
                  exitCode: null,
                  output: '',
                },
          parsedCmd:
            item.parsedCmd && typeof item.parsedCmd === 'object'
              ? {
                  ...item.parsedCmd,
                  isFinished:
                    typeof item.parsedCmd.isFinished === 'boolean'
                      ? item.parsedCmd.isFinished
                      : completed,
                }
              : {
                  command: typeof item.cmd === 'string' ? item.cmd : '',
                  isFinished: completed,
                  raw: typeof item.cmd === 'string' ? item.cmd : '',
                  type: 'unknown',
                },
        };
      default:
        return item;
    }
  }

  function sanitizeThreadTurn(turn) {
    if (!turn || typeof turn !== 'object') {
      return turn;
    }

    const items = Array.isArray(turn.items)
      ? turn.items.map(normalizeTranscriptItem)
      : turn.items;

    return {
      ...turn,
      status: normalizeTurnStatus(turn.status),
      items,
    };
  }

  function sanitizeThreadState(thread) {
    if (!thread || typeof thread !== 'object') {
      return thread;
    }

    let nextThread = thread;
    if (
      thread.status &&
      typeof thread.status === 'object' &&
      thread.status.type === 'active' &&
      !Array.isArray(thread.status.activeFlags)
    ) {
      nextThread = {
        ...nextThread,
        status: {
          ...thread.status,
          activeFlags: [],
        },
      };
    }

    if (
      nextThread.threadRuntimeStatus &&
      typeof nextThread.threadRuntimeStatus === 'object' &&
      nextThread.threadRuntimeStatus.type === 'active' &&
      !Array.isArray(nextThread.threadRuntimeStatus.activeFlags)
    ) {
      nextThread = {
        ...nextThread,
        threadRuntimeStatus: {
          ...nextThread.threadRuntimeStatus,
          activeFlags: [],
        },
      };
    }

    if (Array.isArray(nextThread.turns)) {
      nextThread = {
        ...nextThread,
        turns: nextThread.turns.map(sanitizeThreadTurn),
      };
    }
    return nextThread;
  }

  function sanitizeThreadPayload(method, payload) {
    if (!payload || typeof payload !== 'object') {
      return payload;
    }

    const result =
      payload.result && typeof payload.result === 'object' ? payload.result : null;
    if (method === 'thread/list' && result && Array.isArray(result.data)) {
      return {
        ...payload,
        result: {
          ...result,
          data: result.data.map(sanitizeThreadState),
        },
      };
    }
    if (
      (method === 'thread/read' || method === 'thread/start' || method === 'thread/resume') &&
      result &&
      result.thread
    ) {
      return {
        ...payload,
        result: {
          ...result,
          thread: sanitizeThreadState(result.thread),
        },
      };
    }
    return payload;
  }

  function isHostedCopilotProvider(value) {
    return typeof value === 'string' && value.startsWith('codex_vscode_');
  }

  function normalizeRequestConfig(configValue) {
    if (!configValue || typeof configValue !== 'object' || Array.isArray(configValue)) {
      return configValue;
    }

    const nextConfig = { ...configValue };
    if (defaultModelProvider) {
      if (
        !nextConfig.model_provider ||
        isHostedCopilotProvider(nextConfig.model_provider)
      ) {
        nextConfig.model_provider = defaultModelProvider;
      }
      for (const key of Object.keys(nextConfig)) {
        if (key.startsWith('model_providers.codex_vscode_')) {
          delete nextConfig[key];
        }
      }
    }
    return nextConfig;
  }

  function normalizeOutgoingRequest(request) {
    if (!request || typeof request !== 'object' || typeof request.method !== 'string') {
      return request;
    }

    const nextRequest = {
      ...request,
      params:
        request.params && typeof request.params === 'object' ? { ...request.params } : request.params,
    };

    switch (request.method) {
      case 'thread/start':
      case 'thread/resume': {
        const params = nextRequest.params && typeof nextRequest.params === 'object'
          ? nextRequest.params
          : {};
        if (
          defaultModelProvider &&
          (!params.modelProvider || isHostedCopilotProvider(params.modelProvider))
        ) {
          params.modelProvider = defaultModelProvider;
        }
        if (defaultModel && !params.model) {
          params.model = defaultModel;
        }
        if (defaultServiceTier && params.serviceTier == null) {
          params.serviceTier = defaultServiceTier;
        }
        if (defaultPersonality && params.personality == null) {
          params.personality = defaultPersonality;
        }
        if (Object.prototype.hasOwnProperty.call(params, 'config')) {
          params.config = normalizeRequestConfig(params.config);
        } else if (defaultModelProvider) {
          params.config = {
            model_provider: defaultModelProvider,
          };
        }
        nextRequest.params = params;
        return nextRequest;
      }
      case 'turn/start': {
        const params = nextRequest.params && typeof nextRequest.params === 'object'
          ? nextRequest.params
          : {};
        if (defaultModel && params.model == null) {
          params.model = defaultModel;
        }
        if (defaultServiceTier && params.serviceTier == null) {
          params.serviceTier = defaultServiceTier;
        }
        if (defaultPersonality && params.personality == null) {
          params.personality = defaultPersonality;
        }
        if (defaultReasoningEffort && params.effort == null) {
          params.effort = defaultReasoningEffort;
        }
        if (
          params.collaborationMode &&
          typeof params.collaborationMode === 'object' &&
          params.collaborationMode.settings &&
          typeof params.collaborationMode.settings === 'object'
        ) {
          params.collaborationMode = {
            ...params.collaborationMode,
            settings: {
              ...params.collaborationMode.settings,
              ...(defaultModel && params.collaborationMode.settings.model == null
                ? { model: defaultModel }
                : {}),
              ...(defaultReasoningEffort &&
              params.collaborationMode.settings.reasoning_effort == null
                ? { reasoning_effort: defaultReasoningEffort }
                : {}),
              ...(defaultPersonality &&
              params.collaborationMode.settings.personality == null
                ? { personality: defaultPersonality }
                : {}),
            },
          };
        }
        nextRequest.params = params;
        return nextRequest;
      }
      default:
        return nextRequest;
    }
  }

  ensureWorkspaceRootState();
  saveWorkspaceRootState();
  saveWorkspaceLabels();

  function postToView(type, payload) {
    window.postMessage({ type, ...payload }, window.location.origin);
  }

  function saveRelayDeviceState() {
    saveJsonStorage('relay-device-state', relayDeviceState);
  }

  function saveRemoteConnectionOverrides() {
    saveJsonStorage('remote-connection-overrides', remoteConnectionOverrides);
  }

  function saveGlobalState() {
    saveJsonStorage('global-state', globalState);
  }

  function setSelectedRemoteHostState(targetHostId) {
    persistedAtoms.selectedRemoteHostId = targetHostId || null;
    saveJsonStorage('persisted-atoms', persistedAtoms);
    globalState['selected-remote-host-id'] = persistedAtoms.selectedRemoteHostId;
    saveGlobalState();
    emitPersistedAtomUpdate('selectedRemoteHostId', persistedAtoms.selectedRemoteHostId, false);
  }

  function notifySharedObject(key) {
    postToView('shared-object-updated', { key, value: cloneValue(sharedObjects.get(key)) });
  }

  function syncSharedObjects() {
    for (const key of sharedObjects.keys()) {
      notifySharedObject(key);
    }
  }

  function syncPersistedAtoms() {
    postToView('persisted-atom-sync', { state: cloneValue(persistedAtoms) });
  }

  function emitPersistedAtomUpdate(key, value, deleted) {
    postToView('persisted-atom-updated', {
      key,
      value: deleted ? undefined : cloneValue(value),
      deleted: Boolean(deleted),
    });
  }

  function emitHostConnectionState(targetHostId, state, errorMessage, transport) {
    postToView('codex-app-server-connection-changed', {
      hostId: targetHostId,
      mostRecentErrorMessage: errorMessage || null,
      state,
      transport: transport || 'web',
    });
  }

  function setConnectionState(state, errorMessage) {
    emitHostConnectionState(hostId, state, errorMessage, 'web');
  }

  function emitFocusState() {
    postToView('electron-window-focus-changed', {
      isFocused: document.hasFocus(),
    });
  }

  const uiTextReplacements = new Map([
    ['Connections', 'Device'],
    ['Manage your remote Codex connections', 'Manage your device connections'],
    ['SSH connections', 'Devices'],
    ['Add connection', 'Add device'],
    ['No SSH connections found yet. Add one or refresh your SSH config.', 'No devices found yet.'],
    ['Choose a section', 'Pick what you want to change'],
    [
      'Keep thread-specific controls in the workspace. Global setup and archived data live here.',
      'General handles theme. Remote handles pairing, devices, and session status. Data controls lets you restore archived threads.',
    ],
  ]);

  function rewriteUiText(root) {
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const current = node.nodeValue;
      if (!current) {
        continue;
      }
      const trimmed = current.trim();
      const replacement = uiTextReplacements.get(trimmed);
      if (!replacement) {
        continue;
      }
      const prefixLength = current.indexOf(trimmed);
      const suffixLength = current.length - prefixLength - trimmed.length;
      node.nodeValue = `${current.slice(0, prefixLength)}${replacement}${current.slice(
        current.length - suffixLength
      )}`;
    }
  }

  function installUiTextRewriter() {
    const apply = () => rewriteUiText(document.body);
    apply();
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          rewriteUiText(mutation.target.parentNode || document.body);
          continue;
        }
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            rewriteUiText(node.parentNode || document.body);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            rewriteUiText(node);
          }
        }
      }
    });
    observer.observe(document.body, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  function log(level, message, extra) {
    const consoleMethod = console[level] || console.log;
    if (extra) {
      consoleMethod.call(console, `[codex-host] ${message}`, extra);
    } else {
      consoleMethod.call(console, `[codex-host] ${message}`);
    }
  }

  function authHeaders() {
    return relayDeviceState.mobileToken
      ? { Authorization: `Bearer ${relayDeviceState.mobileToken}` }
      : {};
  }

  function setRelayConnectionStatus(targetHostId, state, errorMessage, extra) {
    const relayDeviceId = resolveRelayDeviceId(targetHostId);
    const uiHostId = resolveRelayUiHostId(targetHostId, extra && extra.displayName);
    relayDeviceState.statesByHostId[relayDeviceId] = {
      ...(relayDeviceState.statesByHostId[relayDeviceId] || {}),
      ...(extra || {}),
      errorMessage: errorMessage || null,
      state,
    };
    saveRelayDeviceState();
    emitHostConnectionState(uiHostId, state, errorMessage, 'relay');
  }

  function clearRelayConnectionStatus(targetHostId) {
    const relayDeviceId = resolveRelayDeviceId(targetHostId);
    const uiHostId = resolveRelayUiHostId(targetHostId, null);
    delete relayDeviceState.statesByHostId[relayDeviceId];
    delete relayDeviceState.sessionsByHostId[relayDeviceId];
    saveRelayDeviceState();
    emitHostConnectionState(uiHostId, 'disconnected', null, 'relay');
  }

  async function readJsonResponse(response) {
    const text = await response.text();
    if (!text) {
      return null;
    }
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  function errorMessageForCode(errorCode, response, body) {
    switch (errorCode) {
      case 'device_auth_not_found':
        return 'relay agent credentials are not available yet';
      case 'device_offline':
        return 'bridge agent is offline';
      case 'pairing_code_not_found':
        return 'pairing code expired; refresh and try again';
      case 'invalid_mobile_token':
        return 'saved device identity expired';
      case 'device_not_found':
        return 'device not found';
      case 'remote_session_not_found':
        return 'remote session expired';
      default:
        if (body && typeof body === 'object' && typeof body.message === 'string' && body.message) {
          return body.message;
        }
        return errorCode || `${response.status} ${response.statusText}`;
    }
  }

  async function jsonRequest(baseUrl, pathname, options) {
    const headers = new Headers(options && options.headers ? options.headers : {});
    if (!headers.has('Content-Type') && options && options.body != null) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${baseUrl}${pathname}`, {
      ...options,
      headers,
    });
    const body = await readJsonResponse(response);
    if (!response.ok) {
      const errorCode =
        body && typeof body === 'object' && typeof body.error === 'string' ? body.error : '';
      const error = new Error(errorMessageForCode(errorCode, response, body));
      error.code = errorCode;
      error.status = response.status;
      error.payload = body;
      throw error;
    }
    return body;
  }

  function controlRequest(pathname, options) {
    return jsonRequest(controlBaseUrl, pathname, options);
  }

  function deviceApiRequest(pathname, options) {
    return jsonRequest(deviceApiBaseUrl, pathname, options);
  }

  function toManagedRemoteHostId(displayName) {
    const normalized =
      typeof displayName === 'string' && displayName.trim() ? displayName.trim() : 'Device';
    return `${managedRemoteHostPrefix}${encodeURIComponent(normalized)}`;
  }

  function getManagedHostDisplayName(targetHostId) {
    if (
      typeof targetHostId !== 'string' ||
      !targetHostId.startsWith(managedRemoteHostPrefix)
    ) {
      return null;
    }
    const encodedDisplayName = targetHostId.slice(managedRemoteHostPrefix.length);
    try {
      return decodeURIComponent(encodedDisplayName);
    } catch {
      return encodedDisplayName;
    }
  }

  function getRelayConnections() {
    const connections = sharedObjects.get('remote_connections');
    return Array.isArray(connections) ? connections : [];
  }

  function findRelayConnection(targetHostId) {
    if (typeof targetHostId !== 'string' || targetHostId.length === 0) {
      return null;
    }
    return (
      getRelayConnections().find(
        (connection) =>
          connection &&
          (connection.hostId === targetHostId || connection.relayDeviceId === targetHostId)
      ) || null
    );
  }

  function getRemoteConnectionOverrideByDeviceId(deviceId) {
    const directEntry = remoteConnectionOverrides[deviceId];
    if (directEntry && typeof directEntry === 'object') {
      return directEntry;
    }

    for (const value of Object.values(remoteConnectionOverrides)) {
      if (value && typeof value === 'object' && value.relayDeviceId === deviceId) {
        return value;
      }
    }

    const legacyEntries = Object.entries(remoteConnectionOverrides).filter(
      ([key, value]) =>
        key.startsWith(managedRemoteHostPrefix) && value && typeof value === 'object'
    );
    if (legacyEntries.length === 1) {
      return legacyEntries[0][1];
    }

    return {};
  }

  function inferRelayDeviceIdFromManagedHostId(targetHostId) {
    if (
      typeof targetHostId !== 'string' ||
      !targetHostId.startsWith(managedRemoteHostPrefix)
    ) {
      return null;
    }

    const encodedDisplayName = targetHostId.slice(managedRemoteHostPrefix.length);
    let decodedDisplayName = '';
    try {
      decodedDisplayName = decodeURIComponent(encodedDisplayName);
    } catch {
      decodedDisplayName = encodedDisplayName;
    }

    for (const [deviceId, value] of Object.entries(remoteConnectionOverrides)) {
      if (
        value &&
        typeof value === 'object' &&
        typeof value.displayName === 'string' &&
        value.displayName === decodedDisplayName
      ) {
        return deviceId;
      }
    }

    const sessionIds = Object.keys(relayDeviceState.sessionsByHostId);
    if (sessionIds.length === 1) {
      return sessionIds[0];
    }

    const stateIds = Object.keys(relayDeviceState.statesByHostId);
    if (stateIds.length === 1) {
      return stateIds[0];
    }

    return null;
  }

  function resolveRelayDeviceId(targetHostId) {
    const connection = findRelayConnection(targetHostId);
    if (connection && typeof connection.relayDeviceId === 'string') {
      return connection.relayDeviceId;
    }
    const inferredDeviceId = inferRelayDeviceIdFromManagedHostId(targetHostId);
    if (inferredDeviceId) {
      return inferredDeviceId;
    }
    return targetHostId;
  }

  function resolveRelayUiHostId(targetHostId, displayName) {
    const connection = findRelayConnection(targetHostId);
    if (connection && typeof connection.hostId === 'string') {
      return connection.hostId;
    }
    return toManagedRemoteHostId(displayName);
  }

  function getSelectedRemoteHostId() {
    if (
      typeof persistedAtoms.selectedRemoteHostId === 'string' &&
      persistedAtoms.selectedRemoteHostId.length > 0
    ) {
      return persistedAtoms.selectedRemoteHostId;
    }
    if (
      typeof globalState['selected-remote-host-id'] === 'string' &&
      globalState['selected-remote-host-id'].length > 0
    ) {
      return globalState['selected-remote-host-id'];
    }
    return null;
  }

  function getViewHostId(detail) {
    if (detail && typeof detail.hostId === 'string' && detail.hostId.length > 0) {
      return detail.hostId;
    }
    return hostId;
  }

  function resolveViewHostId(detail) {
    const selectedRemoteHostId = getSelectedRemoteHostId();
    if (selectedRemoteHostId) {
      return selectedRemoteHostId;
    }
    if (detail && typeof detail.hostId === 'string' && detail.hostId.length > 0) {
      return detail.hostId;
    }
    return hostId;
  }

  function shouldUseRelayTransport(targetHostId) {
    const selectedRemoteHostId = getSelectedRemoteHostId();
    if (selectedRemoteHostId && selectedRemoteHostId !== hostId) {
      return true;
    }
    return Boolean(
      targetHostId &&
        targetHostId !== hostId &&
        (findRelayConnection(targetHostId) || String(targetHostId).startsWith(managedRemoteHostPrefix))
    );
  }

  function getRelaySessionForHostId(targetHostId) {
    const relayDeviceId = resolveRelayDeviceId(targetHostId);
    return relayDeviceState.sessionsByHostId[relayDeviceId] || null;
  }

  function toRelayBridgeSessionId(remoteSessionId) {
    return `${relayBridgeSessionPrefix}${remoteSessionId}`;
  }

  function buildRelayConnectionEntry(device) {
    const override = getRemoteConnectionOverrideByDeviceId(device.deviceId);
    const displayName = override.displayName || device.deviceName || 'Device';
    const sshAlias =
      typeof override.sshAlias === 'string' && override.sshAlias.trim()
        ? override.sshAlias.trim()
        : null;
    return {
      autoConnect:
        typeof override.autoConnect === 'boolean' ? override.autoConnect : true,
      displayName,
      hostId: toManagedRemoteHostId(displayName),
      identity: override.identity || 'relay',
      relayDeviceId: device.deviceId,
      source: 'codex-managed',
      sshAlias,
      sshHost: override.sshHost || deviceHost,
      sshPort:
        typeof override.sshPort === 'number' && Number.isFinite(override.sshPort)
          ? override.sshPort
          : null,
    };
  }

  function setRelayConnections(connections) {
    setSharedObjectValue('remote_connections', connections);
  }

  function updateSelectedRemoteHostId(targetHostId) {
    setSelectedRemoteHostState(targetHostId);
  }

  async function ensureRelayIdentity() {
    if (relayDeviceState.mobileToken) {
      return relayDeviceState.mobileToken;
    }
    const payload = await controlRequest('/api/mobile/auth/anonymous', {
      method: 'POST',
      body: JSON.stringify({
        clientName: relayDeviceState.clientName,
        displayName: relayDeviceState.displayName,
      }),
    });
    relayDeviceState.mobileToken = payload && payload.mobileToken ? payload.mobileToken : '';
    saveRelayDeviceState();
    return relayDeviceState.mobileToken;
  }

  async function fetchPairedDevices() {
    await ensureRelayIdentity();
    try {
      const payload = await controlRequest('/api/mobile/me', {
        method: 'GET',
        headers: authHeaders(),
      });
      return payload && Array.isArray(payload.devices) ? payload.devices : [];
    } catch (error) {
      if (error && error.code === 'invalid_mobile_token') {
        relayDeviceState.mobileToken = '';
        saveRelayDeviceState();
        await ensureRelayIdentity();
        const retryPayload = await controlRequest('/api/mobile/me', {
          method: 'GET',
          headers: authHeaders(),
        });
        return retryPayload && Array.isArray(retryPayload.devices) ? retryPayload.devices : [];
      }
      throw error;
    }
  }

  async function ensureDevicePaired(targetHostId) {
    const existingDevices = await fetchPairedDevices();
    if (existingDevices.some((device) => device.deviceId === targetHostId)) {
      return existingDevices.find((device) => device.deviceId === targetHostId) || null;
    }

    async function pairWithFreshCode() {
      const refreshPayload = await deviceApiRequest('/pairing/refresh', {
        method: 'POST',
      });
      const pairingCode =
        refreshPayload && typeof refreshPayload.pairingCode === 'string'
          ? refreshPayload.pairingCode
          : refreshPayload &&
              refreshPayload.device &&
              typeof refreshPayload.device.pairingCode === 'string'
            ? refreshPayload.device.pairingCode
            : '';
      if (!pairingCode) {
        throw new Error('pairing code is unavailable for the local relay device');
      }

      await controlRequest('/api/mobile/pair', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          pairingCode,
          clientName: relayDeviceState.clientName,
        }),
      });
    }

    try {
      await pairWithFreshCode();
    } catch (error) {
      if (error && error.code === 'pairing_code_not_found') {
        await pairWithFreshCode();
      } else {
        throw error;
      }
    }
    const pairedDevices = await fetchPairedDevices();
    return pairedDevices.find((device) => device.deviceId === targetHostId) || null;
  }

  async function fetchLocalRelayDevice() {
    const payload = await deviceApiRequest('/device', {
      method: 'GET',
    });
    return payload && payload.device ? payload.device : null;
  }

  async function refreshRelayDeviceList() {
    let device = null;
    try {
      device = await fetchLocalRelayDevice();
    } catch (error) {
      setRelayConnections([]);
      return {
        device: null,
        remoteConnections: [],
      };
    }

    const remoteConnections = device ? [buildRelayConnectionEntry(device)] : [];
    setRelayConnections(remoteConnections);

    for (const connection of remoteConnections) {
      const existingState = relayDeviceState.statesByHostId[connection.relayDeviceId];
      const nextState =
        device && device.online === false ? 'disconnected' : existingState?.state || 'disconnected';
      const nextError =
        device && device.online === false ? 'bridge agent is offline' : existingState?.errorMessage || null;
      setRelayConnectionStatus(connection.relayDeviceId, nextState, nextError, {
        displayName: connection.displayName,
        selectedDeviceId: connection.relayDeviceId,
      });
    }

    return {
      device,
      remoteConnections,
    };
  }

  async function connectRelayDevice(targetHostId) {
    const connection = findRelayConnection(targetHostId);
    const relayDeviceId =
      connection && typeof connection.relayDeviceId === 'string'
        ? connection.relayDeviceId
        : targetHostId;
    const uiHostId =
      connection && typeof connection.hostId === 'string'
        ? connection.hostId
        : resolveRelayUiHostId(targetHostId, connection && connection.displayName);
    const device = await fetchLocalRelayDevice();
    if (!device || device.deviceId !== relayDeviceId) {
      throw new Error('device not found');
    }
    if (!device.online) {
      throw new Error('bridge agent is offline');
    }

    const pairedDevice = await ensureDevicePaired(relayDeviceId);
    if (!pairedDevice) {
      throw new Error('unable to pair device');
    }

    const payload = await controlRequest('/api/mobile/sessions', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        deviceId: relayDeviceId,
      }),
    });
    const remoteSessionId =
      payload && payload.session && payload.session.remoteSessionId
        ? payload.session.remoteSessionId
        : null;

    relayDeviceState.sessionsByHostId[relayDeviceId] = {
      remoteSessionId,
      selectedDeviceId: relayDeviceId,
      uiHostId,
    };
    saveRelayDeviceState();
    updateSelectedRemoteHostId(uiHostId);
    setRelayConnectionStatus(relayDeviceId, 'connected', null, {
      displayName: connection && connection.displayName ? connection.displayName : device.deviceName,
      remoteSessionId,
      selectedDeviceId: relayDeviceId,
    });
    ensureRemoteTransport(uiHostId).catch((error) => {
      log('error', 'failed to activate remote transport after connect', error);
    });
    return {
      state: 'connected',
    };
  }

  async function disconnectRelayDevice(targetHostId) {
    const connection = findRelayConnection(targetHostId);
    const relayDeviceId =
      connection && typeof connection.relayDeviceId === 'string'
        ? connection.relayDeviceId
        : targetHostId;
    const uiHostId =
      connection && typeof connection.hostId === 'string' ? connection.hostId : targetHostId;
    clearRelayConnectionStatus(relayDeviceId);
    if (
      persistedAtoms.selectedRemoteHostId === targetHostId ||
      persistedAtoms.selectedRemoteHostId === relayDeviceId ||
      persistedAtoms.selectedRemoteHostId === uiHostId
    ) {
      updateSelectedRemoteHostId(null);
      closeRemoteEventStream();
      initBridgeSession().catch((error) => {
        log('error', 'failed to restore local bridge after disconnect', error);
      });
    }
    return {
      state: 'disconnected',
    };
  }

  async function saveRelayConnections(params) {
    const nextConnections =
      params && Array.isArray(params.remoteConnections) ? params.remoteConnections : [];
    const currentDevice = await fetchLocalRelayDevice().catch(() => null);
    const nextOverrides = {};
    for (const entry of nextConnections) {
      if (!entry || typeof entry.hostId !== 'string' || entry.hostId.length === 0) {
        continue;
      }
      const relayDeviceId =
        (typeof entry.relayDeviceId === 'string' && entry.relayDeviceId) ||
        (findRelayConnection(entry.hostId) || {}).relayDeviceId ||
        (currentDevice && currentDevice.deviceId) ||
        entry.hostId;
      nextOverrides[relayDeviceId] = {
        autoConnect: Boolean(entry.autoConnect),
        displayName:
          typeof entry.displayName === 'string' && entry.displayName.trim()
            ? entry.displayName.trim()
            : 'Device',
        identity:
          typeof entry.identity === 'string' && entry.identity.trim()
            ? entry.identity.trim()
            : 'relay',
        relayDeviceId,
        sshAlias:
          typeof entry.sshAlias === 'string' && entry.sshAlias.trim()
            ? entry.sshAlias.trim()
            : null,
        sshHost:
          typeof entry.sshHost === 'string' && entry.sshHost.trim()
            ? entry.sshHost.trim()
            : deviceHost,
        sshPort:
          typeof entry.sshPort === 'number' && Number.isFinite(entry.sshPort)
            ? entry.sshPort
            : null,
      };
    }

    Object.keys(remoteConnectionOverrides).forEach((key) => {
      delete remoteConnectionOverrides[key];
    });
    Object.assign(remoteConnectionOverrides, nextOverrides);
    saveRemoteConnectionOverrides();

    const payload = await refreshRelayDeviceList();
    return {
      ok: true,
      remoteConnections: payload.remoteConnections,
    };
  }

  async function setRelayAutoConnect(params) {
    const targetHostId =
      params && typeof params.hostId === 'string' && params.hostId ? params.hostId : null;
    if (!targetHostId) {
      return { ok: false };
    }
    const relayDeviceId = resolveRelayDeviceId(targetHostId);
    const override = getRemoteConnectionOverrideByDeviceId(relayDeviceId);
    remoteConnectionOverrides[relayDeviceId] = {
      ...override,
      relayDeviceId,
      autoConnect: Boolean(params.autoConnect),
    };
    saveRemoteConnectionOverrides();
    await refreshRelayDeviceList();
    return { ok: true };
  }

  function clearRemoteResponseWaiters() {
    for (const pending of pendingRemoteResponses.values()) {
      pending.reject(new Error('remote event stream closed'));
    }
    pendingRemoteResponses.clear();
    completedRemoteResponses.clear();
  }

  function closeRemoteEventStream() {
    if (remoteEventSource) {
      remoteEventSource.close();
      remoteEventSource = null;
    }
    remoteEventHostId = null;
    remoteEventSessionId = null;
    remoteSessionReadyPromise = null;
    clearRemoteResponseWaiters();
  }

  function forwardAppServerEventToView(targetHostId, event) {
    const viewHostId = hostId;
    if (!event || typeof event !== 'object') {
      return;
    }

    if (event.params && typeof event.params === 'object' && event.params.thread) {
      event = {
        ...event,
        params: {
          ...event.params,
          thread: sanitizeThreadState(event.params.thread),
        },
      };
    }

    if (
      event.params &&
      typeof event.params === 'object' &&
      event.method === 'item/commandExecution/requestApproval'
    ) {
      event = {
        ...event,
        params: {
          ...event.params,
          command:
            typeof event.params.command === 'string' ? event.params.command : '',
          commandActions: Array.isArray(event.params.commandActions)
            ? event.params.commandActions
                .map(sanitizeCommandAction)
                .filter((action) => action && typeof action.command === 'string')
            : [],
        },
      };
    }

    if (event.type === 'bridge.session_closed') {
      emitHostConnectionState(
        viewHostId,
        'disconnected',
        event.reason || 'bridge session closed',
        'relay'
      );
      return;
    }

    if (event.type === 'bridge.session_error') {
      emitHostConnectionState(
        viewHostId,
        'disconnected',
        event.message || 'bridge session error',
        'relay'
      );
      return;
    }

    if (typeof event.method !== 'string') {
      return;
    }

    learnWorkspaceRootsFromEvent(event.method, event.params || {});

    if (event.id != null) {
      postToView('mcp-request', {
        hostId: viewHostId,
        request: {
          id: String(event.id),
          method: event.method,
          params: event.params || {},
        },
      });
      return;
    }

    postToView('mcp-notification', {
      hostId: viewHostId,
      method: event.method,
      params: event.params || {},
    });
  }

  function waitForRemoteResponse(requestId, method) {
    if (completedRemoteResponses.has(requestId)) {
      const envelope = completedRemoteResponses.get(requestId);
      completedRemoteResponses.delete(requestId);
      return Promise.resolve(envelope);
    }

    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        pendingRemoteResponses.delete(requestId);
        completedRemoteResponses.delete(requestId);
        reject(new Error(`${method} timed out`));
      }, 60000);

      pendingRemoteResponses.set(requestId, {
        reject: (error) => {
          window.clearTimeout(timeout);
          reject(error);
        },
        resolve: (envelope) => {
          window.clearTimeout(timeout);
          resolve(envelope);
        },
      });
    });
  }

  function handleRemoteEnvelope(targetHostId, envelope) {
    if (!envelope || typeof envelope !== 'object') {
      return;
    }

    if (envelope.type === 'response' && envelope.requestId) {
      const pending = pendingRemoteResponses.get(envelope.requestId);
      if (pending) {
        pendingRemoteResponses.delete(envelope.requestId);
        pending.resolve(envelope);
      } else {
        completedRemoteResponses.set(envelope.requestId, envelope);
        window.setTimeout(() => {
          completedRemoteResponses.delete(envelope.requestId);
        }, 60000);
      }
      return;
    }

    if (envelope.type === 'event') {
      forwardAppServerEventToView(targetHostId, envelope.payload || {});
    }
  }

  async function remoteSessionRequest(targetHostId, pathSuffix, body) {
    const execute = async () => {
      const session = await ensureRemoteTransport(targetHostId);
      return controlRequest(`/api/mobile/sessions/${session.remoteSessionId}${pathSuffix}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body || {}),
      });
    };

    try {
      return await execute();
    } catch (error) {
      if (error && error.code === 'remote_session_not_found') {
        const relayDeviceId = resolveRelayDeviceId(targetHostId);
        delete relayDeviceState.sessionsByHostId[relayDeviceId];
        saveRelayDeviceState();
        closeRemoteEventStream();
        return execute();
      }
      if (error && error.code === 'invalid_mobile_token') {
        relayDeviceState.mobileToken = '';
        saveRelayDeviceState();
        closeRemoteEventStream();
        await ensureRelayIdentity();
        return execute();
      }
      throw error;
    }
  }

  function shouldUseThreadSnapshotFallback(request, payload) {
    if (!request || typeof request !== 'object' || typeof request.method !== 'string') {
      return false;
    }
    if (request.method !== 'thread/read' && request.method !== 'thread/resume') {
      return false;
    }
    return Boolean(payload && typeof payload === 'object' && payload.error === 'not_found');
  }

  async function loadThreadSnapshotFallback(request) {
    const response = await window.fetch(`${deviceApiBaseUrl}/thread-snapshot`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        includeRecentTurns: request && request.method === 'thread/read',
        path:
          request &&
          request.params &&
          typeof request.params === 'object' &&
          typeof request.params.path === 'string'
            ? request.params.path
            : null,
        threadId:
          request &&
          request.params &&
          typeof request.params === 'object' &&
          typeof request.params.threadId === 'string'
            ? request.params.threadId
            : null,
      }),
    });

    if (!response.ok) {
      return null;
    }

    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || !payload.thread) {
      return null;
    }

    return {
      id: request && request.id != null ? request.id : null,
      result: {
        thread: payload.thread,
      },
    };
  }

  async function sendAppServerRequest(targetHostId, request) {
    let payload;
    if (shouldUseRelayTransport(targetHostId)) {
      const accepted = await remoteSessionRequest(targetHostId, '/request', request);
      if (!accepted || typeof accepted.requestId !== 'string' || accepted.requestId.length === 0) {
        throw new Error('remote request was accepted without a request id');
      }
      const envelope = await waitForRemoteResponse(
        accepted.requestId,
        request && request.method ? request.method : 'request'
      );
      payload = envelope && envelope.payload ? envelope.payload : envelope;
    } else {
      const activeSessionId = await ensureSessionReady();
      const response = await bridgeRequest(`/v1/sessions/${encodeURIComponent(activeSessionId)}/request`, {
        body: JSON.stringify(request),
        method: 'POST',
      });
      payload = await response.json();
    }

    if (shouldUseThreadSnapshotFallback(request, payload)) {
      const fallbackPayload = await loadThreadSnapshotFallback(request);
      if (fallbackPayload) {
        return fallbackPayload;
      }
    }

    return payload;
  }

  async function primeWorkspaceRoots(targetHostId) {
    const request = {
      id: `workspace-roots-${Date.now()}`,
      method: 'thread/list',
      params: {
        archived: false,
        cursor: null,
        limit: 100,
        modelProviders: null,
        sortKey: 'updated_at',
      },
    };
    try {
      const payload = sanitizeThreadPayload(
        'thread/list',
        await sendAppServerRequest(targetHostId, request)
      );
      learnWorkspaceRootsFromPayload('thread/list', payload, {
        prependExistingRoots: false,
      });
    } catch (error) {
      log('warn', 'failed to prime workspace roots', error);
    }
  }

  async function ensureRemoteTransport(targetHostId) {
    const requestedHostId = resolveRelayUiHostId(targetHostId, null);
    if (remoteSessionReadyPromise && remoteEventHostId === requestedHostId) {
      return remoteSessionReadyPromise;
    }

    remoteSessionReadyPromise = (async () => {
      const connection = findRelayConnection(requestedHostId);
      const relayDeviceId =
        connection && typeof connection.relayDeviceId === 'string'
          ? connection.relayDeviceId
          : resolveRelayDeviceId(requestedHostId);
      if (!relayDeviceId) {
        throw new Error('remote device is not selected');
      }

      let session = getRelaySessionForHostId(requestedHostId);
      if (!session || !session.remoteSessionId) {
        await ensureDevicePaired(relayDeviceId);
        const payload = await controlRequest('/api/mobile/sessions', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            deviceId: relayDeviceId,
          }),
        });
        const remoteSessionId =
          payload && payload.session && payload.session.remoteSessionId
            ? payload.session.remoteSessionId
            : '';
        if (!remoteSessionId) {
          throw new Error('remote session id was not returned');
        }
        relayDeviceState.sessionsByHostId[relayDeviceId] = {
          remoteSessionId,
          selectedDeviceId: relayDeviceId,
          uiHostId: requestedHostId,
        };
        saveRelayDeviceState();
        session = relayDeviceState.sessionsByHostId[relayDeviceId];
      }

      if (
        remoteEventSource &&
        remoteEventHostId === requestedHostId &&
        remoteEventSessionId === session.remoteSessionId
      ) {
        return session;
      }

      closeRemoteEventStream();
      if (streamAbortController) {
        streamAbortController.abort();
        streamAbortController = null;
      }

      const url = new URL(
        `${controlBaseUrl}/api/mobile/sessions/${session.remoteSessionId}/events`,
        window.location.origin
      );
      url.searchParams.set('mobileToken', relayDeviceState.mobileToken);

      remoteEventHostId = requestedHostId;
      remoteEventSessionId = session.remoteSessionId;
      await new Promise((resolve, reject) => {
        let settled = false;
        const source = new EventSource(url.toString());
        remoteEventSource = source;

        source.onopen = () => {
          if (settled) {
            return;
          }
          settled = true;
          postToView('codex-app-server-initialized', { hostId });
          setRelayConnectionStatus(relayDeviceId, 'connected', null, {
            displayName:
              (connection && connection.displayName) ||
              (relayDeviceState.statesByHostId[relayDeviceId] || {}).displayName ||
              'Device',
            remoteSessionId: session.remoteSessionId,
            selectedDeviceId: relayDeviceId,
          });
          emitHostConnectionState(hostId, 'connected', null, 'relay');
          resolve();
        };
        source.onmessage = (event) => {
          try {
            const envelope = JSON.parse(event.data);
            handleRemoteEnvelope(requestedHostId, envelope);
          } catch (error) {
            log('warn', 'failed to parse remote session envelope', error);
          }
        };
        source.onerror = () => {
          remoteSessionReadyPromise = null;
          setRelayConnectionStatus(relayDeviceId, 'disconnected', 'remote event stream dropped', {
            displayName:
              (connection && connection.displayName) ||
              (relayDeviceState.statesByHostId[relayDeviceId] || {}).displayName ||
              'Device',
            remoteSessionId: session.remoteSessionId,
            selectedDeviceId: relayDeviceId,
          });
          emitHostConnectionState(
            hostId,
            'disconnected',
            'remote event stream dropped',
            'relay'
          );
          if (!settled) {
            settled = true;
            try {
              source.close();
            } catch {}
            remoteEventSource = null;
            reject(new Error('remote event stream failed to open'));
          }
        };
      });

      return session;
    })().catch((error) => {
      remoteSessionReadyPromise = null;
      throw error;
    });

    return remoteSessionReadyPromise;
  }

  async function bridgeRequest(pathname, options) {
    const selectedRemoteHostId = getSelectedRemoteHostId();
    if (
      selectedRemoteHostId &&
      shouldUseRelayTransport(selectedRemoteHostId) &&
      pathname.startsWith('/v1/sessions')
    ) {
      throw new Error('relay-backed bridge requests are not supported on the local bridge transport');
    }

    const headers = new Headers(options && options.headers ? options.headers : {});
    if (bridgeToken) {
      headers.set('Authorization', `Bearer ${bridgeToken}`);
    }
    if (!headers.has('Content-Type') && options && options.body != null) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${bridgeBaseUrl}${pathname}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let message = `${response.status} ${response.statusText}`;
      try {
        const body = await response.json();
        message = body.error || body.message || message;
      } catch {
        // Ignore body parse failures.
      }
      throw new Error(message);
    }

    return response;
  }

  function scheduleReconnect(reason) {
    if (isBridgeShutdown || reconnectTimer != null) {
      return;
    }
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      sessionReadyPromise = null;
      initBridgeSession().catch((error) => {
        log('error', 'failed to reconnect bridge session', error);
      });
    }, 1000);
    setConnectionState('disconnected', reason || null);
  }

  async function initBridgeSession() {
    if (sessionReadyPromise) {
      return sessionReadyPromise;
    }

    sessionReadyPromise = (async () => {
      const selectedRemoteHostId = getSelectedRemoteHostId();
      if (selectedRemoteHostId && shouldUseRelayTransport(selectedRemoteHostId)) {
        const remoteSession = await ensureRemoteTransport(selectedRemoteHostId);
        sessionId = toRelayBridgeSessionId(remoteSession.remoteSessionId);
        setConnectionState('connected', null);
        return {
          session: {
            id: sessionId,
            transport: 'relay',
          },
        };
      }

      if (!bridgeBaseUrl) {
        throw new Error('bridge base URL is not configured');
      }
      if (!bridgeToken) {
        throw new Error('CODEX_REMOTE_BEARER_TOKEN is required for the web host');
      }

      if (streamAbortController) {
        streamAbortController.abort();
        streamAbortController = null;
      }

      setConnectionState('connecting', null);
      const response = await bridgeRequest('/v1/sessions', {
        body: JSON.stringify({
          capabilities: {
            experimentalApi: true,
            optOutNotificationMethods: [],
          },
          clientInfo: {
            name: 'codex-web-host',
            title: 'Codex Web Host',
            version: '0.1.0',
          },
        }),
        method: 'POST',
      });
      const payload = await response.json();
      sessionId = payload && payload.session ? payload.session.id : null;
      if (!sessionId) {
        throw new Error('bridge did not return a session id');
      }

      postToView('codex-app-server-initialized', { hostId });
      setConnectionState('connected', null);
      startEventStream(sessionId);
      return payload;
    })().catch((error) => {
      sessionReadyPromise = null;
      sessionId = null;
      setConnectionState('disconnected', error instanceof Error ? error.message : String(error));
      throw error;
    });

    return sessionReadyPromise;
  }

  function startEventStream(nextSessionId) {
    if (typeof nextSessionId === 'string' && nextSessionId.startsWith(relayBridgeSessionPrefix)) {
      return;
    }

    if (streamAbortController) {
      streamAbortController.abort();
    }

    const controller = new AbortController();
    streamAbortController = controller;

    bridgeRequest(`/v1/sessions/${encodeURIComponent(nextSessionId)}/events`, {
      method: 'GET',
      signal: controller.signal,
    })
      .then(async (response) => {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const chunk = await reader.read();
          if (chunk.done) {
            break;
          }
          buffer += decoder.decode(chunk.value, { stream: true });
          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const frame = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            handleSseFrame(frame);
            boundary = buffer.indexOf('\n\n');
          }
        }

        if (!controller.signal.aborted) {
          scheduleReconnect('bridge event stream closed');
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          scheduleReconnect(error instanceof Error ? error.message : String(error));
        }
      });
  }

  function handleSseFrame(frame) {
    const lines = frame.split(/\r?\n/);
    let eventName = 'message';
    const dataLines = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (eventName === 'ping' || dataLines.length === 0) {
      return;
    }

    try {
      const payload = JSON.parse(dataLines.join('\n'));
      handleBridgeEnvelope(payload);
    } catch (error) {
      log('warn', 'failed to parse bridge SSE payload', error);
    }
  }

  function handleBridgeEnvelope(envelope) {
    const event = envelope && envelope.event ? envelope.event : null;
    if (!event || typeof event !== 'object') {
      return;
    }

    if (event.type === 'bridge.session_closed') {
      scheduleReconnect(event.reason || 'bridge session closed');
      return;
    }

    if (event.type === 'bridge.session_error') {
      setConnectionState('disconnected', event.message || 'bridge session error');
      return;
    }

    if (typeof event.method !== 'string') {
      return;
    }

    if (event.id != null) {
      postToView('mcp-request', {
        hostId,
        request: {
          id: String(event.id),
          method: event.method,
          params: event.params || {},
        },
      });
      return;
    }

    postToView('mcp-notification', {
      hostId,
      method: event.method,
      params: event.params || {},
    });
  }

  async function ensureSessionReady() {
    await initBridgeSession();
    if (!sessionId) {
      throw new Error('bridge session is not available');
    }
    return sessionId;
  }

  async function handleMcpRequest(detail) {
    const viewHostId = getViewHostId(detail);
    const targetHostId = resolveViewHostId(detail);
    const normalizedRequest = normalizeOutgoingRequest(detail.request);
    const viewRequestId =
      normalizedRequest && normalizedRequest.id != null ? String(normalizedRequest.id) : null;
    let payload = await sendAppServerRequest(targetHostId, normalizedRequest);
    payload = sanitizeThreadPayload(normalizedRequest && normalizedRequest.method, payload);

    learnWorkspaceRootsFromPayload(normalizedRequest && normalizedRequest.method, payload, {
      prependExistingRoots: normalizedRequest && normalizedRequest.method !== 'thread/list',
    });

    if (payload && typeof payload === 'object' && viewRequestId) {
      payload = {
        ...payload,
        id: viewRequestId,
      };
    }

    postToView('mcp-response', {
      hostId: viewHostId,
      message: payload,
    });
  }

  async function handleMcpResponse(detail) {
    const targetHostId = resolveViewHostId(detail);
    if (shouldUseRelayTransport(targetHostId)) {
      await remoteSessionRequest(targetHostId, '/response', detail.response);
      return;
    }

    const activeSessionId = await ensureSessionReady();
    await bridgeRequest(`/v1/sessions/${encodeURIComponent(activeSessionId)}/respond`, {
      body: JSON.stringify(detail.response),
      method: 'POST',
    });
  }

  function parseRequestBody(body) {
    if (typeof body !== 'string') {
      return body;
    }
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }

  function inferJsonBody(text) {
    if (text == null || text.length === 0) {
      return null;
    }
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  function withRequestAbort(requestId) {
    const controller = new AbortController();
    pendingFetches.set(String(requestId), controller);
    return controller;
  }

  function completeRequestAbort(requestId) {
    pendingFetches.delete(String(requestId));
  }

  async function dispatchInternalFetch(endpoint, params) {
    switch (endpoint) {
      case 'active-workspace-roots':
        return { roots: getWorkspaceRoots() };
      case 'workspace-root-options':
        return { labels: cloneValue(workspaceLabels), roots: getWorkspaceRootOptions() };
      case 'codex-home':
        return { codexHome: homeDir ? `${homeDir}/.codex` : null };
      case 'paths-exist':
        return { existingPaths: Array.isArray(params && params.paths) ? params.paths : [] };
      case 'git-origins':
        return { homeDir, origins: [] };
      case 'local-custom-agents':
        return { agents: [] };
      case 'local-plugins':
        return { plugins: [] };
      case 'local-environments':
        return { environments: [] };
      case 'recommended-skills':
        return { repoRoot: null, skills: [] };
      case 'refresh-remote-ssh-connections':
        return refreshRelayDeviceList();
      case 'save-codex-managed-remote-ssh-connections':
        return saveRelayConnections(params);
      case 'set-remote-ssh-connection-auto-connect':
        return setRelayAutoConnect(params);
      case 'connect-remote-ssh-connection':
        return connectRelayDevice(params && params.hostId);
      case 'disconnect-remote-ssh-connection':
        return disconnectRelayDevice(params && params.hostId);
      case 'list-pinned-threads':
      case 'list-pending-automation-run-threads':
        return { threadIds: [] };
      case 'inbox-items':
        return { items: [], nextCursor: null };
      case 'open-in-targets':
        return {
          availableTargets: [],
          preferredTarget: null,
          targets: [],
        };
      case 'os-info':
        return {
          arch,
          homeDir,
          isVsCodeRunningInsideWsl: false,
          platform,
        };
      case 'locale-info':
        return {
          ideLocale: typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US',
          systemLocale: typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US',
        };
      case 'account-info':
        if (!browserAuth.enabled || browserAuth.authMethod !== 'chatgpt') {
          return null;
        }
        return {
          accountId: browserAuth.accountId,
          email: browserAuth.email,
          name: 'Device',
          plan: browserAuth.plan,
          profilePictureUrl: null,
          profile_picture_url: null,
          structure: 'personal',
          userId: browserAuth.userId,
        };
      case 'user-saved-config':
        return null;
      case 'get-configuration':
        return {
          value: Object.prototype.hasOwnProperty.call(configurationState, params && params.key)
            ? configurationState[params.key]
            : null,
        };
      case 'gh-cli-status':
        return {
          isAuthenticated: false,
          isInstalled: false,
        };
      case 'gh-pr-status':
        return { status: 'not_available' };
      case 'hotkey-window-hotkey-state':
        return { binding: null, canReset: false, isRegistered: false };
      case 'ide-context':
        return {
          hasSelection: false,
          openFiles: [],
          selectedText: null,
          terminalSelection: null,
        };
      case 'windows-sandbox/mode':
        return { mode: 'workspace-write' };
      case 'is-copilot-api-available':
        return { available: false };
      case 'mcp-codex-config':
        return { config: {} };
      case 'developer-instructions':
        return { instructions: (params && params.baseInstructions) || null };
      case 'get-build-info':
        return { buildFlavor, buildNumber, version: appVersion };
      case 'extension-info':
        return { buildFlavor, buildNumber, version: appVersion };
      case 'get-config-notices':
        return [];
      case 'get-global-state':
        return { value: Object.prototype.hasOwnProperty.call(globalState, params && params.key) ? globalState[params.key] : null };
      case 'set-global-state':
        if (params && typeof params.key === 'string') {
          if (
            params.key === 'selected-remote-host-id' &&
            !shouldHonorRendererRemoteSelection(params.value)
          ) {
            return { ok: true };
          }
          globalState[params.key] = params.value;
          saveGlobalState();
          if (params.key === 'selected-remote-host-id') {
            updateSelectedRemoteHostId(params.value || null);
          }
        }
        return { ok: true };
      case 'thread-terminal-snapshot':
        return { session: null };
      case 'list-directory':
        return { entries: [] };
      case 'read-file':
        return { content: null };
      case 'open-external':
        if (params && typeof params.url === 'string') {
          window.open(params.url, '_blank', 'noopener,noreferrer');
        }
        return { ok: true };
      case 'pick-folder':
        return { ok: true };
      case 'workspace-root-option-picked':
      case 'workspace-root-option-added': {
        const nextRoot = extractWorkspaceRootCandidate(params);
        if (nextRoot) {
          mergeWorkspaceRoots([nextRoot], {
            prependExistingRoots: true,
          });
        }
        return { labels: cloneValue(workspaceLabels), ok: true, roots: getWorkspaceRootOptions() };
      }
      case 'electron-onboarding-skip-workspace':
      case 'electron-onboarding-pick-workspace-or-create-default':
        return { ok: true };
      default:
        return {};
    }
  }

  async function handleFetch(detail) {
    const requestId = String(detail.requestId);
    const abortController = withRequestAbort(requestId);
    const url = String(detail.url || '');
    const method = String(detail.method || 'GET').toUpperCase();

    try {
      let body;
      let headers = detail.headers || {};
      let status = 200;

      if (url.startsWith('vscode://codex/')) {
        const endpoint = url.slice('vscode://codex/'.length);
        body = await dispatchInternalFetch(endpoint, parseRequestBody(detail.body));
      } else {
        const response = await fetch(url, {
          body: detail.body,
          headers,
          method,
          signal: abortController.signal,
        });
        status = response.status;
        headers = Object.fromEntries(response.headers.entries());
        body = inferJsonBody(await response.text());
      }

      postToView('fetch-response', {
        bodyJsonString: JSON.stringify(body),
        headers,
        requestId,
        responseType: 'success',
        status,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      postToView('fetch-response', {
        error: message,
        requestId,
        responseType: 'error',
        status: 500,
      });
    } finally {
      completeRequestAbort(requestId);
    }
  }

  async function handleFetchStream(detail) {
    const requestId = String(detail.requestId);
    const controller = new AbortController();
    pendingStreams.set(requestId, controller);
    const url = String(detail.url || '');

    try {
      if (url.startsWith('vscode://codex/')) {
        postToView('fetch-stream-complete', { requestId });
        return;
      }

      const response = await fetch(url, {
        body: detail.body,
        headers: detail.headers || {},
        method: String(detail.method || 'GET').toUpperCase(),
        signal: controller.signal,
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) {
          break;
        }
        postToView('fetch-stream-event', {
          chunk: decoder.decode(chunk.value, { stream: true }),
          requestId,
          status: response.status,
        });
      }

      postToView('fetch-stream-complete', { requestId, status: response.status });
    } catch (error) {
      if (!controller.signal.aborted) {
        postToView('fetch-stream-error', {
          error: error instanceof Error ? error.message : String(error),
          requestId,
        });
      }
    } finally {
      pendingStreams.delete(requestId);
    }
  }

  function cancelFetch(detail) {
    const controller = pendingFetches.get(String(detail.requestId));
    if (controller) {
      controller.abort();
      pendingFetches.delete(String(detail.requestId));
    }
  }

  function cancelFetchStream(detail) {
    const controller = pendingStreams.get(String(detail.requestId));
    if (controller) {
      controller.abort();
      pendingStreams.delete(String(detail.requestId));
    }
  }

  function normalizeSettingsSection(section) {
    const trimmed = typeof section === 'string' ? section.trim() : '';
    if (!trimmed || trimmed === 'overview') {
      return 'connections';
    }
    return trimmed;
  }

  function navigateToSettings(section) {
    const normalizedSection = normalizeSettingsSection(section);
    const path = normalizedSection ? `/settings/${normalizedSection}` : '/settings';
    const nextState = { workspaceRoot: defaultWorkspaceRoot };
    if (window.location.pathname === path) {
      window.history.replaceState(nextState, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    window.history.pushState(nextState, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }

  function getInitialSettingsSection() {
    const match = /^\/settings\/?([^/]*)/.exec(window.location.pathname);
    if (!match) {
      return null;
    }
    return normalizeSettingsSection(match[1] || null);
  }

  async function bootstrapViewState() {
    if (bootstrapPromise) {
      return bootstrapPromise;
    }

    bootstrapPromise = (async () => {
      emitFocusState();
      let relayListPayload = null;
      try {
        relayListPayload = await refreshRelayDeviceList();
      } catch (error) {
        log('warn', 'failed to refresh relay device list', error);
      }

      let selectedRemoteHostId = getSelectedRemoteHostId();
      if (selectedRemoteHostId) {
        await ensureRemoteTransport(selectedRemoteHostId);
        await primeWorkspaceRoots(selectedRemoteHostId);
      } else {
        await initBridgeSession();
        await primeWorkspaceRoots(hostId);
      }

      bootstrapReady = true;
      syncSharedObjects();
      syncPersistedAtoms();

      window.setTimeout(() => {
        const section = getInitialSettingsSection();
        if (window.location.pathname.startsWith('/settings')) {
          navigateToSettings(section);
        }
      }, 0);
    })().catch((error) => {
      bootstrapReady = true;
      bootstrapPromise = null;
      throw error;
    });

    return bootstrapPromise;
  }

  function setSharedObjectValue(key, value) {
    sharedObjects.set(key, cloneValue(value));
    notifySharedObject(key);
  }

  function handleSharedObjectSubscribe(detail) {
    const key = String(detail.key || '');
    if (!key) {
      return;
    }
    let count = sharedObjectSubscribers.get(key) || 0;
    count += 1;
    sharedObjectSubscribers.set(key, count);
    if (!bootstrapReady && key === 'remote_connections') {
      return;
    }
    if (sharedObjects.has(key)) {
      notifySharedObject(key);
    }
  }

  function handleSharedObjectUnsubscribe(detail) {
    const key = String(detail.key || '');
    if (!key || !sharedObjectSubscribers.has(key)) {
      return;
    }
    const count = sharedObjectSubscribers.get(key) - 1;
    if (count <= 0) {
      sharedObjectSubscribers.delete(key);
    } else {
      sharedObjectSubscribers.set(key, count);
    }
  }

  function handleSharedObjectSet(detail) {
    if (typeof detail.key !== 'string') {
      return;
    }
    if (detail.key === 'host_config' && detail.value && typeof detail.value === 'object') {
      const selectedRemoteHostId = getSelectedRemoteHostId();
      if (selectedRemoteHostId && shouldUseRelayTransport(selectedRemoteHostId)) {
        setSharedObjectValue(detail.key, {
          ...sharedObjects.get(detail.key),
          ...detail.value,
          display_name: getManagedHostDisplayName(selectedRemoteHostId) || detail.value.display_name || 'Device',
          id: selectedRemoteHostId,
          kind: 'ssh',
        });
        return;
      }
      setSharedObjectValue(detail.key, { ...sharedObjects.get(detail.key), ...detail.value, id: hostId });
      return;
    }
    setSharedObjectValue(detail.key, detail.value);
  }

  function handlePersistedAtomUpdate(detail) {
    const key = String(detail.key || '');
    if (!key) {
      return;
    }
    const preserveInitialRemoteSelection =
      key === 'selectedRemoteHostId' &&
      !bootstrapReady &&
      initialSelectedRemoteHostId &&
      (detail.deleted || detail.value == null || detail.value === '');
    if (detail.deleted) {
      if (preserveInitialRemoteSelection) {
        persistedAtoms[key] = initialSelectedRemoteHostId;
        saveJsonStorage('persisted-atoms', persistedAtoms);
        emitPersistedAtomUpdate(key, initialSelectedRemoteHostId, false);
        return;
      }
      delete persistedAtoms[key];
      saveJsonStorage('persisted-atoms', persistedAtoms);
      if (key === 'selectedRemoteHostId') {
        globalState['selected-remote-host-id'] = null;
        saveGlobalState();
        closeRemoteEventStream();
        initBridgeSession().catch((error) => {
          log('error', 'failed to reinitialize bridge session after clearing remote host', error);
        });
      }
      emitPersistedAtomUpdate(key, undefined, true);
      return;
    }
    if (preserveInitialRemoteSelection) {
      persistedAtoms[key] = initialSelectedRemoteHostId;
      saveJsonStorage('persisted-atoms', persistedAtoms);
      globalState['selected-remote-host-id'] = initialSelectedRemoteHostId;
      saveGlobalState();
      ensureRemoteTransport(initialSelectedRemoteHostId).catch((error) => {
        log('error', 'failed to preserve initial remote transport', error);
      });
      emitPersistedAtomUpdate(key, initialSelectedRemoteHostId, false);
      return;
    }
    if (key === 'environment' && !isValidEnvironmentAtom(detail.value)) {
      persistedAtoms[key] = createEmptyEnvironmentAtom();
      saveJsonStorage('persisted-atoms', persistedAtoms);
      emitPersistedAtomUpdate(key, persistedAtoms[key], false);
      return;
    }
    if (key === 'selectedRemoteHostId' && !shouldHonorRendererRemoteSelection(detail.value)) {
      persistedAtoms[key] = initialSelectedRemoteHostId;
      saveJsonStorage('persisted-atoms', persistedAtoms);
      globalState['selected-remote-host-id'] = initialSelectedRemoteHostId;
      saveGlobalState();
      emitPersistedAtomUpdate(key, initialSelectedRemoteHostId, false);
      return;
    }
    persistedAtoms[key] = cloneValue(detail.value);
    saveJsonStorage('persisted-atoms', persistedAtoms);
    if (key === 'selectedRemoteHostId') {
      globalState['selected-remote-host-id'] = persistedAtoms[key] || null;
      saveGlobalState();
      if (persistedAtoms[key]) {
        ensureRemoteTransport(String(persistedAtoms[key])).catch((error) => {
          log('error', 'failed to initialize remote transport', error);
        });
      } else {
        closeRemoteEventStream();
        initBridgeSession().catch((error) => {
          log('error', 'failed to initialize local bridge transport', error);
        });
      }
    }
    emitPersistedAtomUpdate(key, detail.value, false);
  }

  function handleViewMessage(detail) {
    if (!detail || typeof detail.type !== 'string') {
      return;
    }

    switch (detail.type) {
      case 'ready':
        bootstrapViewState().catch((error) => {
          log('error', 'failed to bootstrap web host state', error);
        });
        return;
      case 'view-focused':
        emitFocusState();
        return;
      case 'mcp-request':
        handleMcpRequest(detail).catch((error) => {
          const requestId = detail.request && detail.request.id != null ? String(detail.request.id) : null;
          if (requestId) {
            postToView('mcp-response', {
              hostId: getViewHostId(detail),
              message: {
                error: { message: error instanceof Error ? error.message : String(error) },
                id: requestId,
              },
            });
          }
        });
        return;
      case 'mcp-response':
        handleMcpResponse(detail).catch((error) => {
          log('error', 'failed to forward mcp response', error);
        });
        return;
      case 'fetch':
        handleFetch(detail);
        return;
      case 'fetch-stream':
        handleFetchStream(detail);
        return;
      case 'cancel-fetch':
        cancelFetch(detail);
        return;
      case 'cancel-fetch-stream':
        cancelFetchStream(detail);
        return;
      case 'shared-object-subscribe':
        handleSharedObjectSubscribe(detail);
        return;
      case 'shared-object-unsubscribe':
        handleSharedObjectUnsubscribe(detail);
        return;
      case 'shared-object-set':
        handleSharedObjectSet(detail);
        return;
      case 'persisted-atom-sync-request':
        if (!bootstrapReady) {
          bootstrapViewState()
            .then(() => {
              syncPersistedAtoms();
            })
            .catch((error) => {
              log('error', 'failed to bootstrap persisted atom sync', error);
            });
          return;
        }
        syncPersistedAtoms();
        return;
      case 'persisted-atom-update':
        handlePersistedAtomUpdate(detail);
        return;
      case 'electron-window-focus-request':
        emitFocusState();
        return;
      case 'show-settings':
        navigateToSettings(detail.section || null);
        return;
      case 'log-message':
        log(detail.level || 'log', detail.message || 'view log', detail.tags || null);
        return;
      case 'desktop-notification-show':
      case 'desktop-notification-dismiss':
      case 'desktop-notification-action':
      case 'electron-set-badge-count':
      case 'electron-set-window-mode':
      case 'power-save-blocker-set':
      case 'thread-follower-start-turn-response':
      case 'thread-follower-steer-turn-response':
      case 'thread-follower-interrupt-turn-response':
      case 'thread-follower-set-model-and-reasoning-response':
      case 'electron-app-state-snapshot-response':
      case 'electron-app-state-snapshot-trigger':
      case 'pending-worktree-create':
      case 'pending-worktree-update-metadata':
      case 'pending-worktree-retry':
      case 'pending-worktree-cancel':
      case 'electron-rename-workspace-root-option':
      case 'open-vscode-command':
      case 'install-app-update':
        return;
      default:
        log('debug', `unhandled host message: ${detail.type}`);
    }
  }

  window.addEventListener('codex-message-from-view', function (event) {
    handleViewMessage(event.detail);
  });
  window.addEventListener('focus', emitFocusState);
  window.addEventListener('blur', emitFocusState);
  document.addEventListener('visibilitychange', emitFocusState);

  window.electronBridge = {
    getBuildFlavor: function () {
      return buildFlavor;
    },
    getPathForFile: async function (value) {
      return value;
    },
    getSentryInitOptions: function () {
      return null;
    },
    getSystemThemeVariant: function () {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    sendMessageFromView: async function (message) {
      handleViewMessage(message);
    },
    sendWorkerMessageFromView: async function () {
      return null;
    },
    showApplicationMenu: function () {
      return null;
    },
    showContextMenu: function () {
      return null;
    },
    subscribeToSystemThemeVariant: function (callback) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = function () {
        callback();
      };
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', listener);
        return function () {
          mediaQuery.removeEventListener('change', listener);
        };
      }
      mediaQuery.addListener(listener);
      return function () {
        mediaQuery.removeListener(listener);
      };
    },
    subscribeToWorkerMessages: function () {
      return function () {};
    },
    triggerSentryTestError: function () {
      throw new Error('codex web host sentry test');
    },
  };
  window.__CODEX_WEB_HOST_AUTH__ = {
    accountId: browserAuth.enabled ? browserAuth.accountId : null,
    authMethod: browserAuth.authMethod,
    email: browserAuth.enabled ? browserAuth.email : null,
    enabled: browserAuth.enabled,
    openAIAuth: browserAuth.openAIAuth,
    plan: browserAuth.enabled ? browserAuth.plan : null,
    requiresAuth: browserAuth.requiresAuth,
    userId: browserAuth.enabled ? browserAuth.userId : null,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installUiTextRewriter, { once: true });
  } else {
    installUiTextRewriter();
  }
})();
