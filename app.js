const previewMode = new URLSearchParams(window.location.search).has('preview');
const storageKey = 'codex.remote.webclient.v1';
const maxEventLogLines = 80;
const maxEventLogFieldLength = 160;
const initialTranscriptTurnLimit = 6;
const selectedThreadPollActiveRecentMs = 1200;
const selectedThreadPollActiveQuietMs = 1800;
const selectedThreadPollWaitingMs = 2500;
const selectedThreadPollIdleMs = 4000;
const selectedThreadPollStaleMs = 900;
const selectedThreadPollRecentEventWindowMs = 2000;
const selectedThreadResumeReconcileMs = 4500;
const selectedThreadFullRefreshDebounceMs = 10000;
const selectedThreadRefreshBurstMs = 120;
const selectedThreadHistoryWarmDelayMs = 900;
const selectedThreadHistoryWarmRunningDelayMs = 3200;
const selectedThreadHistoryWarmCooldownMs = 45000;
const selectedThreadRefreshDeferMs = 600;
const transcriptHistoryInteractionQuietMs = 1200;
const transcriptVirtualizationThreshold = 140;
const transcriptVirtualizationOverscanPx = 1200;
const transcriptEstimatedEntryHeight = 84;
const transcriptMinWindowEntries = 40;
const threadPreviewPrefetchCount = 4;
const threadPreviewPrefetchDelayMs = 180;
const maxComposerAttachmentBytes = 8 * 1024 * 1024;
const maxComposerAttachmentPreviewChars = 640;
const maxComposerAttachmentExcerptChars = 16000;
const relevantFilterActiveProjectLimit = 12;
const relevantFilterRecentLimit = 28;
const relevantFilterMinVisible = 10;
const threadStartParams = {
  cwd: '/workspace/codex-worktrees/codex-desktop-linux',
  approvalPolicy: 'never',
  sandbox: 'danger-full-access',
  experimentalRawEvents: false,
  persistExtendedHistory: true,
};

const defaultControlUrl = deriveDefaultControlUrl();

const previewThreads = [
  {
    id: 'preview-thread-1',
    cwd: '/workspace/agentic_uav',
    name: 'Simulator notes',
    updatedAt: unixSecondsFromNow(-7200),
    status: { type: 'idle' },
    turns: [
      {
        items: [
          {
            id: 'preview-user-1',
            type: 'userMessage',
            content: [{ type: 'text', text: 'Check the simulator plan for the UAV flow.' }],
          },
          {
            id: 'preview-assistant-1',
            type: 'agentMessage',
            text: 'Exploring 1 file, 1 search',
          },
          {
            id: 'preview-assistant-1a',
            type: 'agentMessage',
            text: 'Read relay checklist and simulator notes',
          },
          {
            id: 'preview-assistant-1b',
            type: 'agentMessage',
            text: [
              'The simulator worktree looks good.',
              '',
              '## Suggested split',
              '',
              '- Keep the launch checklist in the main project thread',
              '- Move relay debugging into a separate note',
              '',
              '> That keeps the flight-path work readable.',
              '',
              '```bash',
              'pnpm dev:sim',
              'pnpm test:relay',
              '```',
            ].join('\n'),
          },
        ],
      },
    ],
  },
  {
    id: 'preview-thread-2',
    cwd: '/workspace/rustdesk-server',
    name: 'Locate server implementation',
    updatedAt: unixSecondsFromNow(-10800),
    status: { type: 'idle' },
    turns: [
      {
        items: [
          {
            id: 'preview-user-2',
            type: 'userMessage',
            content: [{ type: 'text', text: 'Map out how the locate server wiring works.' }],
          },
          {
            id: 'preview-assistant-2',
            type: 'agentMessage',
            text: 'Start at the relay registration path, then trace the device state and NAT traversal helpers.',
          },
        ],
      },
    ],
  },
  {
    id: 'preview-thread-3',
    cwd: '/workspace/codex-desktop-linux',
    name: 'Merge PR and tidy workspace',
    pinned: true,
    updatedAt: unixSecondsFromNow(-60),
    status: { type: 'waiting' },
    turns: [
      {
        id: 'preview-turn-3',
        items: [
          {
            id: 'preview-user-3',
            type: 'userMessage',
            content: [{ type: 'text', text: 'I switched to the new worktree. Make the remote web client match the Codex app.' }],
          },
          {
            id: 'preview-assistant-3',
            type: 'agentMessage',
            text: 'Exploring 3 files, 2 searches',
          },
          {
            id: 'preview-assistant-3a',
            type: 'agentMessage',
            text: 'Searched for sidebar layout and transcript render helpers',
          },
          {
            id: 'preview-assistant-3b',
            type: 'agentMessage',
            text: 'Read styles.css and app.js',
          },
          {
            id: 'preview-plan-3',
            type: 'plan',
            items: [
              {
                text: 'Inspect the Codex app transcript renderer and activity summaries',
                status: 'completed',
              },
              {
                text: 'Refit the remote transcript to show thought/tool progress like the app',
                status: 'in_progress',
              },
              {
                text: 'Validate the mobile layout at 390x844 and deploy the refreshed UI',
                status: 'pending',
              },
            ],
          },
          {
            id: 'preview-tool-3',
            type: 'mcpToolCall',
            server: 'playwright',
            tool: 'browser_snapshot',
            toolName: 'browser_snapshot',
            status: 'completed',
            live: false,
          },
          {
            id: 'preview-command-3',
            type: 'commandExecution',
            commandActions: [{ command: 'node --check remote/web-client/app.js' }],
            rawOutput:
              'Chunk ID: 77ad1d\nWall time: 0.0000 seconds\nProcess exited with code 0\nOutput:\n',
            status: 'completed',
            live: false,
          },
          {
            id: 'preview-file-3',
            type: 'fileChange',
            path: 'remote/web-client/styles.css',
            changes: [
              {
                newPath: 'remote/web-client/styles.css',
                oldPath: 'remote/web-client/styles.css',
                linesAdded: 27,
                linesDeleted: 3,
              },
            ],
            patchText: [
              '*** Begin Patch',
              '*** Update File: remote/web-client/styles.css',
              '@@',
              '-.thread-row {',
              '-  gap: 8px;',
              '-}',
              '+.thread-row {',
              '+  gap: 10px;',
              '+  border-radius: 16px;',
              '+}',
              '*** End Patch',
            ].join('\n'),
          },
          {
            id: 'preview-file-3b',
            type: 'fileChange',
            path: 'remote/web-client/app.js',
            changes: [
              {
                newPath: 'remote/web-client/app.js',
                oldPath: 'remote/web-client/app.js',
                linesAdded: 61,
                linesDeleted: 14,
              },
            ],
            patchText: [
              '*** Begin Patch',
              '*** Update File: remote/web-client/app.js',
              '@@',
              '-function openDiffSummary() {',
              '-  return;',
              '-}',
              '+function openDiffPanel() {',
              '+  renderThreadDiffPanel();',
              '+}',
              '*** End Patch',
            ].join('\n'),
          },
          {
            id: 'preview-assistant-3c',
            type: 'agentMessage',
            text: [
              'I am reshaping the web client so the left rail focuses on projects and thread names.',
              '',
              '### What changed',
              '',
              '1. Group the sidebar by project',
              '2. Keep only thread names under each project',
              '3. Flatten the transcript so it reads like the Codex app',
              '',
              'Use `?preview=1` to inspect the UI quickly.',
            ].join('\n'),
          },
        ],
      },
    ],
  },
  {
    id: 'preview-thread-4',
    cwd: '/workspace/codex-desktop-linux',
    name: 'Validate mobile web client with Playwright',
    updatedAt: unixSecondsFromNow(-15),
    status: { type: 'active', activeFlags: ['streaming'] },
    turns: [
      {
        id: 'preview-turn-4',
        status: { type: 'active' },
        items: [
          {
            id: 'preview-user-4',
            type: 'userMessage',
            content: [{ type: 'text', text: 'Open the mobile preview at 390x844 and check the task rows.' }],
          },
          {
            id: 'preview-think-4',
            type: 'reasoning',
            summary: ['Thinking about the current transcript density and mobile hierarchy.'],
            status: 'active',
            live: true,
          },
          {
            id: 'preview-plan-4',
            type: 'plan',
            items: [
              { text: 'Open the 390x844 preview in Playwright', status: 'completed' },
              { text: 'Check the live activity rows and task box', status: 'in_progress' },
              { text: 'Tighten spacing and rerender the running state', status: 'pending' },
            ],
          },
          {
            id: 'preview-search-4',
            type: 'activity',
            title: 'Exploring 1 file, 1 search',
            status: 'active',
            live: true,
          },
          {
            id: 'preview-read-4',
            type: 'activity',
            title: 'Read remote/web-client/app.js',
            status: 'active',
            live: true,
          },
          {
            id: 'preview-command-4',
            type: 'commandExecution',
            commandActions: [{ command: 'curl -sf http://127.0.0.1:9312/?preview=1' }],
            rawOutput:
              'Chunk ID: 1320ad\\nWall time: 0.0000 seconds\\nProcess running with session ID 9912\\nOutput:\\n<!doctype html>\\n<html lang=\"en\">\\n...',
            status: 'active',
            live: true,
          },
          {
            id: 'preview-tool-4',
            type: 'mcpToolCall',
            server: 'playwright',
            tool: 'browser_snapshot',
            toolName: 'browser_snapshot',
            status: 'active',
            live: true,
          },
          {
            id: 'preview-assistant-4',
            type: 'agentMessage',
            text: 'I am checking the running rows so the latest task and tool state stay visible while the turn is active.',
          },
        ],
      },
    ],
  },
];

const previewDevices = [
  {
    deviceId: 'desktop-preview',
    deviceName: 'Preview Desktop',
    online: true,
    lastSeenAt: new Date().toISOString(),
  },
];

const previewArchivedThreads = [
  {
    id: 'preview-archived-1',
    cwd: '/workspace/codex-desktop-linux',
    name: 'Old rollout cleanup',
    updatedAt: unixSecondsFromNow(-86400 * 4),
    status: { type: 'idle' },
    archived: true,
  },
];

const previewModelCatalog = [
  {
    id: 'gpt-5.4',
    model: 'gpt-5.4',
    displayName: 'gpt-5.4',
    hidden: false,
    isDefault: false,
    defaultReasoningEffort: 'medium',
    supportedReasoningEfforts: [
      { reasoningEffort: 'low', description: 'Fast responses with lighter reasoning' },
      { reasoningEffort: 'medium', description: 'Balances speed and reasoning depth for everyday tasks' },
      { reasoningEffort: 'high', description: 'Greater reasoning depth for complex problems' },
      { reasoningEffort: 'xhigh', description: 'Extra high reasoning depth for complex problems' },
    ],
  },
  {
    id: 'gpt-5.3-codex',
    model: 'gpt-5.3-codex',
    displayName: 'gpt-5.3-codex',
    hidden: false,
    isDefault: true,
    defaultReasoningEffort: 'medium',
    supportedReasoningEfforts: [
      { reasoningEffort: 'low', description: 'Fast responses with lighter reasoning' },
      { reasoningEffort: 'medium', description: 'Balances speed and reasoning depth for everyday tasks' },
      { reasoningEffort: 'high', description: 'Greater reasoning depth for complex problems' },
      { reasoningEffort: 'xhigh', description: 'Extra high reasoning depth for complex problems' },
    ],
  },
  {
    id: 'gpt-5.1-codex-mini',
    model: 'gpt-5.1-codex-mini',
    displayName: 'gpt-5.1-codex-mini',
    hidden: false,
    isDefault: false,
    defaultReasoningEffort: 'medium',
    supportedReasoningEfforts: [
      { reasoningEffort: 'medium', description: 'Dynamically adjusts reasoning based on the task' },
      { reasoningEffort: 'high', description: 'Maximizes reasoning depth for complex or ambiguous problems' },
    ],
  },
];


const renderRegionKeys = ['threads', 'transcript', 'composer', 'toolbar', 'settings', 'git', 'devices'];
const defaultRenderDirtyFlags = Object.freeze(
  renderRegionKeys.reduce((acc, key) => {
    acc[key] = true;
    return acc;
  }, {})
);
const liveTranscriptRenderDirtyFlags = Object.freeze({
  transcript: true,
  composer: true,
  toolbar: true,
});
const threadAndTranscriptRenderDirtyFlags = Object.freeze({
  threads: true,
  transcript: true,
  composer: true,
  toolbar: true,
});
const threadStructureRenderDirtyFlags = Object.freeze({
  threads: true,
  toolbar: true,
});
const transcriptMetricsRenderDirtyFlags = Object.freeze({
  transcript: true,
  toolbar: true,
  composer: true,
});
const transcriptOnlyRenderDirtyFlags = Object.freeze({
  transcript: true,
});
const toolbarComposerRenderDirtyFlags = Object.freeze({
  toolbar: true,
  composer: true,
});

function createLruCache(limit = 120) {
  return { limit, map: new Map() };
}

function clearLruCache(cache) {
  if (cache?.map) {
    cache.map.clear();
  }
}

function readLruCache(cache, key) {
  if (!cache?.map || !cache.map.has(key)) {
    return undefined;
  }
  const value = cache.map.get(key);
  cache.map.delete(key);
  cache.map.set(key, value);
  return value;
}

function writeLruCache(cache, key, value) {
  if (!cache?.map) {
    return value;
  }
  if (cache.map.has(key)) {
    cache.map.delete(key);
  }
  cache.map.set(key, value);
  while (cache.map.size > Math.max(1, Number(cache.limit) || 1)) {
    const firstKey = cache.map.keys().next().value;
    cache.map.delete(firstKey);
  }
  return value;
}

function hashText(value) {
  const text = String(value || '');
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function createDirtyFlags(flags = null) {
  if (!flags) {
    return { ...defaultRenderDirtyFlags };
  }
  const next = {};
  for (const key of renderRegionKeys) {
    if (flags === true || flags === 'all') {
      next[key] = true;
      continue;
    }
    next[key] = Boolean(flags[key]);
  }
  return next;
}

function mergeDirtyFlags(base = null, extra = null) {
  if (!base) {
    return createDirtyFlags(extra);
  }
  if (!extra) {
    return createDirtyFlags(base);
  }
  const merged = {};
  for (const key of renderRegionKeys) {
    merged[key] = Boolean(base[key] || extra[key]);
  }
  return merged;
}

function shouldRenderRegion(dirtyFlags, key) {
  return Boolean(dirtyFlags?.[key]);
}

function createPerfState() {
  return {
    samples: {
      thread_list_load_ms: [],
      thread_open_preview_ms: [],
      thread_open_full_ms: [],
      event_to_paint_ms: [],
      render_commit_ms: [],
      render_commit_transcript_ms: [],
      render_commit_threads_ms: [],
      transcript_patch_items: [],
    },
    counters: {
      transcript_full_rerender_count: 0,
      threads_full_rerender_count: 0,
      frame_over_budget_count: 0,
      long_commit_count: 0,
    },
    marks: {
      threadList: null,
      threadOpenPreview: null,
      threadOpenFull: null,
    },
    pendingEventPaintAts: [],
    recentPollReadAts: [],
    recentPollResumeAts: [],
    lastRender: null,
    pendingRenderReason: '',
  };
}

function pushPerfSample(name, value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return;
  }
  const samples = state.perf.samples[name];
  if (!Array.isArray(samples)) {
    return;
  }
  samples.push(Number(numeric.toFixed(2)));
  if (samples.length > 120) {
    samples.splice(0, samples.length - 120);
  }
}

function incrementPerfCounter(name, amount = 1) {
  if (!Object.prototype.hasOwnProperty.call(state.perf.counters, name)) {
    state.perf.counters[name] = 0;
  }
  state.perf.counters[name] += amount;
}

function notePerfMark(name, payload = {}) {
  state.perf.marks[name] = {
    at: performance.now(),
    ...payload,
  };
}

function consumePerfMark(name) {
  const mark = state.perf.marks[name] || null;
  state.perf.marks[name] = null;
  return mark;
}

function notePendingEventPaint() {
  state.perf.pendingEventPaintAts.push(performance.now());
  if (state.perf.pendingEventPaintAts.length > 60) {
    state.perf.pendingEventPaintAts.splice(0, state.perf.pendingEventPaintAts.length - 60);
  }
}

function notePollRequest(kind = 'read') {
  const now = Date.now();
  const target = kind === 'resume' ? state.perf.recentPollResumeAts : state.perf.recentPollReadAts;
  target.push(now);
  trimRecentPerfEvents(now);
}

function trimRecentPerfEvents(now = Date.now()) {
  const cutoff = now - 60_000;
  for (const key of ['recentPollReadAts', 'recentPollResumeAts']) {
    const values = state.perf[key];
    while (values.length && values[0] < cutoff) {
      values.shift();
    }
  }
}

function percentile(values, ratio) {
  if (!Array.isArray(values) || !values.length) {
    return 0;
  }
  const sorted = values.slice().sort((left, right) => left - right);
  const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil(sorted.length * ratio) - 1));
  return Number(sorted[index].toFixed(2));
}

function summarizePerfSamples(values) {
  if (!Array.isArray(values) || !values.length) {
    return { count: 0, last: 0, avg: 0, p95: 0, p99: 0 };
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    count: values.length,
    last: Number(values[values.length - 1].toFixed(2)),
    avg: Number((total / values.length).toFixed(2)),
    p95: percentile(values, 0.95),
    p99: percentile(values, 0.99),
  };
}

function getPerfSnapshot() {
  trimRecentPerfEvents(Date.now());
  const sampleSummary = {};
  for (const [name, values] of Object.entries(state.perf.samples)) {
    sampleSummary[name] = summarizePerfSamples(values);
  }
  return {
    samples: sampleSummary,
    counters: {
      ...state.perf.counters,
      poll_request_rate_per_min: state.perf.recentPollReadAts.length + state.perf.recentPollResumeAts.length,
    },
    lastRender: state.perf.lastRender,
    selectedThreadId: state.selectedThreadId || '',
    selectedThreadHistoryMode: state.selectedThreadHistoryMode,
  };
}

function resetPerfMetrics() {
  state.perf = createPerfState();
}

function scheduleRender(reason = 'scheduled', dirtyFlags = defaultRenderDirtyFlags) {
  const normalizedDirtyFlags = createDirtyFlags(dirtyFlags);
  state.scheduledRenderDirty = mergeDirtyFlags(state.scheduledRenderDirty, normalizedDirtyFlags);
  if (reason) {
    state.perf.pendingRenderReason = reason;
  }
  if (state.scheduledRenderFrame) {
    return;
  }
  state.scheduledRenderFrame = window.requestAnimationFrame(() => {
    const nextDirtyFlags = state.scheduledRenderDirty || createDirtyFlags();
    const nextReason = state.perf.pendingRenderReason || 'scheduled';
    state.scheduledRenderFrame = 0;
    state.scheduledRenderDirty = null;
    state.perf.pendingRenderReason = '';
    renderNow(nextDirtyFlags, { reason: nextReason });
  });
}

function render(dirtyFlags = defaultRenderDirtyFlags, reason = 'render-call') {
  scheduleRender(reason, dirtyFlags);
}

const state = {
  controlUrl: defaultControlUrl,
  clientName: 'mobile-web',
  displayName: 'Web Remote',
  theme: 'light',
  settingsSection: 'general',
  followUpBehavior: 'queue',
  approvalPolicy: 'never',
  sandboxPolicy: 'danger-full-access',
  mobileToken: '',
  currentUser: null,
  currentClient: null,
  devices: [],
  activeSessions: [],
  selectedDeviceId: '',
  remoteSessionId: '',
  availableModels: [],
  selectedModel: '',
  selectedReasoningEffort: '',
  planModeSticky: false,
  nextTurnModeByThreadId: {},
  allThreads: [],
  archivedThreads: [],
  visibleThreads: [],
  threadFilterMode: 'relevant',
  threadGroupMode: 'project',
  threadSortMode: 'updated',
  threadSeenUpdatedAtById: {},
  threadUnreadById: {},
  projectCollapsedByKey: {},
  pinnedThreadIdsById: {},
  threadOptionsOpen: false,
  threadDiffPanelOpen: false,
  threadDiffPanelScope: 'thread',
  threadDiffPanelTurnId: '',
  threadDiffPanelItemId: '',
  threadActionsOpen: false,
  selectedThreadId: '',
  selectedThread: null,
  selectedThreadCanonical: null,
  selectedThreadLiveOverlay: null,
  selectedProjectPath: '',
  transcript: [],
  transcriptAutoStick: true,
  forceTranscriptScroll: false,
  transcriptScrollMode: 'follow-bottom',
  transcriptScrollAnchor: null,
  threadStatus: 'not loaded',
  mobileSidebarOpen: false,
  mobileDrawerFocus: 'threads',
  mobileSettingsMenuOpen: false,
  composerContextMenuOpen: false,
  threadLoadingId: '',
  threadLoadSequence: 0,
  transcriptHydrating: false,
  transcriptHydrationToken: 0,
  transcriptHydrationTimer: null,
  transcriptPendingHydration: null,
  selectedThreadHistoryMode: 'empty',
  selectedThreadHistoryLoading: false,
  selectedThreadHistoryWarmTimer: null,
  selectedThreadHistoryWarmThreadId: '',
  selectedThreadHistoryWarmCooldownById: {},
  selectedThreadPollTimer: null,
  selectedThreadPollInFlight: false,
  selectedThreadPollSequence: 0,
  selectedThreadRefreshTimer: null,
  selectedThreadRefreshDeferred: false,
  selectedThreadReadRequestId: 0,
  selectedThreadResumeRequestId: 0,
  selectedThreadPreviewSignature: '',
  selectedThreadFullRefreshAt: 0,
  eventSource: null,
  pendingResponses: new Map(),
  completedResponses: new Map(),
  pendingRemoteRequestsByThread: new Map(),
  silentRequestIds: new Set(),
  pendingAssistantId: null,
  activeTurnId: '',
  lastTurnRequestMeta: null,
  assistantText: '',
  lastCompletedAssistantMeta: null,
  threadActionBusy: false,
  userInputDraftsByRequestId: {},
  elicitationDraftsByRequestId: {},
  composerAttachments: [],
  queuedComposerMessages: [],
  optimisticRunningThreadIds: new Set(),
  gitContextByCwd: {},
  gitContextLoadingByCwd: {},
  gitDiffByCwd: {},
  gitDiffLoadingByCwd: {},
  gitModalOpen: false,
  gitModalMode: '',
  gitModalBusy: false,
  gitModalError: '',
  gitBranchQuery: '',
  gitWorktreeQuery: '',
  gitCommitMessage: '',
  gitCommitNextStep: 'commit',
  gitHandoffMode: 'new',
  gitHandoffBranchName: '',
  gitHandoffExistingBranch: '',
  gitHandoffTargetPath: '',
  statusStripMessage: '',
  statusStripTone: 'error',
  logLines: [],
  threadCache: new Map(),
  threadCacheModes: new Map(),
  threadPreviewPrefetchToken: 0,
  attachmentMetadataBySource: new Map(),
  sessionRecoveryPromise: null,
  scheduledRenderFrame: 0,
  scheduledRenderDirty: null,
  lastEventReceivedAt: 0,
  selectedThreadLastSignalAt: 0,
  selectedThreadStreamDisconnectedAt: 0,
  lastTranscriptUserScrollAt: 0,
  transcriptEntryHeights: new Map(),
  transcriptAverageEntryHeight: transcriptEstimatedEntryHeight,
  transcriptDomById: new Map(),
  transcriptFooterDomById: new Map(),
  assistantMetaDomById: new Map(),
  transcriptRenderedOrder: [],
  transcriptRenderedThreadId: '',
  transcriptRenderedHistoryMode: '',
  threadRowDomById: new Map(),
  threadRenderStructureSignature: '',
  sortedVisibleThreadsCache: [],
  threadGroupsCache: [],
  markdownCache: createLruCache(180),
  inlineMarkdownCache: createLruCache(240),
  assistantMetaSummaryCache: createLruCache(180),
  threadRelativeTimeCache: createLruCache(120),
  perf: createPerfState(),
};

const els = {};

function createSelectedThreadLiveOverlay() {
  return {
    optimisticEntries: [],
    assistantEntries: [],
    pendingClientTurnKey: '',
  };
}

function ensureSelectedThreadLiveOverlay() {
  if (
    !state.selectedThreadLiveOverlay ||
    !Array.isArray(state.selectedThreadLiveOverlay.optimisticEntries) ||
    !Array.isArray(state.selectedThreadLiveOverlay.assistantEntries)
  ) {
    state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
  }
  return state.selectedThreadLiveOverlay;
}

function resetSelectedThreadTimelineState() {
  state.selectedThreadCanonical = null;
  state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
  state.transcript = [];
  state.pendingAssistantId = null;
  state.assistantText = '';
  state.activeTurnId = '';
  state.selectedThreadLastSignalAt = 0;
  state.selectedThreadStreamDisconnectedAt = 0;
  state.transcriptScrollMode = 'follow-bottom';
  state.transcriptScrollAnchor = null;
}

function cloneTranscriptEntry(entry) {
  if (!entry || typeof entry !== 'object') {
    return entry;
  }
  return {
    ...entry,
    attachments: Array.isArray(entry.attachments) ? entry.attachments.map((item) => ({ ...item })) : [],
    activities: Array.isArray(entry.activities) ? entry.activities.map((item) => ({ ...item })) : [],
    plan: entry.plan
      ? {
          ...entry.plan,
          items: Array.isArray(entry.plan.items) ? entry.plan.items.map((item) => ({ ...item })) : [],
        }
      : null,
  };
}

function nextSelectedThreadClientTurnKey() {
  return `local-turn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function selectedThreadAssistantStreamKey({ turnId = '', itemId = '', clientTurnKey = '', assistantId = '' } = {}) {
  const threadId = state.selectedThreadId || '';
  return [threadId, turnId || clientTurnKey || assistantId || 'pending', itemId || 'assistant'].join('::');
}

function updateSelectedThreadLiveAssistantIdentity(
  entry,
  { turnId = '', itemId = '', clientTurnKey = '', assistantId = '' } = {}
) {
  if (!entry || entry.role !== 'assistant') {
    return entry;
  }
  const overlay = ensureSelectedThreadLiveOverlay();
  const normalizedTurnId = String(turnId || entry.turnId || '').trim();
  const normalizedItemId = String(itemId || entry.itemId || '').trim();
  const normalizedClientTurnKey = String(clientTurnKey || entry.clientTurnKey || '').trim();
  if (normalizedTurnId) {
    entry.turnId = normalizedTurnId;
  }
  if (normalizedItemId) {
    entry.itemId = normalizedItemId;
  }
  if (normalizedClientTurnKey) {
    entry.clientTurnKey = normalizedClientTurnKey;
  }
  entry.streamKey = selectedThreadAssistantStreamKey({
    turnId: entry.turnId || normalizedTurnId,
    itemId: entry.itemId || normalizedItemId,
    clientTurnKey: entry.clientTurnKey || normalizedClientTurnKey || overlay.pendingClientTurnKey,
    assistantId: assistantId || entry.id,
  });
  return entry;
}

function ensureSelectedThreadLiveAssistantEntry(entry) {
  if (!entry || entry.role !== 'assistant') {
    return null;
  }
  const overlay = ensureSelectedThreadLiveOverlay();
  const existing = overlay.assistantEntries.find((candidate) => {
    if (!candidate || candidate.role !== 'assistant') {
      return false;
    }
    if (candidate === entry) {
      return true;
    }
    if (entry.itemId && candidate.itemId && candidate.itemId === entry.itemId) {
      return true;
    }
    if (entry.streamKey && candidate.streamKey && candidate.streamKey === entry.streamKey) {
      return true;
    }
    if (entry.id && candidate.id === entry.id) {
      return true;
    }
    return false;
  });
  if (existing) {
    return existing;
  }
  const persisted = cloneTranscriptEntry(entry);
  overlay.assistantEntries.push(persisted);
  return persisted;
}

function pickPreferredSelectedThreadLiveAssistant(entries, { pendingOnly = false } = {}) {
  const candidates = (Array.isArray(entries) ? entries : []).filter(
    (entry) =>
      entry &&
      entry.role === 'assistant' &&
      (!pendingOnly || entry.pending || entry.thinking)
  );
  if (!candidates.length) {
    return null;
  }
  return candidates.reduce((best, candidate) => {
    if (!best) {
      return candidate;
    }
    const bestPending = Boolean(best.pending || best.thinking);
    const candidatePending = Boolean(candidate.pending || candidate.thinking);
    if (candidatePending !== bestPending) {
      return candidatePending ? candidate : best;
    }
    const bestTimestamp = Number(best.completedAt || best.startedAt || best.createdAt || 0);
    const candidateTimestamp = Number(candidate.completedAt || candidate.startedAt || candidate.createdAt || 0);
    return candidateTimestamp >= bestTimestamp ? candidate : best;
  }, null);
}

function isMatchingAssistantTranscriptEntry(existing, candidate) {
  if (!existing || existing.role !== 'assistant' || !candidate || candidate.role !== 'assistant') {
    return false;
  }
  if (existing.streamKey && candidate.streamKey && existing.streamKey === candidate.streamKey) {
    return true;
  }
  if (existing.itemId && candidate.itemId && existing.itemId === candidate.itemId) {
    return true;
  }
  if (existing.id && candidate.id && existing.id === candidate.id) {
    return true;
  }
  if (existing.turnId && candidate.turnId && existing.turnId === candidate.turnId) {
    return true;
  }
  return false;
}

function hasCanonicalAssistantCaughtUp(canonicalEntry, liveEntry) {
  if (!canonicalEntry || !liveEntry) {
    return false;
  }
  if (Boolean(liveEntry.pending || liveEntry.thinking)) {
    return false;
  }
  const canonicalTextLength = String(canonicalEntry.text || '').length;
  const liveTextLength = String(liveEntry.text || '').length;
  if (canonicalTextLength < liveTextLength) {
    return false;
  }
  if (hasRenderablePlanState(liveEntry) && !hasRenderablePlanState(canonicalEntry)) {
    return false;
  }
  const liveActivities = Array.isArray(liveEntry.activities) ? liveEntry.activities : [];
  if (liveActivities.some((item) => item?.live)) {
    return false;
  }
  return true;
}

function pruneSelectedThreadLiveOverlayAgainstCanonical(canonicalTranscript) {
  const overlay = ensureSelectedThreadLiveOverlay();
  const canonicalEntries = Array.isArray(canonicalTranscript) ? canonicalTranscript : [];
  overlay.optimisticEntries = overlay.optimisticEntries.filter((entry) => {
    if (!entry || entry.role !== 'user') {
      return false;
    }
    return !hasMatchingCanonicalUserEntry(entry, canonicalEntries);
  });
  overlay.assistantEntries = overlay.assistantEntries.filter((entry) => {
    if (!entry || entry.role !== 'assistant') {
      return false;
    }
    const matchingCanonical = canonicalEntries.find((candidate) => isMatchingAssistantTranscriptEntry(candidate, entry));
    if (!matchingCanonical) {
      return true;
    }
    return !hasCanonicalAssistantCaughtUp(matchingCanonical, entry);
  });
}

function selectedThreadLiveEntries() {
  const overlay = ensureSelectedThreadLiveOverlay();
  return [...overlay.optimisticEntries, ...overlay.assistantEntries].sort(
    (left, right) => Number(left?.createdAt || left?.startedAt || 0) - Number(right?.createdAt || right?.startedAt || 0)
  );
}

function projectTranscriptWithSelectedLiveOverlay(canonicalTranscript) {
  const projected = (Array.isArray(canonicalTranscript) ? canonicalTranscript : []).map(cloneTranscriptEntry);
  for (const liveEntry of selectedThreadLiveEntries()) {
    if (!liveEntry) {
      continue;
    }
    if (liveEntry.role === 'user') {
      if (hasMatchingCanonicalUserEntry(liveEntry, projected)) {
        continue;
      }
      projected.push(cloneTranscriptEntry(liveEntry));
      continue;
    }
    if (liveEntry.role === 'assistant') {
      const existingIndex = projected.findIndex((entry) => isMatchingAssistantTranscriptEntry(entry, liveEntry));
      if (existingIndex >= 0) {
        projected[existingIndex] = pruneAssistantPlanState(
          mergeTranscriptEntry(projected[existingIndex], cloneTranscriptEntry(liveEntry))
        );
      } else {
        projected.push(pruneAssistantPlanState(cloneTranscriptEntry(liveEntry)));
      }
      continue;
    }
    projected.push(cloneTranscriptEntry(liveEntry));
  }
  return pruneTranscriptPlanPanels(coalesceAssistantActivityTranscript(projected));
}

function syncPendingAssistantIdFromTranscript() {
  const pendingAssistant = [...state.transcript].reverse().find(
    (entry) => entry?.role === 'assistant' && (entry.pending || entry.thinking)
  );
  state.pendingAssistantId = pendingAssistant?.id || null;
  state.assistantText = findLatestAssistantText(state.transcript);
}

function rebuildSelectedThreadTranscript(canonicalTranscript) {
  const canonicalEntries = Array.isArray(canonicalTranscript) ? canonicalTranscript : [];
  pruneSelectedThreadLiveOverlayAgainstCanonical(canonicalEntries);
  state.transcript = projectTranscriptWithSelectedLiveOverlay(canonicalEntries);
  syncPendingAssistantIdFromTranscript();
}

function buildSelectedThreadCanonicalTranscript() {
  return buildTranscript(state.selectedThreadCanonical || state.selectedThread || { turns: [] });
}

function selectedThreadNeedsLiveConsistency(runtimeStatus = getThreadRuntimeStatus(state.selectedThread)) {
  return Boolean(
    isRunningThread(runtimeStatus) ||
      isAwaitingApprovalThread(runtimeStatus) ||
      isAwaitingResponseThread(runtimeStatus) ||
      isAwaitingUserInputThread(runtimeStatus) ||
      getLatestPendingRemoteRequest(state.selectedThreadId)
  );
}

function selectedThreadOverlayNeedsCanonicalCatchup() {
  const overlay = ensureSelectedThreadLiveOverlay();
  if (overlay.optimisticEntries.length) {
    return true;
  }
  return overlay.assistantEntries.some((entry) => {
    if (!entry || entry.role !== 'assistant') {
      return false;
    }
    if (entry.pending || entry.thinking) {
      return true;
    }
    if (Array.isArray(entry.activities) && entry.activities.some((activity) => activity?.live)) {
      return true;
    }
    return false;
  });
}

function noteSelectedThreadSignal(threadId = '') {
  const normalizedThreadId = String(threadId || '').trim();
  if (!state.selectedThreadId) {
    return;
  }
  if (normalizedThreadId && normalizedThreadId !== state.selectedThreadId) {
    return;
  }
  state.selectedThreadLastSignalAt = Date.now();
  state.selectedThreadStreamDisconnectedAt = 0;
}

function bindSelectedThreadLiveOverlayToTurn(turnId) {
  const normalizedTurnId = String(turnId || '').trim();
  if (!normalizedTurnId) {
    return;
  }
  const overlay = ensureSelectedThreadLiveOverlay();
  const pendingClientTurnKey = String(overlay.pendingClientTurnKey || '').trim();
  const optimisticEntries = overlay.optimisticEntries.filter((entry) => {
    if (!entry || entry.turnId) {
      return false;
    }
    if (pendingClientTurnKey) {
      return entry.clientTurnKey === pendingClientTurnKey;
    }
    return true;
  });
  for (const entry of optimisticEntries) {
    if (entry && !entry.turnId) {
      entry.turnId = normalizedTurnId;
    }
  }
  const assistantEntries = overlay.assistantEntries.filter((entry) => {
    if (!entry || entry.role !== 'assistant') {
      return false;
    }
    if (pendingClientTurnKey) {
      return entry.clientTurnKey === pendingClientTurnKey;
    }
    return !entry.turnId && (entry.pending || entry.thinking);
  });
  for (const entry of assistantEntries) {
    updateSelectedThreadLiveAssistantIdentity(entry, {
      turnId: normalizedTurnId,
      clientTurnKey: entry.clientTurnKey || pendingClientTurnKey,
      assistantId: entry.id,
    });
  }
  overlay.pendingClientTurnKey = '';
}

function findSelectedThreadLiveAssistantItem({
  itemId = '',
  assistantId = '',
  turnId = '',
  clientTurnKey = '',
  pendingOnly = false,
} = {}) {
  const overlay = ensureSelectedThreadLiveOverlay();
  const normalizedItemId = String(itemId || '').trim();
  const normalizedAssistantId = String(assistantId || '').trim();
  const normalizedTurnId = String(turnId || '').trim();
  const normalizedClientTurnKey = String(clientTurnKey || '').trim();
  const entries = overlay.assistantEntries.filter((entry) => entry && entry.role === 'assistant');
  if (normalizedItemId) {
    const exactItem = entries.find((entry) => entry.itemId && entry.itemId === normalizedItemId) || null;
    if (exactItem && (!pendingOnly || exactItem.pending || exactItem.thinking)) {
      return exactItem;
    }
  }
  if (normalizedAssistantId) {
    const exactAssistant = entries.find((entry) => entry.id === normalizedAssistantId) || null;
    if (exactAssistant && (!pendingOnly || exactAssistant.pending || exactAssistant.thinking)) {
      return exactAssistant;
    }
  }
  if (normalizedClientTurnKey) {
    const byClientTurn = pickPreferredSelectedThreadLiveAssistant(
      entries.filter((entry) => entry.clientTurnKey && entry.clientTurnKey === normalizedClientTurnKey),
      { pendingOnly }
    );
    if (byClientTurn) {
      return byClientTurn;
    }
  }
  if (normalizedTurnId) {
    return pickPreferredSelectedThreadLiveAssistant(
      entries.filter((entry) => entry.turnId && entry.turnId === normalizedTurnId),
      { pendingOnly }
    );
  }
  return null;
}

function getPendingAssistantEntry() {
  const livePending =
    findSelectedThreadLiveAssistantItem({
      assistantId: state.pendingAssistantId,
      turnId: state.activeTurnId,
      pendingOnly: true,
    }) ||
    findSelectedThreadLiveAssistantItem({
      clientTurnKey: ensureSelectedThreadLiveOverlay().pendingClientTurnKey,
      pendingOnly: true,
    });
  if (livePending) {
    return livePending;
  }
  const transcriptPending = state.transcript.find(
    (entry) => entry?.id === state.pendingAssistantId && entry.role === 'assistant' && (entry.pending || entry.thinking)
  );
  return ensureSelectedThreadLiveAssistantEntry(transcriptPending);
}

window.addEventListener('DOMContentLoaded', () => {
  bindElements();
  hydrateStaticIcons();
  restoreState();
  bindActions();
  exposeDebugState();
  installViewportObservers();

  if (previewMode) {
    applyPreviewState();
    renderNow(createDirtyFlags(), { reason: 'preview-bootstrap' });
    return;
  }

  renderNow(createDirtyFlags(), { reason: 'bootstrap' });
  initializeRealBackend().catch((error) => {
    appendLog(`real backend bootstrap failed: ${error.message}`);
  });
});

function bindElements() {
  for (const id of [
    'control-url',
    'client-name',
    'display-name',
    'token-output',
    'pairing-code',
    'devices-list',
    'selected-device-output',
    'remote-session-output',
    'thread-output',
    'connection-diagnostic-summary',
    'thread-title-output',
    'thread-live-indicator',
    'thread-status-output',
    'thread-action-bar',
    'composer-queued-list',
    'composer-mode-hint',
    'composer-attachments',
    'composer-attachment-input',
    'composer-context-menu',
    'composer-attach-files-button',
    'composer-plan-toggle',
    'thread-change-summary-shell',
    'thread-change-summary-button',
    'thread-diff-panel',
    'thread-diff-panel-backdrop',
    'workspace-output',
    'workspace-path-output',
    'toolbar-archive-button',
    'toolbar-branch-button',
    'toolbar-worktree-button',
    'toolbar-commit-button',
    'session-status',
    'thread-summary',
    'thread-options-toggle',
    'thread-options-popover',
    'thread-actions-toggle',
    'thread-actions-popover',
    'threads-list',
    'transcript-scroll',
    'transcript-list',
    'composer-attach-button',
    'composer-mobile-attach-button',
    'prompt-input',
    'composer-status-dot',
    'permission-select',
    'approval-select',
    'sandbox-select',
    'model-select',
    'effort-select',
    'theme-select',
    'follow-up-select',
    'event-log',
    'login-button',
    'restore-button',
    'pair-button',
    'refresh-devices-button',
    'connect-button',
    'refresh-threads-button',
    'start-thread-button',
    'send-button',
    'clear-log-button',
    'sidebar-settings-button',
    'mobile-sidebar-button',
    'mobile-settings-button',
    'mobile-fab-threads',
    'mobile-fab-new-thread',
    'mobile-fab-menu',
    'mobile-settings-menu',
    'mobile-branch-button',
    'mobile-fork-worktree-button',
    'mobile-handoff-button',
    'mobile-commit-button',
    'mobile-open-diff-button',
    'mobile-pin-thread-button',
    'mobile-archive-thread-button',
    'mobile-sidebar-close-button',
    'mobile-sidebar-backdrop',
    'settings-overlay',
    'settings-close-button',
    'settings-mobile-back-button',
    'settings-mobile-title',
    'status-strip',
    'status-strip-message',
    'status-strip-close-button',
    'git-modal-overlay',
    'git-modal-kicker',
    'git-modal-title',
    'git-modal-subtitle',
    'git-modal-close-button',
    'git-modal-error',
    'git-modal-body',
    'git-modal-secondary-button',
    'git-modal-primary-button',
    'archived-thread-list',
    'mobile-rename-thread-button',
    'thread-action-pin-button',
    'thread-action-pin-label',
    'thread-action-diff-label',
    'thread-action-diff-stats',
    'settings-git-branch-button',
    'settings-git-worktree-button',
    'settings-git-commit-button',
    'settings-git-diff-button',
    'settings-worktree-fork-button',
    'settings-worktree-handoff-button',
    'account-export-button',
    'account-import-button',
    'account-clear-button',
    'account-import-input',
    'session-repair-button',
    'session-disconnect-button',
  ]) {
    els[id] = document.getElementById(id);
  }
}

function renderUiIcon(name) {
  const common = 'viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  switch (name) {
    case 'settings':
      return `<svg class="ui-icon-svg" ${common}><circle cx="8" cy="8" r="2.15"></circle><path d="M13.3 8a5.28 5.28 0 0 0-.06-.8l1.08-.84-1.16-2.01-1.3.42a5.4 5.4 0 0 0-1.38-.8l-.2-1.33H7.72l-.2 1.33c-.5.18-.97.45-1.38.8l-1.3-.42-1.16 2.01 1.08.84A5.28 5.28 0 0 0 2.7 8c0 .27.02.53.06.8l-1.08.84 1.16 2.01 1.3-.42c.41.35.88.62 1.38.8l.2 1.33h2.56l.2-1.33c.5-.18.97-.45 1.38-.8l1.3.42 1.16-2.01-1.08-.84c.04-.27.06-.53.06-.8Z"></path></svg>`;
    case 'account':
      return `<svg class="ui-icon-svg" ${common}><path d="M8 8.25a2.45 2.45 0 1 0 0-4.9 2.45 2.45 0 0 0 0 4.9Z"></path><path d="M3.2 13.1a4.95 4.95 0 0 1 9.6 0"></path></svg>`;
    case 'appearance':
      return `<svg class="ui-icon-svg" ${common}><circle cx="8" cy="8" r="2.1"></circle><path d="M8 1.9v1.7"></path><path d="M8 12.4v1.7"></path><path d="M14.1 8h-1.7"></path><path d="M3.6 8H1.9"></path><path d="m12.35 3.65-1.2 1.2"></path><path d="m4.85 11.15-1.2 1.2"></path><path d="m12.35 12.35-1.2-1.2"></path><path d="m4.85 4.85-1.2-1.2"></path></svg>`;
    case 'theme-light':
      return `<svg class="ui-icon-svg" ${common}><circle cx="8" cy="8" r="2.4"></circle><path d="M8 1.9v1.6"></path><path d="M8 12.5v1.6"></path><path d="M14.1 8h-1.6"></path><path d="M3.5 8H1.9"></path><path d="m12.3 3.7-1.15 1.15"></path><path d="m4.85 11.15-1.15 1.15"></path><path d="m12.3 12.3-1.15-1.15"></path><path d="m4.85 4.85-1.15-1.15"></path></svg>`;
    case 'theme-dark':
      return `<svg class="ui-icon-svg" ${common}><path d="M10.9 2.7a5.5 5.5 0 1 0 2.4 10.45A5.9 5.9 0 1 1 10.9 2.7Z"></path></svg>`;
    case 'theme-system':
      return `<svg class="ui-icon-svg" ${common}><rect x="2.5" y="3.1" width="11" height="7.6" rx="1.8"></rect><path d="M6.1 12.9h3.8"></path><path d="M8 10.8v2.1"></path></svg>`;
    case 'refresh':
      return `<svg class="ui-icon-svg" ${common}><path d="M13 4.8V2.7h-2.1"></path><path d="M12.6 7.2A4.8 4.8 0 1 0 13 9"></path></svg>`;
    case 'archive':
      return `<svg class="ui-icon-svg" ${common}><path d="M2.5 4.25h11"></path><path d="M4.1 4.25h7.8v8.35H4.1z"></path><path d="M6.3 7.35 8 9l1.7-1.65"></path></svg>`;
    case 'pin':
      return `<svg class="ui-icon-svg" ${common}><path d="M9.9 2.9 13.1 6.1"></path><path d="m8.7 4.1 3.2 3.2"></path><path d="M4.6 8.2 8.2 4.6l3.2 3.2-3.6 3.6H5.9z"></path><path d="M4.7 11.3 2.8 13.2"></path></svg>`;
    case 'branch':
      return `<svg class="ui-icon-svg" ${common}><path d="M5 3.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6Z"></path><path d="M11 9.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6Z"></path><path d="M5 6.8v4.2a2.2 2.2 0 0 0 2.2 2.2h2"></path><path d="M5 6.8V9a2.2 2.2 0 0 0 2.2 2.2h2"></path></svg>`;
    case 'worktree':
      return `<svg class="ui-icon-svg" ${common}><path d="M2.4 12.5V4.6a1.1 1.1 0 0 1 1.1-1.1h3.1l1 1.2h5a1.1 1.1 0 0 1 1.1 1.1v6.7"></path><path d="M4.4 8.8h7.2"></path><path d="M8 6.4v4.8"></path></svg>`;
    case 'commit':
      return `<svg class="ui-icon-svg" ${common}><path d="M4.2 3.1h6.2l1.6 1.6v7.9H4.2z"></path><path d="M6.1 3.1v2.4h3.4V3.1"></path><path d="M6 10h4"></path></svg>`;
    case 'handoff':
      return `<svg class="ui-icon-svg" ${common}><path d="M3.2 11.6h4.2a2 2 0 0 0 2-2V3.9"></path><path d="M6.9 5.9 9.4 3.4l2.5 2.5"></path><path d="M8.8 12.2h4"></path></svg>`;
    case 'diff':
      return `<svg class="ui-icon-svg" ${common}><path d="M5 3.2v9.6"></path><path d="M3.2 5h3.6"></path><path d="M9.6 5h3.2"></path><path d="M9.6 11h3.2"></path></svg>`;
    case 'edit':
      return `<svg class="ui-icon-svg" ${common}><path d="M3.2 11.8 3.8 9l5.7-5.7 2.2 2.2L6 11.2l-2.8.6Z"></path><path d="m8.8 4 2.2 2.2"></path></svg>`;
    case 'copy':
      return `<svg class="ui-icon-svg" ${common}><rect x="5" y="3.1" width="7.1" height="8.9" rx="1.7"></rect><path d="M3.8 9.9h-.1A1.7 1.7 0 0 1 2 8.2V4.9a1.7 1.7 0 0 1 1.7-1.7h3.4"></path></svg>`;
    case 'archive-box':
      return `<svg class="ui-icon-svg" ${common}><path d="M2.4 3.2h11.2v2.6H2.4z"></path><path d="M3.7 5.8h8.6v7H3.7z"></path><path d="M6.3 8.6h3.4"></path></svg>`;
    case 'new-thread':
      return `<svg class="ui-icon-svg" ${common}><path d="M8 3.2v9.6"></path><path d="M3.2 8h9.6"></path></svg>`;
    case 'more':
      return `<svg class="ui-icon-svg" ${common}><circle cx="3.2" cy="8" r="1"></circle><circle cx="8" cy="8" r="1"></circle><circle cx="12.8" cy="8" r="1"></circle></svg>`;
    case 'remote':
      return `<svg class="ui-icon-svg" ${common}><rect x="2.4" y="3" width="11.2" height="8.1" rx="2"></rect><path d="M6 13h4"></path><path d="M7 11.1v1.9"></path><path d="M9 11.1v1.9"></path></svg>`;
    case 'folder':
      return `<svg class="ui-icon-svg" ${common}><path d="M2.3 5.1h4.1l1.2 1.4h6.1v4.5a1.5 1.5 0 0 1-1.5 1.5H3.8A1.5 1.5 0 0 1 2.3 11Z"></path><path d="M2.3 5.1V4.4A1.4 1.4 0 0 1 3.7 3h2.1l1.05 1.3"></path></svg>`;
    case 'chevron':
      return `<svg class="ui-icon-svg" ${common}><path d="m6 4 4 4-4 4"></path></svg>`;
    case 'chevron-left':
      return `<svg class="ui-icon-svg" ${common}><path d="m10 4-4 4 4 4"></path></svg>`;
    case 'composer-attach':
      return `<svg class="ui-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.35 6.1v4.05a2.15 2.15 0 1 0 4.3 0V5.2a3.3 3.3 0 1 0-6.6 0v5.2a4.45 4.45 0 0 0 8.9 0V6.55"></path></svg>`;
    case 'composer-plan':
      return `<svg class="ui-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 4.5h6.1"></path><path d="M3.2 8h9.6"></path><path d="M3.2 11.5h5.1"></path><circle cx="10.9" cy="4.5" r="1.2"></circle><circle cx="6.7" cy="11.5" r="1.2"></circle></svg>`;
    case 'composer-add':
      return `<svg class="ui-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.25v9.5"></path><path d="M3.25 8h9.5"></path></svg>`;
    case 'composer-send':
      return `<svg class="ui-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12.6V4.2"></path><path d="M4.9 7.2 8 4.1l3.1 3.1"></path></svg>`;
    case 'composer-stop':
      return `<svg class="ui-icon-svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4.4" y="4.4" width="7.2" height="7.2" rx="1.6"></rect></svg>`;
    default:
      return '';
  }
}

function hydrateStaticIcons() {
  for (const node of document.querySelectorAll('[data-ui-icon]')) {
    node.innerHTML = renderUiIcon(node.dataset.uiIcon || '');
  }
}

function setMobileActionLabel(button, label) {
  if (!button) {
    return;
  }
  const labelNode = button.querySelector('.mobile-settings-action-label');
  if (labelNode) {
    labelNode.textContent = label;
    return;
  }
  button.textContent = label;
}


async function initializeRealBackend() {
  syncInputsToState();

  if (previewMode || state.remoteSessionId) {
    return;
  }

  if (state.mobileToken) {
    try {
      await refreshDevices();
      if (!state.selectedDeviceId && state.devices[0]) {
        state.selectedDeviceId = state.devices[0].deviceId;
      }
      if (state.selectedDeviceId) {
        await connectSelectedDevice();
      }
      return;
    } catch (error) {
      appendLog(`restore failed: ${error.message}`);
      if (isInvalidMobileTokenError(error)) {
        clearStoredIdentity();
      } else {
        persistState();
      }
      render();
      await autoBootstrapLocalBackend();
    }
  }

  await autoBootstrapLocalBackend();
}

async function autoBootstrapLocalBackend() {
  syncInputsToState();
  if (!isLocalControlPlane(state.controlUrl)) {
    appendLog('skipping local bootstrap for non-local control-plane');
    return;
  }

  const health = await fetchJson('/health');
  const device = (health.devices || []).find(
    (entry) => entry.online && entry.pairingCode && entry.pairingExpiresAt && Date.parse(entry.pairingExpiresAt) > Date.now()
  );
  const pairingCode = device?.pairingCode || null;
  const fixedPairingCode = device?.fixedPairingCode || null;

  if (!device || (!pairingCode && !fixedPairingCode)) {
    appendLog('no active local pairing code or fixed code found; use the connection panel manually');
    return;
  }

  const identity = await apiPost(
    '/api/mobile/auth/anonymous',
    {
      clientName: state.clientName,
      displayName: state.displayName,
    },
    { allowAnonymous: true }
  );
  state.mobileToken = identity.mobileToken || '';

  await apiPost('/api/mobile/pair', {
    pairingCode: pairingCode || fixedPairingCode,
    clientName: state.clientName,
  });

  await refreshDevices();
  state.selectedDeviceId = device.deviceId;
  persistState();
  render();
  await connectSelectedDevice();
  appendLog(`auto-connected local desktop ${device.deviceId}`);
}

function isLocalControlPlane(urlString) {
  try {
    const url = new URL(urlString);
    return ['127.0.0.1', 'localhost'].includes(url.hostname);
  } catch {
    return false;
  }
}

async function fetchJson(path) {
  const response = await fetch(`${state.controlUrl}${path}`);
  return parseJsonResponse(response);
}

function bindActions() {
  els['login-button'].addEventListener('click', createIdentity);
  els['restore-button'].addEventListener('click', () => {
    refreshDevices().catch((error) => appendLog(`profile refresh failed: ${error.message}`));
  });
  els['account-export-button']?.addEventListener('click', () => {
    exportAccountProfile().catch((error) => appendLog(`profile export failed: ${error.message}`));
  });
  els['account-import-button']?.addEventListener('click', () => {
    els['account-import-input']?.click();
  });
  els['account-import-input']?.addEventListener('change', (event) => {
    const file = event.target?.files?.[0] || null;
    if (!file) {
      return;
    }
    importAccountProfile(file)
      .catch((error) => appendLog(`profile import failed: ${error.message}`))
      .finally(() => {
        event.target.value = '';
      });
  });
  els['account-clear-button']?.addEventListener('click', () => {
    clearAccountProfile();
  });
  els['pair-button'].addEventListener('click', pairDevice);
  els['refresh-devices-button'].addEventListener('click', () => {
    refreshDevices().catch((error) => appendLog(`refresh failed: ${error.message}`));
  });
  els['connect-button'].addEventListener('click', connectSelectedDevice);
  els['session-repair-button']?.addEventListener('click', () => {
    repairConnection().catch((error) => appendLog(`repair failed: ${error.message}`));
  });
  els['session-disconnect-button']?.addEventListener('click', () => {
    disconnectCurrentSession().catch((error) => appendLog(`disconnect failed: ${error.message}`));
  });
  els['refresh-threads-button'].addEventListener('click', () => {
    loadThreads({ resumeSelection: true, autoLoadSelected: false }).catch((error) => {
      appendLog(`refresh threads failed: ${error.message}`);
    });
  });
  els['start-thread-button'].addEventListener('click', () => {
    createNewThread().catch((error) => appendLog(`new thread failed: ${error.message}`));
  });
  els['send-button'].addEventListener('click', () => {
    const mode = els['send-button']?.dataset.mode || 'send';
    if (mode === 'interrupt') {
      interruptSelectedThread().catch((error) => appendLog(`interrupt failed: ${error.message}`));
      return;
    }
    sendPrompt().catch((error) => appendLog(`send failed: ${error.message}`));
  });
  els['composer-attach-button']?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleComposerContextMenu();
  });
  els['composer-mobile-attach-button']?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleComposerContextMenu();
  });
  els['composer-plan-toggle']?.addEventListener('change', () => {
    setCurrentPlanModeEnabled(Boolean(els['composer-plan-toggle'].checked));
    render();
  });
  els['composer-attach-files-button']?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openComposerAttachmentPicker();
  });
  els['composer-attachment-input']?.addEventListener('change', (event) => {
    handleComposerAttachmentSelection(event).catch((error) =>
      appendLog(`attach failed: ${error.message}`)
    );
  });
  els['clear-log-button']?.addEventListener('click', () => {
    state.logLines = [];
    if (els['event-log']) {
      els['event-log'].textContent = '';
    }
  });
  els['status-strip-close-button']?.addEventListener('click', () => {
    clearStatusStrip();
  });

  els['prompt-input'].addEventListener('keydown', (event) => {
    if (event.isComposing) {
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendPrompt().catch((error) => appendLog(`send failed: ${error.message}`));
    }
  });

  els['prompt-input'].addEventListener('input', () => {
    syncPromptHeight();
    renderComposerState();
  });
  els['prompt-input'].addEventListener('paste', (event) => {
    const files = Array.from(event.clipboardData?.files || []);
    if (!files.length) {
      return;
    }
    event.preventDefault();
    void handleComposerAttachmentFiles(files).catch((error) => {
      appendLog(`paste attach failed: ${error.message}`);
    });
  });

  for (const id of ['control-url', 'client-name', 'display-name']) {
    els[id].addEventListener('input', () => {
      syncInputsToState();
      persistState();
      render();
    });
  }

  els['theme-select'].addEventListener('change', () => {
    syncThemeToState();
    persistState();
    render();
  });

  for (const button of document.querySelectorAll('[data-theme-option]')) {
    button.addEventListener('click', () => {
      applyThemePreference(button.dataset.themeOption || 'light');
    });
  }

  els['follow-up-select']?.addEventListener('change', () => {
    state.followUpBehavior = normalizeFollowUpBehavior(els['follow-up-select'].value);
    persistState();
    renderComposerState();
  });

  els['settings-mobile-back-button']?.addEventListener('click', () => {
    if ((state.settingsSection || 'general') === 'home') {
      toggleSettings(false);
      return;
    }
    setSettingsSection('home');
  });

  for (const button of document.querySelectorAll('[data-settings-home-target]')) {
    button.addEventListener('click', () => {
      setSettingsSection(button.dataset.settingsHomeTarget || 'general');
    });
  }

  els['model-select'].addEventListener('change', () => {
    state.selectedModel = els['model-select'].value;
    syncSelectedReasoningEffort();
    persistState();
    render();
  });

  els['effort-select'].addEventListener('change', () => {
    state.selectedReasoningEffort = els['effort-select'].value;
    persistState();
    render();
  });

  els['approval-select']?.addEventListener('change', () => {
    state.approvalPolicy = normalizeApprovalPolicy(els['approval-select'].value);
    persistState();
    render();
  });

  els['sandbox-select']?.addEventListener('change', () => {
    state.sandboxPolicy = normalizeSandboxPolicy(els['sandbox-select'].value);
    persistState();
    render();
  });

  els['permission-select']?.addEventListener('change', () => {
    applyPermissionPreset(els['permission-select'].value);
    persistState();
    render();
  });

  els['thread-options-toggle']?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleThreadOptionsMenu();
  });

  els['thread-options-popover']?.addEventListener('click', (event) => {
    const option = event.target.closest('.thread-options-item');
    if (!option) {
      return;
    }
    if (option.dataset.threadGroupMode) {
      setThreadGroupMode(option.dataset.threadGroupMode);
      return;
    }
    if (option.dataset.threadSortMode) {
      setThreadSortMode(option.dataset.threadSortMode);
      return;
    }
    if (option.dataset.threadFilterMode) {
      setThreadFilterMode(option.dataset.threadFilterMode);
    }
  });

  els['thread-actions-toggle']?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleThreadActionsMenu();
  });

  els['thread-actions-popover']?.addEventListener('click', (event) => {
    const option = event.target.closest('.thread-options-item');
    const action = option?.dataset.threadAction || '';
    if (!action) {
      return;
    }
    handleThreadAction(action).catch((error) => appendLog(`thread action failed: ${error.message}`));
  });

  els['thread-change-summary-button']?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleThreadDiffPanel({ scope: 'thread' });
  });

  els['thread-diff-panel-backdrop']?.addEventListener('click', () => {
    closeThreadDiffPanel();
  });

  els['transcript-scroll'].addEventListener('scroll', () => {
    const wasAutoStick = state.transcriptAutoStick;
    state.transcriptAutoStick = isTranscriptNearBottom();
    state.transcriptScrollMode = state.transcriptAutoStick ? 'follow-bottom' : 'manual';
    state.transcriptScrollAnchor = state.transcriptAutoStick ? null : captureCurrentTranscriptAnchor();
    if (!state.transcriptAutoStick) {
      state.forceTranscriptScroll = false;
    }
    state.lastTranscriptUserScrollAt = Date.now();
    if (shouldUseVirtualizedTranscript()) {
      render(transcriptOnlyRenderDirtyFlags, 'transcript-scroll-window');
    }
    if (!wasAutoStick && state.transcriptAutoStick) {
      flushDeferredSelectedThreadRefresh({ force: true });
      flushDeferredTranscriptHydration({ force: true });
    }
    if (
      !previewMode &&
      state.selectedThreadHistoryMode === 'preview' &&
      !state.selectedThreadHistoryLoading &&
      els['transcript-scroll'].scrollTop <= 24
    ) {
      loadOlderMessagesForSelectedThread({ auto: true }).catch((error) =>
        appendLog(`load older messages failed: ${error.message}`)
      );
    }
  });

  els['transcript-list'].addEventListener('click', (event) => {
    const transcriptAction = event.target.closest('[data-transcript-action]');
    if (transcriptAction) {
      const action = transcriptAction.dataset.transcriptAction || '';
      const entryId = transcriptAction.dataset.transcriptEntryId || '';
      handleTranscriptAction(action, entryId, transcriptAction).catch((error) =>
        appendLog(`transcript action failed: ${error.message}`)
      );
      return;
    }
    const copyButton = event.target.closest('.markdown-copy-button');
    if (!copyButton) {
      const diffTrigger = event.target.closest('[data-diff-panel-action]');
      if (!diffTrigger) {
        return;
      }
      openThreadDiffPanel({
        scope: diffTrigger.dataset.diffPanelAction === 'item' ? 'item' : 'turn',
        turnId: diffTrigger.dataset.diffTurnId || '',
        itemId: diffTrigger.dataset.diffItemId || '',
      });
      return;
    }
    const block = copyButton.closest('.markdown-codeblock');
    const code = block?.querySelector('code');
    if (!code) {
      return;
    }

    const nextLabel = copyButton.dataset.copiedLabel || 'Copied';
    copyTextToClipboard(code.textContent || '')
      .then(() => {
        const originalLabel = copyButton.textContent || 'Copy code';
        copyButton.textContent = nextLabel;
        copyButton.disabled = true;
        window.setTimeout(() => {
          copyButton.textContent = originalLabel;
          copyButton.disabled = false;
        }, 1400);
      })
      .catch((error) => appendLog(`copy failed: ${error.message}`));
  });

  els['sidebar-settings-button'].addEventListener('click', () => {
    closeMobileSidebar();
    toggleSettings(true);
  });
  els['toolbar-archive-button']?.addEventListener('click', () => {
    archiveThread(state.selectedThreadId).catch((error) => appendLog(`archive failed: ${error.message}`));
  });
  els['settings-close-button'].addEventListener('click', () => {
    toggleSettings(false);
  });
  els['settings-overlay'].addEventListener('click', (event) => {
    if (event.target === els['settings-overlay']) {
      toggleSettings(false);
    }
  });

  els['mobile-sidebar-button']?.addEventListener('click', () => {
    toggleMobileSidebar('threads');
  });
  els['mobile-settings-button']?.addEventListener('click', () => {
    closeMobileSidebar();
    toggleSettings(true);
  });
  els['mobile-fab-threads']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    toggleMobileSidebar('threads');
  });
  els['mobile-fab-new-thread']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    createNewThread().catch((error) => appendLog(`new thread failed: ${error.message}`));
  });
  els['mobile-fab-menu']?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMobileSettingsMenu();
  });
  els['mobile-open-diff-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openThreadDiffPanel({ scope: 'thread' });
  });
  els['mobile-pin-thread-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    togglePinnedThread().catch((error) => appendLog(`pin failed: ${error.message}`));
  });
  els['mobile-rename-thread-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openThreadRenamePrompt().catch((error) => appendLog(`rename failed: ${error.message}`));
  });

  els['mobile-branch-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openGitModal('switch').catch((error) => appendLog(`git switch failed: ${error.message}`));
  });

  els['mobile-fork-worktree-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openGitModal('fork-worktree').catch((error) => appendLog(`fork worktree open failed: ${error.message}`));
  });

  els['mobile-handoff-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openGitModal('handoff').catch((error) => appendLog(`handoff open failed: ${error.message}`));
  });

  els['mobile-commit-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    openGitModal('commit').catch((error) => appendLog(`commit open failed: ${error.message}`));
  });

  els['toolbar-branch-button']?.addEventListener('click', () => {
    openGitModal('switch').catch((error) => appendLog(`git switch failed: ${error.message}`));
  });

  els['toolbar-worktree-button']?.addEventListener('click', () => {
    openGitModal('switch').catch((error) => appendLog(`worktree switch failed: ${error.message}`));
  });

  els['toolbar-commit-button']?.addEventListener('click', () => {
    openGitModal('commit').catch((error) => appendLog(`commit open failed: ${error.message}`));
  });
  els['settings-git-branch-button']?.addEventListener('click', () => {
    openGitModal('switch').catch((error) => appendLog(`git switch failed: ${error.message}`));
  });
  els['settings-git-worktree-button']?.addEventListener('click', () => {
    openGitModal('switch').catch((error) => appendLog(`worktree switch failed: ${error.message}`));
  });
  els['settings-git-commit-button']?.addEventListener('click', () => {
    openGitModal('commit').catch((error) => appendLog(`commit open failed: ${error.message}`));
  });
  els['settings-git-diff-button']?.addEventListener('click', () => {
    openThreadDiffPanel({ scope: 'thread' });
  });
  els['settings-worktree-fork-button']?.addEventListener('click', () => {
    openGitModal('fork-worktree').catch((error) => appendLog(`fork worktree open failed: ${error.message}`));
  });
  els['settings-worktree-handoff-button']?.addEventListener('click', () => {
    openGitModal('handoff').catch((error) => appendLog(`handoff open failed: ${error.message}`));
  });

  els['git-modal-close-button']?.addEventListener('click', () => {
    closeGitModal();
  });

  els['git-modal-overlay']?.addEventListener('click', (event) => {
    if (event.target === els['git-modal-overlay']) {
      closeGitModal();
    }
  });

  els['git-modal-secondary-button']?.addEventListener('click', () => {
    closeGitModal();
  });

  els['git-modal-primary-button']?.addEventListener('click', () => {
    submitGitModal().catch((error) => appendLog(`git action failed: ${error.message}`));
  });
  els['mobile-archive-thread-button']?.addEventListener('click', () => {
    closeMobileSettingsMenu();
    archiveThread(state.selectedThreadId).catch((error) => appendLog(`archive failed: ${error.message}`));
  });
  els['mobile-sidebar-close-button']?.addEventListener('click', () => {
    closeMobileSidebar();
  });
  els['mobile-sidebar-backdrop']?.addEventListener('click', () => {
    closeMobileSidebar();
    closeMobileSettingsMenu();
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeThreadOptionsMenu();
      closeThreadActionsMenu();
      closeThreadDiffPanel();
      closeComposerContextMenu();
      closeMobileSettingsMenu();
      closeMobileSidebar();
      closeGitModal();
      toggleSettings(false);
      render();
    }
  });

  document.addEventListener('click', (event) => {
    if (state.threadOptionsOpen) {
      if (event.target.closest('.thread-rail-header')) {
        return;
      }
      closeThreadOptionsMenu();
    }
    if (state.threadActionsOpen && !event.target.closest('.thread-actions-shell')) {
      closeThreadActionsMenu();
    }
    if (state.mobileSettingsMenuOpen && !event.target.closest('.mobile-floating-menu-shell')) {
      closeMobileSettingsMenu();
    }
    if (state.composerContextMenuOpen && !event.target.closest('.composer-context-shell')) {
      closeComposerContextMenu();
      render();
    }
  });

  for (const button of document.querySelectorAll('[data-settings-section]')) {
    button.addEventListener('click', () => {
      setSettingsSection(button.dataset.settingsSection || 'general');
    });
  }
}

function syncInputsToState() {
  state.controlUrl = els['control-url'].value.trim().replace(/\/$/, '');
  state.clientName = els['client-name'].value.trim() || 'mobile-web';
  state.displayName = els['display-name'].value.trim() || 'Web Remote';
}

function syncThemeToState() {
  state.theme = normalizeTheme(els['theme-select'].value);
}

function applyThemePreference(value) {
  state.theme = normalizeTheme(value);
  if (els['theme-select']) {
    els['theme-select'].value = state.theme;
  }
  persistState();
  render();
}

function formatFontStackForSettings(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean)
    .join(', ');
}

function readCssVar(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

const settingsSections = new Set([
  'home',
  'general',
  'account',
  'appearance',
  'git',
  'environment',
  'worktree',
  'connections',
  'archived-threads',
]);

function normalizeSettingsSection(section, fallback = 'general') {
  return settingsSections.has(section) ? section : fallback;
}

function isMobileSettingsLayout() {
  return window.matchMedia('(max-width: 900px)').matches;
}

function getSettingsSectionMeta(section) {
  switch (section) {
    case 'account':
      return { title: 'Account', mobileTitle: 'Account' };
    case 'appearance':
      return { title: 'Appearance', mobileTitle: 'Appearance' };
    case 'git':
      return { title: 'Git', mobileTitle: 'Git' };
    case 'environment':
      return { title: 'Environment', mobileTitle: 'Environment' };
    case 'worktree':
      return { title: 'Worktree', mobileTitle: 'Worktree' };
    case 'connections':
      return { title: 'Connections', mobileTitle: 'Connections' };
    case 'archived-threads':
      return { title: 'Archived threads', mobileTitle: 'Archived' };
    case 'home':
      return { title: 'Settings', mobileTitle: 'Settings' };
    default:
      return { title: 'General', mobileTitle: 'Settings' };
  }
}

function normalizeFollowUpBehavior(value) {
  return value === 'steer' ? 'steer' : 'queue';
}

function persistState() {
  const payload = {
    controlUrl: state.controlUrl,
    clientName: state.clientName,
    displayName: state.displayName,
    theme: state.theme,
    settingsSection: state.settingsSection,
    followUpBehavior: state.followUpBehavior,
    planModeSticky: state.planModeSticky,
    approvalPolicy: state.approvalPolicy,
    sandboxPolicy: state.sandboxPolicy,
    permissionPreset: permissionPresetFromPolicies(state.approvalPolicy, state.sandboxPolicy),
    mobileToken: state.mobileToken,
    selectedDeviceId: state.selectedDeviceId,
    selectedModel: state.selectedModel,
    selectedReasoningEffort: state.selectedReasoningEffort,
    selectedThreadId: state.selectedThreadId,
    selectedProjectPath: state.selectedProjectPath,
    threadFilterMode: state.threadFilterMode,
    threadGroupMode: state.threadGroupMode,
    threadSortMode: state.threadSortMode,
    threadSeenUpdatedAtById: state.threadSeenUpdatedAtById,
    threadUnreadById: state.threadUnreadById,
    projectCollapsedByKey: state.projectCollapsedByKey,
    pinnedThreadIdsById: state.pinnedThreadIdsById,
  };
  localStorage.setItem(storageKey, JSON.stringify(payload));
}

function restoreState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const savedControlUrl = typeof saved.controlUrl === 'string' ? saved.controlUrl.trim().replace(/\/$/, '') : '';
    state.controlUrl = shouldPreferDerivedControlUrl(savedControlUrl) ? defaultControlUrl : savedControlUrl || state.controlUrl;
    state.clientName = saved.clientName || state.clientName;
    state.displayName = saved.displayName || state.displayName;
    state.theme = normalizeTheme(saved.theme || state.theme);
    state.followUpBehavior = normalizeFollowUpBehavior(saved.followUpBehavior || state.followUpBehavior);
    if (typeof saved.planModeSticky === 'boolean') {
      state.planModeSticky = saved.planModeSticky;
    } else if (typeof saved.planModeEnabled === 'boolean') {
      // Backward-compat with older persisted field name.
      state.planModeSticky = saved.planModeEnabled;
    } else {
      state.planModeSticky = false;
    }
    state.settingsSection = normalizeSettingsSection(saved.settingsSection || '', 'general');
    const migratedPermissions = migrateLegacyPermissionPreset(saved.permissionPreset);
    state.approvalPolicy = normalizeApprovalPolicy(saved.approvalPolicy || migratedPermissions.approvalPolicy || state.approvalPolicy);
    state.sandboxPolicy = normalizeSandboxPolicy(saved.sandboxPolicy || migratedPermissions.sandboxPolicy || state.sandboxPolicy);
    state.mobileToken = saved.mobileToken || '';
    state.selectedDeviceId = saved.selectedDeviceId || '';
    state.selectedModel = saved.selectedModel || '';
    state.selectedReasoningEffort = saved.selectedReasoningEffort || '';
    state.selectedThreadId = saved.selectedThreadId || '';
    state.selectedProjectPath = saved.selectedProjectPath || '';
    state.threadFilterMode = saved.threadFilterMode === 'all' ? 'all' : 'relevant';
    state.threadGroupMode = saved.threadGroupMode === 'chronological' ? 'chronological' : 'project';
    state.threadSortMode = saved.threadSortMode === 'created' ? 'created' : 'updated';
    state.threadSeenUpdatedAtById = isPlainObject(saved.threadSeenUpdatedAtById) ? { ...saved.threadSeenUpdatedAtById } : {};
    state.threadUnreadById = isPlainObject(saved.threadUnreadById) ? { ...saved.threadUnreadById } : {};
    state.projectCollapsedByKey = isPlainObject(saved.projectCollapsedByKey) ? { ...saved.projectCollapsedByKey } : {};
    state.pinnedThreadIdsById = isPlainObject(saved.pinnedThreadIdsById) ? { ...saved.pinnedThreadIdsById } : {};
  } catch {
    // Ignore broken local state and start fresh.
  }

  els['control-url'].value = state.controlUrl;
  els['client-name'].value = state.clientName;
  els['display-name'].value = state.displayName;
  els['theme-select'].value = state.theme;
  if (els['follow-up-select']) {
    els['follow-up-select'].value = state.followUpBehavior;
  }
  if (els['approval-select']) {
    els['approval-select'].value = state.approvalPolicy;
  }
  if (els['sandbox-select']) {
    els['sandbox-select'].value = state.sandboxPolicy;
  }
  if (els['permission-select']) {
    els['permission-select'].value = permissionPresetFromPolicies(state.approvalPolicy, state.sandboxPolicy);
  }
}

function deriveDefaultControlUrl() {
  if (typeof window === 'undefined') {
    return 'http://127.0.0.1:9250';
  }

  const { protocol, hostname } = window.location;
  const normalizedProtocol = protocol === 'https:' ? 'https:' : 'http:';
  return `${normalizedProtocol}//${hostname}:9250`;
}

function shouldPreferDerivedControlUrl(savedControlUrl) {
  if (!savedControlUrl) {
    return true;
  }

  if (defaultControlUrl === savedControlUrl) {
    return false;
  }

  const currentHost = window.location.hostname;
  if (isLoopbackHost(currentHost)) {
    return false;
  }

  try {
    const savedUrl = new URL(savedControlUrl);
    return isLoopbackHost(savedUrl.hostname);
  } catch {
    return true;
  }
}

function isLoopbackHost(hostname) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]' || hostname === '::1';
}

function renderNow(dirtyFlags = defaultRenderDirtyFlags, options = {}) {
  const normalizedDirtyFlags = createDirtyFlags(dirtyFlags);
  const reason = options.reason || 'immediate';
  const renderStartAt = performance.now();
  const stickTranscript = shouldStickTranscriptOnRender();
  const hasSession = Boolean(state.remoteSessionId);
  const hasActiveThread = Boolean(hasSession && state.selectedThreadId);
  const activeProjectPath = resolveActiveProjectPath();
  const activeProjectKey = projectIdentityKey(activeProjectPath);
  const activeProjectName = basenamePath(activeProjectPath) || 'No project selected';
  const selectedDevice = getSelectedDevice();
  let transcriptRenderMs = 0;
  let threadsRenderMs = 0;

  if (els['token-output']) {
    els['token-output'].textContent = state.mobileToken || 'not signed in';
  }
  if (els['selected-device-output']) {
    els['selected-device-output'].textContent = state.selectedDeviceId || 'none';
  }
  if (els['remote-session-output']) {
    els['remote-session-output'].textContent = state.remoteSessionId || 'none';
  }
  if (els['thread-output']) {
    els['thread-output'].textContent = hasActiveThread ? state.selectedThreadId : 'none';
  }
  els['thread-title-output'].textContent =
    hasActiveThread ? state.selectedThread?.name || state.selectedThread?.preview || 'Untitled thread' : 'Select a thread';
  if (els['thread-live-indicator']) {
    const selectedThreadRuntime = getThreadRuntimeStatus(state.selectedThread);
    const threadRunning = hasActiveThread && isRunningThread(selectedThreadRuntime);
    els['thread-live-indicator'].classList.toggle('active', threadRunning);
    els['thread-live-indicator'].title = threadRunning ? 'Thread is working' : 'Thread is idle';
  }
  els['workspace-output'].textContent = hasActiveThread ? activeProjectName : 'No project selected';
  els['workspace-path-output'].textContent = hasActiveThread ? activeProjectPath || 'Unknown workspace' : 'Waiting for a thread';
  els['thread-status-output'].textContent = hasSession ? state.threadStatus : previewMode ? 'preview' : 'not loaded';
  els['theme-select'].value = state.theme;
  if (els['follow-up-select']) {
    els['follow-up-select'].value = state.followUpBehavior;
  }
  els['session-status'].textContent = sessionStatus();
  document.body.dataset.sessionState = hasActiveThread ? 'thread' : hasSession ? 'session' : 'idle';
  document.body.dataset.activeProject = activeProjectKey || '';
  document.body.dataset.threadFilterMode = state.threadFilterMode;
  document.body.dataset.threadGroupMode = state.threadGroupMode;
  document.body.dataset.threadSortMode = state.threadSortMode;
  document.body.dataset.theme = resolveThemeMode(state.theme);
  renderMobileSidebarState();
  renderMobileSettingsMenuState();

  if (shouldRenderRegion(normalizedDirtyFlags, 'toolbar') || shouldRenderRegion(normalizedDirtyFlags, 'composer')) {
    renderModelControls();
  }
  if (
    shouldRenderRegion(normalizedDirtyFlags, 'toolbar') ||
    shouldRenderRegion(normalizedDirtyFlags, 'transcript') ||
    shouldRenderRegion(normalizedDirtyFlags, 'threads')
  ) {
    renderThreadChangeSummary();
    renderThreadDiffPanel();
    renderThreadActionBar();
    renderToolbarGitState();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'composer')) {
    renderStatusStrip();
    renderComposerAttachments();
    renderComposerQueuedList();
    renderComposerContextMenu();
    renderComposerState();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'settings') || shouldRenderRegion(normalizedDirtyFlags, 'devices')) {
    renderSettingsState();
    renderThreadOptionsMenu();
    renderThreadActionsMenu();
    renderConnectionDiagnostics();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'git')) {
    renderGitModal();
  }

  if (els['thread-summary']) {
    const summary = formatThreadSummary();
    els['thread-summary'].textContent = summary;
    els['thread-summary'].classList.toggle('hidden', !summary);
  }

  els['connect-button'].disabled = !selectedDevice || !selectedDevice.online;
  els['refresh-threads-button'].disabled = !hasSession;
  els['start-thread-button'].disabled = !hasSession;
  if (els['toolbar-archive-button']) {
    const canArchive = Boolean(hasActiveThread && !state.threadActionBusy);
    els['toolbar-archive-button'].disabled = !canArchive;
    els['toolbar-archive-button'].classList.toggle('hidden', !hasActiveThread);
  }

  if (shouldRenderRegion(normalizedDirtyFlags, 'devices')) {
    renderDevices();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'threads')) {
    const startedAt = performance.now();
    renderThreads();
    threadsRenderMs = performance.now() - startedAt;
    pushPerfSample('render_commit_threads_ms', threadsRenderMs);
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'transcript')) {
    const restoreTranscriptViewport = captureTranscriptViewportForRender(stickTranscript);
    const startedAt = performance.now();
    renderTranscript();
    measureRenderedTranscriptHeights();
    restoreTranscriptViewport();
    transcriptRenderMs = performance.now() - startedAt;
    pushPerfSample('render_commit_transcript_ms', transcriptRenderMs);
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'transcript')) {
    syncAssistantMetaPanels();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'composer') || shouldRenderRegion(normalizedDirtyFlags, 'transcript')) {
    syncPromptHeight();
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'transcript') || state.forceTranscriptScroll) {
    syncTranscriptScroll(stickTranscript);
  }
  state.forceTranscriptScroll = false;

  const renderCommitMs = performance.now() - renderStartAt;
  pushPerfSample('render_commit_ms', renderCommitMs);
  if (renderCommitMs > 16) {
    incrementPerfCounter('frame_over_budget_count');
  }
  if (renderCommitMs > 50) {
    incrementPerfCounter('long_commit_count');
  }
  if (state.perf.pendingEventPaintAts.length) {
    const firstEventAt = state.perf.pendingEventPaintAts[0];
    pushPerfSample('event_to_paint_ms', performance.now() - firstEventAt);
    state.perf.pendingEventPaintAts = [];
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'threads')) {
    const threadListMark = consumePerfMark('threadList');
    if (threadListMark?.at) {
      pushPerfSample('thread_list_load_ms', performance.now() - threadListMark.at);
    }
  }
  if (shouldRenderRegion(normalizedDirtyFlags, 'transcript')) {
    const previewMark = state.perf.marks.threadOpenPreview;
    if (previewMark?.at && previewMark.threadId === state.selectedThreadId && !state.threadLoadingId) {
      pushPerfSample('thread_open_preview_ms', performance.now() - previewMark.at);
      state.perf.marks.threadOpenPreview = null;
    }
    const fullMark = state.perf.marks.threadOpenFull;
    if (
      fullMark?.at &&
      fullMark.threadId === state.selectedThreadId &&
      state.selectedThreadHistoryMode === 'full' &&
      !state.selectedThreadHistoryLoading
    ) {
      pushPerfSample('thread_open_full_ms', performance.now() - fullMark.at);
      state.perf.marks.threadOpenFull = null;
    }
  }
  state.perf.lastRender = {
    at: Date.now(),
    reason,
    dirtyFlags: normalizedDirtyFlags,
    render_commit_ms: Number(renderCommitMs.toFixed(2)),
    render_commit_transcript_ms: Number(transcriptRenderMs.toFixed(2)),
    render_commit_threads_ms: Number(threadsRenderMs.toFixed(2)),
  };

  if (hasActiveThread && !previewMode) {
    const gitKey = getGitContextKey();
    if (gitKey && !state.gitContextByCwd[gitKey] && !state.gitContextLoadingByCwd[gitKey]) {
      ensureSelectedGitContextLoaded().catch((error) => appendLog(`git state failed: ${error.message}`));
    }
  }
}

function syncAssistantMetaPanels() {
  const scrollers = els['transcript-list']?.querySelectorAll(
    '.assistant-activity-scroll[data-autoscroll="bottom"], .assistant-plan-scroll[data-autoscroll="bottom"]'
  );
  if (!scrollers?.length) {
    return;
  }
  for (const node of scrollers) {
    node.scrollTop = node.scrollHeight;
  }
}

function sessionStatus() {
  if (previewMode) {
    return 'preview';
  }
  const selectedDevice = getSelectedDevice();
  if (state.remoteSessionId && state.selectedThreadId) {
    return 'thread ready';
  }
  if (state.remoteSessionId) {
    return 'session open';
  }
  if (selectedDevice && !selectedDevice.online) {
    return 'desktop offline';
  }
  if (state.mobileToken) {
    return 'signed in';
  }
  return 'idle';
}

function closeComposerContextMenu() {
  state.composerContextMenuOpen = false;
}

const pendingNextTurnModeScopeId = '__new__';

function normalizeCollaborationModeName(mode) {
  return String(mode || '').toLowerCase() === 'plan' ? 'plan' : 'default';
}

function resolveNextTurnModeScopeId(threadId = state.selectedThreadId) {
  return threadId || pendingNextTurnModeScopeId;
}

function getThreadCollaborationMode(threadId = state.selectedThreadId) {
  const thread =
    (threadId && threadId === state.selectedThreadId ? state.selectedThread : null) ||
    getCachedThread(threadId) ||
    state.allThreads.find((entry) => entry.id === threadId) ||
    null;
  return normalizeCollaborationModeName(thread?.latestCollaborationMode?.mode);
}

function getCurrentNextTurnMode(threadId = state.selectedThreadId) {
  if (state.planModeSticky) {
    return 'plan';
  }
  const scopeId = resolveNextTurnModeScopeId(threadId);
  if (Object.prototype.hasOwnProperty.call(state.nextTurnModeByThreadId, scopeId)) {
    return normalizeCollaborationModeName(state.nextTurnModeByThreadId[scopeId]);
  }
  return getThreadCollaborationMode(threadId);
}

function getCurrentPlanModeEnabled(threadId = state.selectedThreadId) {
  return getCurrentNextTurnMode(threadId) === 'plan';
}

function setCurrentNextTurnMode(mode, threadId = state.selectedThreadId) {
  const scopeId = resolveNextTurnModeScopeId(threadId);
  const normalizedMode = normalizeCollaborationModeName(mode);
  const persistedMode = getThreadCollaborationMode(threadId);
  if (normalizedMode === persistedMode) {
    if (!Object.prototype.hasOwnProperty.call(state.nextTurnModeByThreadId, scopeId)) {
      return;
    }
    const nextModes = { ...state.nextTurnModeByThreadId };
    delete nextModes[scopeId];
    state.nextTurnModeByThreadId = nextModes;
    return;
  }
  state.nextTurnModeByThreadId = {
    ...state.nextTurnModeByThreadId,
    [scopeId]: normalizedMode,
  };
}

function setCurrentPlanModeEnabled(enabled, threadId = state.selectedThreadId) {
  state.planModeSticky = Boolean(enabled);
  setCurrentNextTurnMode(state.planModeSticky ? 'plan' : 'default', threadId);
  persistState();
}

function movePendingNextTurnMode(threadId) {
  if (!threadId || !state.nextTurnModeByThreadId[pendingNextTurnModeScopeId]) {
    return;
  }
  const nextModes = { ...state.nextTurnModeByThreadId };
  nextModes[threadId] = nextModes[pendingNextTurnModeScopeId];
  delete nextModes[pendingNextTurnModeScopeId];
  state.nextTurnModeByThreadId = nextModes;
}

function toggleComposerContextMenu(force) {
  state.composerContextMenuOpen =
    typeof force === 'boolean' ? force : !state.composerContextMenuOpen;
  render();
}

function renderComposerContextMenu() {
  const menu = els['composer-context-menu'];
  const toggle = els['composer-plan-toggle'];
  const attachButton = els['composer-attach-files-button'];
  const buttons = [els['composer-attach-button'], els['composer-mobile-attach-button']].filter(Boolean);
  if (!menu || !toggle || !attachButton || !buttons.length) {
    return;
  }

  const planModeEnabled = getCurrentPlanModeEnabled();
  menu.classList.toggle('hidden', !state.composerContextMenuOpen);
  toggle.checked = planModeEnabled;
  attachButton.disabled = state.threadActionBusy;
  for (const button of buttons) {
    button.classList.toggle('active', planModeEnabled);
    button.dataset.planMode = planModeEnabled ? 'on' : 'off';
    button.setAttribute('aria-expanded', state.composerContextMenuOpen ? 'true' : 'false');
    button.title = planModeEnabled ? 'Add files and more (plan mode on)' : 'Add files and more';
  }
}

function getSelectedCollaborationModeSettings(threadId = state.selectedThreadId) {
  const thread =
    (threadId && threadId === state.selectedThreadId ? state.selectedThread : null) ||
    getCachedThread(threadId) ||
    state.allThreads.find((entry) => entry.id === threadId) ||
    null;
  const fallbackSettings =
    thread?.latestCollaborationMode && typeof thread.latestCollaborationMode.settings === 'object'
      ? thread.latestCollaborationMode.settings
      : {};
  const modelRecord = getSelectedModelRecord() || pickDefaultModel(state.availableModels);
  const model = state.selectedModel || modelRecord?.model || fallbackSettings.model || '';
  const reasoningEffort =
    state.selectedReasoningEffort ||
    modelRecord?.defaultReasoningEffort ||
    fallbackSettings.reasoning_effort ||
    null;
  return {
    model: model || null,
    reasoning_effort: reasoningEffort || null,
    developer_instructions: null,
  };
}

function buildSelectedCollaborationMode(nextTurnMode = getCurrentNextTurnMode(), threadId = state.selectedThreadId) {
  const mode = normalizeCollaborationModeName(nextTurnMode);
  const settings = getSelectedCollaborationModeSettings(threadId);
  if (!settings.model) {
    return null;
  }
  return {
    mode,
    settings,
  };
}

function syncThreadCollaborationMode(threadId, nextTurnMode) {
  if (!threadId) {
    return;
  }
  const collaborationMode = buildSelectedCollaborationMode(nextTurnMode, threadId);
  if (!collaborationMode) {
    return;
  }
  const applyMode = (thread) =>
    thread?.id === threadId ? { ...thread, latestCollaborationMode: collaborationMode } : thread;
  if (state.selectedThread?.id === threadId) {
    state.selectedThread = applyMode(state.selectedThread);
  }
  if (state.threadCache.has(threadId)) {
    const cachedThread = state.threadCache.get(threadId);
    state.threadCache.set(threadId, applyMode(cachedThread));
  }
  state.allThreads = state.allThreads.map((thread) => applyMode(thread));
  state.archivedThreads = state.archivedThreads.map((thread) => applyMode(thread));
  setCurrentNextTurnMode(collaborationMode.mode, threadId);
}

function renderModelControls() {
  const modelRecord = getSelectedModelRecord();
  const modelOptions = state.availableModels.length
    ? state.availableModels
    : previewMode
      ? previewModelCatalog
      : [];
  const effortOptions = modelRecord?.supportedReasoningEfforts || [];
  const modelSelect = els['model-select'];
  const effortSelect = els['effort-select'];
  const modelChip = els['model-chip'] || null;
  const effortChip = els['effort-chip'] || null;

  if (!modelSelect || !effortSelect) {
    return;
  }

  const selectedModelLabel = formatModelLabel(
    modelRecord?.displayName || modelRecord?.model || state.selectedModel || ''
  );
  const selectedEffortLabel = formatEffortLabel(state.selectedReasoningEffort || '');

  modelSelect.innerHTML = modelOptions.length
    ? modelOptions
        .map((entry) => {
          const value = escapeHtml(entry.model || entry.id || '');
          const label = escapeHtml(
            formatModelLabel(entry.displayName || entry.model || entry.id || '')
          );
          return `<option value="${value}">${label}</option>`;
        })
        .join('')
    : state.selectedModel
      ? `<option value="${escapeHtml(state.selectedModel)}">${escapeHtml(selectedModelLabel)}</option>`
      : '<option value="">Model</option>';

  if (!modelOptions.length) {
    modelSelect.value = state.selectedModel || '';
  } else if (state.selectedModel && modelOptions.some((entry) => entry.model === state.selectedModel)) {
    modelSelect.value = state.selectedModel;
  } else {
    const fallback = pickDefaultModel(modelOptions);
    state.selectedModel = fallback?.model || '';
    modelSelect.value = state.selectedModel;
  }

  effortSelect.innerHTML = effortOptions.length
    ? effortOptions
        .map((entry) => {
          const value = escapeHtml(entry.reasoningEffort);
          const label = escapeHtml(formatEffortLabel(entry.reasoningEffort));
          return `<option value="${value}">${label}</option>`;
        })
        .join('')
    : state.selectedReasoningEffort
      ? `<option value="${escapeHtml(state.selectedReasoningEffort)}">${escapeHtml(selectedEffortLabel)}</option>`
      : '<option value="">Reasoning</option>';

  if (!effortOptions.length) {
    effortSelect.value = state.selectedReasoningEffort || '';
  } else if (state.selectedReasoningEffort && effortOptions.some((entry) => entry.reasoningEffort === state.selectedReasoningEffort)) {
    effortSelect.value = state.selectedReasoningEffort;
  } else {
    state.selectedReasoningEffort = modelRecord?.defaultReasoningEffort || effortOptions[0]?.reasoningEffort || '';
    effortSelect.value = state.selectedReasoningEffort;
  }

  modelSelect.disabled = !modelOptions.length;
  effortSelect.disabled = !effortOptions.length;
  if (els['permission-select']) {
    els['permission-select'].value = permissionPresetFromPolicies(state.approvalPolicy, state.sandboxPolicy);
  }
  if (els['approval-select']) {
    els['approval-select'].value = state.approvalPolicy;
  }
  if (els['sandbox-select']) {
    els['sandbox-select'].value = state.sandboxPolicy;
  }

  if (modelChip) {
    modelChip.textContent = modelRecord?.displayName || modelRecord?.model || 'Model default';
    modelChip.classList.toggle('muted', !modelRecord);
  }
  if (effortChip) {
    effortChip.textContent = effortOptions.length && state.selectedReasoningEffort ? formatEffortLabel(state.selectedReasoningEffort) : 'Reasoning';
    effortChip.classList.toggle('muted', !effortOptions.length || !state.selectedReasoningEffort);
  }
}

function getSelectedThreadForChangeSummary() {
  if (!state.selectedThreadId) {
    return state.selectedThread || null;
  }
  return getCachedThread(state.selectedThreadId) || state.selectedThread || null;
}

function createEmptyDiffSummary() {
  return {
    linesAdded: 0,
    linesDeleted: 0,
    fileCount: 0,
    files: [],
  };
}

function canLoadThreadGitDiff(thread) {
  return Boolean(thread?.cwd && !previewMode && state.remoteSessionId);
}

function getCachedGitDiffForThread(thread) {
  if (!thread?.cwd) {
    return null;
  }
  return state.gitDiffByCwd[getGitContextKey(thread.cwd)] || null;
}

function isGitDiffLoadingForThread(thread) {
  if (!thread?.cwd) {
    return false;
  }
  return Boolean(state.gitDiffLoadingByCwd[getGitContextKey(thread.cwd)]);
}

function formatDiffCount(value) {
  return Math.max(0, Number(value) || 0).toLocaleString('en-US');
}

function renderThreadChangeSummary() {
  const shell = els['thread-change-summary-shell'];
  const button = els['thread-change-summary-button'];
  const mobileButton = els['mobile-open-diff-button'];
  if (!shell || !button) {
    return;
  }

  const thread = getSelectedThreadForChangeSummary();
  const summary = getThreadAggregateChangeSummary(thread);
  const gitDiff = getCachedGitDiffForThread(thread);
  const hasDiffEntryPoint = Boolean(
    thread?.id && (summary || gitDiff?.summary || gitDiff?.entries?.length || canLoadThreadGitDiff(thread))
  );
  if (!hasDiffEntryPoint) {
    shell.classList.add('hidden');
    button.innerHTML = '';
    button.setAttribute('aria-expanded', 'false');
    button.classList.remove('active');
    if (mobileButton) {
      mobileButton.classList.add('hidden');
      setMobileActionLabel(mobileButton, 'Thread diff');
    }
    if (state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread') {
      closeThreadDiffPanel();
    }
    return;
  }

  const visibleSummary = summary || gitDiff?.summary || createEmptyDiffSummary();
  shell.classList.remove('hidden');
  if (visibleSummary.linesAdded || visibleSummary.linesDeleted) {
    const formattedAdded = formatDiffCount(visibleSummary.linesAdded);
    const formattedDeleted = formatDiffCount(visibleSummary.linesDeleted);
    button.innerHTML = `
      <span class="toolbar-change-button-icon" aria-hidden="true"></span>
      <span class="thread-change-added">+${formattedAdded}</span>
      <span class="thread-change-deleted">${formattedDeleted}</span>
    `;
    button.title = `Thread diff: +${formattedAdded} -${formattedDeleted}`;
    button.setAttribute('aria-label', `Open thread diff, ${formattedAdded} lines added and ${formattedDeleted} lines deleted`);
    if (mobileButton) {
      mobileButton.classList.remove('hidden');
      setMobileActionLabel(mobileButton, `Thread diff +${formattedAdded} -${formattedDeleted}`);
      mobileButton.setAttribute(
        'aria-pressed',
        String(Boolean(state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread'))
      );
    }
  } else {
    button.innerHTML = `
      <span class="toolbar-change-button-icon" aria-hidden="true"></span>
      <span class="toolbar-change-button-label">Diff</span>
    `;
    button.title = 'Open thread diff';
    button.setAttribute('aria-label', 'Open thread diff');
    if (mobileButton) {
      mobileButton.classList.remove('hidden');
      setMobileActionLabel(mobileButton, isGitDiffLoadingForThread(thread) ? 'Thread diff loading…' : 'Thread diff');
      mobileButton.setAttribute(
        'aria-pressed',
        String(Boolean(state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread'))
      );
    }
  }
  button.setAttribute(
    'aria-expanded',
    String(Boolean(state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread'))
  );
  button.classList.toggle('active', Boolean(state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread'));
}

function renderThreadDiffPanel() {
  const panel = els['thread-diff-panel'];
  const backdrop = els['thread-diff-panel-backdrop'];
  if (!panel || !backdrop) {
    return;
  }

  const thread = getSelectedThreadForChangeSummary();
  const model = state.threadDiffPanelOpen
    ? getThreadDiffPanelModel(thread, {
        scope: state.threadDiffPanelScope,
        turnId: state.threadDiffPanelTurnId,
        itemId: state.threadDiffPanelItemId,
      })
    : null;
  const open = Boolean(state.threadDiffPanelOpen && model);

  document.body.dataset.threadDiffPanel = open ? 'open' : 'closed';
  panel.classList.toggle('hidden', !open);
  backdrop.classList.toggle('hidden', !open);

  if (!open || !model) {
    panel.textContent = '';
    if (state.threadDiffPanelOpen) {
      state.threadDiffPanelOpen = false;
      state.threadDiffPanelScope = 'thread';
      state.threadDiffPanelTurnId = '';
      state.threadDiffPanelItemId = '';
      renderThreadChangeSummary();
    }
    return;
  }

  panel.textContent = '';

  const header = document.createElement('div');
  header.className = 'thread-diff-panel-header';

  const copy = document.createElement('div');
  copy.className = 'thread-diff-panel-copy';

  const kicker = document.createElement('div');
  kicker.className = 'thread-diff-panel-kicker';
  kicker.textContent = model.kicker;

  const title = document.createElement('div');
  title.className = 'thread-diff-panel-title';
  title.textContent = model.title;

  const meta = document.createElement('div');
  meta.className = 'thread-diff-panel-meta';
  meta.textContent = model.meta;

  const total = document.createElement('div');
  total.className = 'thread-diff-panel-total';
  total.innerHTML = `<span class="thread-change-added">+${formatDiffCount(model.summary.linesAdded)}</span><span class="thread-change-deleted">-${formatDiffCount(model.summary.linesDeleted)}</span>`;

  copy.appendChild(kicker);
  copy.appendChild(title);
  copy.appendChild(meta);
  copy.appendChild(total);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'thread-diff-close-button';
  closeButton.setAttribute('aria-label', 'Close thread diff');
  closeButton.innerHTML = '×';
  closeButton.addEventListener('click', () => {
    closeThreadDiffPanel();
  });

  header.appendChild(copy);
  header.appendChild(closeButton);
  panel.appendChild(header);

  if (!model.entries.length) {
    const empty = document.createElement('div');
    empty.className = 'thread-diff-empty';
    empty.textContent = model.emptyMessage;
    panel.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'thread-diff-list';
  for (const entry of model.entries) {
    const card = document.createElement('section');
    card.className = 'thread-diff-card';

    const cardHeader = document.createElement('div');
    cardHeader.className = 'thread-diff-card-header';

    const heading = document.createElement('div');
    heading.className = 'thread-diff-card-heading';

    const path = document.createElement('div');
    path.className = 'thread-diff-card-path';
    path.textContent = entry.path || 'unknown file';

    const context = document.createElement('div');
    context.className = 'thread-diff-card-context';
    context.textContent = entry.contextLabel;

    heading.appendChild(path);
    heading.appendChild(context);

    const diff = document.createElement('div');
    diff.className = 'thread-diff-card-stats';
    diff.innerHTML = `<span class="thread-change-added">+${formatDiffCount(entry.linesAdded)}</span><span class="thread-change-deleted">-${formatDiffCount(entry.linesDeleted)}</span>`;

    cardHeader.appendChild(heading);
    cardHeader.appendChild(diff);
    card.appendChild(cardHeader);

    if (entry.patchText) {
      const code = document.createElement('pre');
      code.className = 'thread-diff-code';
      code.textContent = entry.patchText;
      card.appendChild(code);
    } else {
      const fallback = document.createElement('div');
      fallback.className = 'thread-diff-empty';
      fallback.textContent = model.patchPending
        ? 'Loading patch text for this file…'
        : 'Patch text is not available for this change in this replay yet.';
      card.appendChild(fallback);
    }

    list.appendChild(card);
  }

  panel.appendChild(list);
}

function getComposerDraftText() {
  return (els['prompt-input']?.value || '').trim();
}

function formatBytes(value) {
  const size = Number(value) || 0;
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(size >= 10 * 1024 ? 0 : 1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(size >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

function truncateComposerAttachmentText(value, maxChars = maxComposerAttachmentPreviewChars) {
  const text = String(value || '');
  if (text.length <= maxChars) {
    return text;
  }
  return `${text.slice(0, maxChars)}\n...`;
}

function renderComposerAttachments() {
  const container = els['composer-attachments'];
  if (!container) {
    return;
  }

  container.textContent = '';
  if (!state.composerAttachments.length) {
    container.className = 'composer-attachments hidden';
    return;
  }

  for (const attachment of state.composerAttachments) {
    const card = document.createElement('div');
    card.className = `composer-attachment-pill${attachment.kind === 'image' ? ' image' : ''}`;
    card.title = [attachment.name, attachment.type, attachment.note].filter(Boolean).join('\n');

    const lead = document.createElement('span');
    lead.className = 'composer-attachment-pill-lead';
    if (attachment.previewUrl) {
      const image = document.createElement('img');
      image.className = 'composer-attachment-pill-thumb';
      image.src = attachment.previewUrl;
      image.alt = attachment.name || 'Attachment';
      image.loading = 'lazy';
      lead.appendChild(image);
    } else {
      lead.innerHTML = renderUiIcon('composer-attach');
    }

    const title = document.createElement('span');
    title.className = 'composer-attachment-pill-name';
    title.textContent = getAttachmentDisplayName(attachment);
    title.title = attachment.name || attachment.note || getAttachmentDisplayName(attachment);

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'composer-attachment-pill-remove';
    removeButton.setAttribute('aria-label', `Remove ${attachment.name || 'attachment'}`);
    removeButton.title = `Remove ${attachment.name || 'attachment'}`;
    removeButton.textContent = '×';
    removeButton.disabled = state.threadActionBusy;
    removeButton.addEventListener('click', () => {
      removeComposerAttachment(attachment.id);
    });

    card.appendChild(lead);
    card.appendChild(title);
    card.appendChild(removeButton);
    container.appendChild(card);
  }

  container.className = 'composer-attachments';
}

function openComposerAttachmentPicker() {
  const input = els['composer-attachment-input'];
  if (!input || input.disabled) {
    return;
  }
  closeComposerContextMenu();
  render();
  input.click();
}

async function handleComposerAttachmentSelection(event) {
  const input = event?.target;
  const files = Array.from(input?.files || []);
  if (!files.length) {
    return;
  }
  await handleComposerAttachmentFiles(files);
  clearComposerAttachmentPicker();
}

async function handleComposerAttachmentFiles(files) {
  const nextAttachments = [];
  for (const file of files) {
    const attachment = await buildComposerAttachment(file);
    if (attachment) {
      nextAttachments.push(attachment);
    }
  }
  if (!nextAttachments.length) {
    return;
  }
  state.composerAttachments = [...state.composerAttachments, ...nextAttachments];
  render();
}

function clearComposerAttachmentPicker() {
  if (els['composer-attachment-input']) {
    els['composer-attachment-input'].value = '';
  }
}

function removeComposerAttachment(attachmentId) {
  state.composerAttachments = state.composerAttachments.filter((attachment) => attachment.id !== attachmentId);
  render();
}

function buildComposerAttachmentId() {
  return `attachment-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

async function buildComposerAttachment(file) {
  if (!file) {
    return null;
  }
  if (file.size > maxComposerAttachmentBytes) {
    appendLog(`skipped ${file.name}: file is larger than ${formatBytes(maxComposerAttachmentBytes)}`);
    return null;
  }

  const type = String(file.type || '').trim();
  const lowerName = String(file.name || '').toLowerCase();
  const isImage = type.startsWith('image/');
  const isText =
    type.startsWith('text/') ||
    /(json|xml|yaml|yml|javascript|typescript|markdown|csv)/.test(type) ||
    /\.(md|txt|json|ya?ml|xml|csv|js|ts|tsx|jsx|css|html|sh|py|rs|go|java|kt|swift|c|cc|cpp|h|hpp)$/i.test(lowerName);

  if (isImage) {
    const dataUrl = await readFileAsDataUrl(file);
    return {
      id: buildComposerAttachmentId(),
      name: file.name,
      size: file.size,
      type,
      kind: 'image',
      previewUrl: dataUrl,
      dataUrl,
      note: 'Will be sent as a real image input in the next turn.',
    };
  }

  if (isText) {
    const text = await readFileAsText(file);
    const normalized = text.replace(/\r\n?/g, '\n');
    const excerpt = normalized.slice(0, maxComposerAttachmentExcerptChars);
    const truncated = normalized.length > excerpt.length;
    return {
      id: buildComposerAttachmentId(),
      name: file.name,
      size: file.size,
      type,
      kind: 'text',
      textContent: excerpt,
      textTruncated: truncated,
      previewText: truncateComposerAttachmentText(excerpt),
      note: truncated
        ? 'Will inline the first part of this file so the turn stays readable.'
        : 'Will inline this file into the next turn.',
    };
  }

  return {
    id: buildComposerAttachmentId(),
    name: file.name,
    size: file.size,
    type,
    kind: 'binary',
    note: 'Only the file name and metadata will be sent for this file type right now.',
  };
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error(`failed to read ${file.name}`));
    reader.readAsText(file);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error(`failed to preview ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatComposerAttachmentKindLabel(kind) {
  switch (kind) {
    case 'text':
      return 'Text';
    case 'image':
      return 'Image';
    default:
      return 'File';
  }
}

function getAttachmentDisplayName(attachment, maxChars = 28) {
  const name = String(attachment?.name || '').trim() || defaultAttachmentName(attachment?.kind);
  if (name.length <= maxChars) {
    return name;
  }
  const extensionIndex = name.lastIndexOf('.');
  const hasExtension = extensionIndex > 0 && extensionIndex < name.length - 1;
  if (!hasExtension) {
    return `${name.slice(0, Math.max(0, maxChars - 1))}…`;
  }
  const extension = name.slice(extensionIndex, Math.min(name.length, extensionIndex + 8));
  const base = name.slice(0, extensionIndex);
  const available = Math.max(6, maxChars - extension.length - 1);
  const head = Math.max(3, Math.ceil(available * 0.65));
  const tail = Math.max(2, available - head);
  return `${base.slice(0, head)}…${base.slice(-tail)}${extension}`;
}

function defaultAttachmentName(kind) {
  return kind === 'image' ? 'image' : 'file';
}

function attachmentSourceKeys(attachment) {
  const keys = [];
  const previewUrl = String(attachment?.previewUrl || attachment?.dataUrl || '').trim();
  const note = String(attachment?.note || '').trim();
  if (attachment?.kind === 'image' && previewUrl) {
    keys.push(`image:${previewUrl}`);
  }
  if (attachment?.kind === 'image' && note.startsWith('/')) {
    keys.push(`localImage:${note}`);
  }
  return keys;
}

function rememberAttachmentMetadata(attachments) {
  for (const attachment of Array.isArray(attachments) ? attachments : []) {
    for (const key of attachmentSourceKeys(attachment)) {
      state.attachmentMetadataBySource.set(key, {
        name: String(attachment?.name || '').trim(),
        size: Number(attachment?.size) || 0,
        type: String(attachment?.type || '').trim(),
        kind: attachment?.kind || '',
      });
    }
  }
}

function getRememberedAttachmentMetadata(kind, source) {
  const normalizedSource = String(source || '').trim();
  if (!normalizedSource) {
    return null;
  }
  return state.attachmentMetadataBySource.get(`${kind}:${normalizedSource}`) || null;
}

function formatAttachmentTypeLabel(type) {
  const normalized = String(type || '').trim().toLowerCase();
  if (!normalized) {
    return '';
  }
  const subtype = normalized.split('/')[1] || normalized.split('/')[0] || normalized;
  return subtype.replace(/^x-/, '').replace(/\+/g, ' ').toUpperCase();
}

function buildAttachmentMetaLabel(attachment) {
  const parts = [];
  const kindLabel = formatComposerAttachmentKindLabel(attachment?.kind);
  if (kindLabel) {
    parts.push(kindLabel);
  }
  const typeLabel = formatAttachmentTypeLabel(attachment?.type);
  if (typeLabel) {
    parts.push(typeLabel);
  }
  const size = Number(attachment?.size) || 0;
  if (size > 0) {
    parts.push(formatBytes(size));
  }
  return parts.join(' · ');
}

function buildTranscriptAttachment(attachment) {
  return {
    id: attachment.id,
    kind: attachment.kind,
    name: String(attachment.name || '').trim() || defaultAttachmentName(attachment.kind),
    size: Number(attachment.size) || 0,
    type: String(attachment.type || '').trim(),
    previewUrl: attachment.kind === 'image' ? attachment.previewUrl || attachment.dataUrl || '' : '',
    note: '',
  };
}

function cloneComposerAttachment(attachment) {
  return attachment ? { ...attachment } : attachment;
}

function cloneComposerAttachments(attachments) {
  return Array.isArray(attachments) ? attachments.map((attachment) => cloneComposerAttachment(attachment)) : [];
}

function buildAttachmentDisplayLabel(attachments) {
  if (!attachments.length) {
    return '';
  }
  if (attachments.length === 1) {
    return `Attached 1 item: ${attachments[0].name}`;
  }
  return `Attached ${attachments.length} items: ${attachments.map((attachment) => attachment.name).join(', ')}`;
}

function buildPromptDisplayText(prompt, attachments = []) {
  const basePrompt = String(prompt || '').trim();
  if (!attachments.length) {
    return basePrompt;
  }

  const lines = [];
  if (basePrompt) {
    lines.push(basePrompt, '');
  }
  lines.push(buildAttachmentDisplayLabel(attachments));
  return lines.join('\n').trim();
}

function buildTurnInputFromComposer(prompt, attachments = []) {
  const basePrompt = String(prompt || '').trim();
  const textSections = [];
  const imageInputs = [];

  if (basePrompt) {
    textSections.push(basePrompt);
  }

  for (const attachment of attachments) {
    if (attachment.kind === 'image' && attachment.dataUrl) {
      imageInputs.push({
        type: 'image',
        url: attachment.dataUrl,
      });
      continue;
    }
    if (attachment.kind === 'text' && attachment.textContent) {
      textSections.push(
        [
          `Attached text file: ${attachment.name} (${formatBytes(attachment.size)}${attachment.type ? `, ${attachment.type}` : ''})`,
          '```text',
          attachment.textContent,
          attachment.textTruncated ? '[truncated before send]' : '',
          '```',
        ]
          .filter(Boolean)
          .join('\n')
      );
      continue;
    }
    textSections.push(
      `Attached file: ${attachment.name} (${formatBytes(attachment.size)}${attachment.type ? `, ${attachment.type}` : ''}).`
    );
  }

  const input = [];
  const combinedText = textSections.join('\n\n').trim();
  if (combinedText) {
    input.push({
      type: 'text',
      text: combinedText,
      text_elements: [],
    });
  }
  input.push(...imageInputs);

  return {
    input,
    displayText: buildPromptDisplayText(basePrompt, attachments),
    logLabel: basePrompt || buildAttachmentDisplayLabel(attachments) || '',
  };
}

function getQueuedComposerMessages(threadId = state.selectedThreadId) {
  if (!threadId) {
    return [];
  }
  return state.queuedComposerMessages.filter((entry) => entry.threadId === threadId);
}

function markThreadOptimisticallyRunning(threadId) {
  if (!threadId) {
    return;
  }
  state.optimisticRunningThreadIds.add(threadId);
}

function clearThreadOptimisticRunning(threadId) {
  if (!threadId) {
    return;
  }
  state.optimisticRunningThreadIds.delete(threadId);
}

function hasOptimisticRunningTurn(threadId = state.selectedThreadId) {
  if (!threadId) {
    return false;
  }
  return state.optimisticRunningThreadIds.has(threadId);
}

function hasPendingAssistantTurn() {
  const pendingItem = getPendingAssistantEntry();
  return Boolean(pendingItem && pendingItem.role === 'assistant' && (pendingItem.pending || pendingItem.thinking));
}

function enqueueComposerPrompt(prompt, attachments = []) {
  if (!state.selectedThreadId) {
    return null;
  }
  const message = {
    id: `queued-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    threadId: state.selectedThreadId,
    text: prompt,
    attachments: cloneComposerAttachments(attachments),
    displayText: buildPromptDisplayText(prompt, attachments),
    createdAt: Date.now(),
  };
  state.queuedComposerMessages = [...state.queuedComposerMessages, message];
  return message;
}

function removeQueuedComposerPrompt(messageId) {
  state.queuedComposerMessages = state.queuedComposerMessages.filter((entry) => entry.id !== messageId);
}

async function submitQueuedComposerPrompt(messageId) {
  const queuedMessage = getQueuedComposerMessages().find((entry) => entry.id === messageId);
  if (!queuedMessage) {
    return;
  }
  removeQueuedComposerPrompt(messageId);
  render();
  try {
    await sendPromptFromText(queuedMessage.text, {
      fromQueue: true,
      attachments: cloneComposerAttachments(queuedMessage.attachments),
    });
  } catch (error) {
    appendLog(`queued follow-up failed: ${error.message}`);
  }
}

function renderComposerQueuedList() {
  const container = els['composer-queued-list'];
  if (!container) {
    return;
  }

  container.textContent = '';
  const queuedMessages = getQueuedComposerMessages();
  if (!queuedMessages.length) {
    container.className = 'composer-queued-list hidden';
    return;
  }

  for (const message of queuedMessages) {
    const row = document.createElement('div');
    row.className = 'composer-queued-item';

    const copy = document.createElement('div');
    copy.className = 'composer-queued-copy';

    const label = document.createElement('div');
    label.className = 'composer-queued-label';
    label.textContent = 'Queued follow-up';

    const text = document.createElement('div');
    text.className = 'composer-queued-text';
    text.textContent = message.displayText || message.text;

    copy.appendChild(label);
    copy.appendChild(text);

    const actions = document.createElement('div');
    actions.className = 'composer-queued-actions';

    const steerButton = document.createElement('button');
    steerButton.type = 'button';
    steerButton.className = 'composer-queued-button primary';
    steerButton.textContent = 'Steer';
    steerButton.disabled = state.threadActionBusy;
    steerButton.title = 'Submit this queued follow-up without interrupting the current turn.';
    steerButton.addEventListener('click', () => {
      submitQueuedComposerPrompt(message.id).catch((error) =>
        appendLog(`queue steer failed: ${error.message}`)
      );
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'composer-queued-button';
    deleteButton.textContent = 'Delete';
    deleteButton.disabled = state.threadActionBusy;
    deleteButton.addEventListener('click', () => {
      removeQueuedComposerPrompt(message.id);
      render();
    });

    actions.appendChild(steerButton);
    actions.appendChild(deleteButton);
    row.appendChild(copy);
    row.appendChild(actions);
    container.appendChild(row);
  }

  container.className = 'composer-queued-list';
}

function getComposerUiState() {
  const hasActiveThread = Boolean(state.remoteSessionId && state.selectedThreadId);
  const runtime = getThreadRuntimeStatus(state.selectedThread);
  const approvalRequest = getLatestApprovalRequest();
  const staleApproval = isStaleApprovalThread(state.selectedThread, runtime);
  const staleTurn = isRecoverableStaleThread(state.selectedThread);
  const awaitingApproval = Boolean(approvalRequest);
  const awaitingResponse = isAwaitingResponseThread(runtime);
  const pendingAssistantTurn = hasPendingAssistantTurn();
  const optimisticRunningTurn = hasOptimisticRunningTurn();
  const runningThread = Boolean(
    getLatestPendingRemoteRequest() || isRunningThread(runtime) || pendingAssistantTurn || optimisticRunningTurn
  );
  const canInterrupt = Boolean(
    hasActiveThread &&
      !state.threadActionBusy &&
      !awaitingApproval &&
      !awaitingResponse &&
      runningThread
  );
  const draftText = getComposerDraftText();
  const hasDraft = Boolean(draftText || state.composerAttachments.length);
  const queuedMessages = getQueuedComposerMessages();

  return {
    hasActiveThread,
    runtime,
    approvalRequest,
    staleApproval,
    staleTurn,
    awaitingApproval,
    awaitingResponse,
    pendingAssistantTurn,
    optimisticRunningTurn,
    runningThread,
    canInterrupt,
    draftText,
    hasDraft,
    queuedCount: queuedMessages.length,
  };
}

function renderComposerState() {
  const promptInput = els['prompt-input'];
  const sendButton = els['send-button'];
  const modeHint = els['composer-mode-hint'];
  const composerShell = document.querySelector('.composer-shell');
  const composerInlineRow = document.querySelector('.composer-inline-row');
  const composerMeta = document.querySelector('.composer-meta');
  if (
    !promptInput ||
    !sendButton ||
    !modeHint ||
    !composerShell ||
    !composerInlineRow ||
    !composerMeta
  ) {
    return;
  }

  const {
    hasActiveThread,
    staleApproval,
    staleTurn,
    awaitingApproval,
    awaitingResponse,
    canInterrupt,
    hasDraft,
    queuedCount,
  } = getComposerUiState();
  const disabled = !hasActiveThread || state.threadActionBusy || awaitingApproval || awaitingResponse;
  promptInput.disabled = disabled;
  sendButton.disabled = !hasActiveThread || state.threadActionBusy || awaitingApproval || awaitingResponse;
  composerShell.dataset.mode = awaitingApproval
    ? 'approval'
    : awaitingResponse
      ? 'response'
      : staleTurn
        ? 'warning'
        : canInterrupt && !hasDraft
          ? 'running'
      : canInterrupt && hasDraft
        ? 'queue'
        : 'idle';
  composerInlineRow.classList.toggle('hidden', awaitingApproval || awaitingResponse);
  composerMeta.classList.toggle('hidden', awaitingApproval || awaitingResponse);
  updateComposerModeHint({
    hasActiveThread,
    awaitingApproval,
    awaitingResponse,
    staleApproval,
    staleTurn,
    canInterrupt,
    hasDraft,
    queuedCount,
  });

  if (awaitingApproval) {
    promptInput.placeholder = 'Approve, reject, or interrupt the current turn.';
    sendButton.dataset.mode = 'blocked';
    sendButton.setAttribute('aria-label', 'Blocked while approval is pending');
    sendButton.title = 'Blocked while approval is pending';
    updateSendButtonIcon('blocked');
    return;
  }

  if (staleApproval) {
    promptInput.placeholder = 'Approval state looks stale. Refresh or clear it below.';
    sendButton.dataset.mode = 'send';
    sendButton.setAttribute('aria-label', 'Send');
    sendButton.title = 'Send';
    updateSendButtonIcon('send');
    return;
  }

  if (staleTurn) {
    promptInput.placeholder = 'This thread has a stale turn. Recover it below or send to auto-settle first.';
    sendButton.dataset.mode = 'send';
    sendButton.setAttribute('aria-label', 'Send');
    sendButton.title = 'Send';
    updateSendButtonIcon('send');
    return;
  }

  if (awaitingResponse) {
    promptInput.placeholder = 'This thread is waiting on a desktop-side input request.';
    sendButton.dataset.mode = 'blocked';
    sendButton.setAttribute('aria-label', 'Blocked while input is pending');
    sendButton.title = 'Blocked while input is pending';
    updateSendButtonIcon('blocked');
    return;
  }

  if (canInterrupt && !hasDraft) {
    promptInput.placeholder = queuedCount
      ? 'Add another follow-up or stop the current turn…'
      : 'Add a follow-up or stop the current turn…';
    sendButton.dataset.mode = 'interrupt';
    sendButton.setAttribute('aria-label', 'Interrupt current turn');
    sendButton.title = 'Interrupt current turn';
    updateSendButtonIcon('interrupt');
    return;
  }

  if (canInterrupt && hasDraft) {
    if (state.followUpBehavior === 'steer') {
      promptInput.placeholder = 'Steer the current turn with this follow-up…';
      sendButton.dataset.mode = 'send';
      sendButton.setAttribute('aria-label', 'Steer current turn');
      sendButton.title = 'Steer current turn';
      updateSendButtonIcon('send');
    } else {
      promptInput.placeholder = 'Queue this follow-up above the composer…';
      sendButton.dataset.mode = 'queue';
      sendButton.setAttribute('aria-label', 'Queue follow-up');
      sendButton.title = 'Queue follow-up';
      updateSendButtonIcon('queue');
    }
    return;
  }

  promptInput.placeholder = 'Continue the thread...';
  sendButton.dataset.mode = 'send';
  sendButton.setAttribute('aria-label', 'Send');
  sendButton.title = 'Send';
  updateSendButtonIcon('send');
}

function updateComposerModeHint({
  hasActiveThread,
  awaitingApproval,
  awaitingResponse,
  staleApproval,
  staleTurn,
  canInterrupt,
  hasDraft,
  queuedCount,
}) {
  const modeHint = els['composer-mode-hint'];
  if (!modeHint) {
    return;
  }

  const lastRequest = state.lastTurnRequestMeta;
  const isSelectedThreadRequest =
    lastRequest?.threadId && state.selectedThreadId && lastRequest.threadId === state.selectedThreadId;
  const requestAgeMs = isSelectedThreadRequest ? Date.now() - Number(lastRequest.at || 0) : Number.POSITIVE_INFINITY;

  let text = '';
  let tone = '';
  const planModeEnabled = getCurrentPlanModeEnabled();
  if (!hasActiveThread || awaitingApproval || awaitingResponse || staleApproval || staleTurn) {
    text = '';
  } else if (queuedCount > 0) {
    text = `${queuedCount} queued follow-up${queuedCount === 1 ? '' : 's'}`;
    tone = 'steer';
  } else if (canInterrupt && hasDraft) {
    if (state.followUpBehavior === 'steer') {
      text = 'Current turn is still running; send steers it';
    } else {
      text = 'Current turn is still running; send queues a follow-up';
      tone = 'steer';
    }
  } else if (canInterrupt) {
    text = 'Current turn is still running; stop to interrupt';
  } else if (isSelectedThreadRequest && requestAgeMs <= 120000) {
    if (lastRequest.finalMethod === 'turn/steer') {
      text = 'Last send: steer';
      tone = 'steer';
    } else if (lastRequest.requestedMethod === 'turn/steer') {
      text = 'Last send: start (steer fallback)';
      tone = 'fallback';
    } else {
      text = 'Last send: start';
    }
    if (planModeEnabled) {
      text = `${text} · Plan mode is on`;
      tone = tone || 'plan';
    }
  } else if (planModeEnabled) {
    text = 'Plan mode is on';
    tone = 'plan';
  }

  modeHint.classList.toggle('hidden', !text);
  modeHint.textContent = text;
  if (tone) {
    modeHint.dataset.tone = tone;
  } else {
    delete modeHint.dataset.tone;
  }
}

function updateSendButtonIcon(mode) {
  const sendButton = els['send-button'];
  const icon = sendButton?.querySelector('.composer-send-icon');
  if (!sendButton || !icon) {
    return;
  }

  if (mode === 'interrupt') {
    icon.dataset.uiIcon = 'composer-stop';
    icon.innerHTML = renderUiIcon('composer-stop');
    return;
  }
  icon.dataset.uiIcon = 'composer-send';
  icon.innerHTML = renderUiIcon('composer-send');
}

function getSelectedModelRecord() {
  const modelOptions = state.availableModels.length
    ? state.availableModels
    : previewMode
      ? previewModelCatalog
      : [];
  if (!modelOptions.length) {
    return null;
  }
  return (
    modelOptions.find((entry) => entry.model === state.selectedModel) ||
    pickDefaultModel(modelOptions) ||
    modelOptions[0] ||
    null
  );
}

function pickDefaultModel(models) {
  return models.find((entry) => entry.isDefault) || models[0] || null;
}

function normalizeApprovalPolicy(value) {
  return value === 'never' ? 'never' : 'on-request';
}

function normalizeSandboxPolicy(value) {
  if (value === 'read-only' || value === 'danger-full-access') {
    return value;
  }
  return 'workspace-write';
}

function buildTurnSandboxPolicy(policy) {
  switch (normalizeSandboxPolicy(policy)) {
    case 'danger-full-access':
      return { type: 'dangerFullAccess' };
    case 'read-only':
      return { type: 'readOnly' };
    default:
      return { type: 'workspaceWrite' };
  }
}

function normalizePathValue(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function dirnamePath(value) {
  const normalized = normalizePathValue(value);
  if (!normalized || normalized === '/') {
    return '/';
  }
  const parts = normalized.split('/');
  parts.pop();
  if (!parts.length) {
    return '/';
  }
  return parts.join('/') || '/';
}

function getSelectedThreadCwd() {
  return normalizePathValue(state.selectedThread?.cwd || state.selectedProjectPath || '');
}

function getGitContextKey(cwd = getSelectedThreadCwd()) {
  return normalizePathValue(cwd);
}

function getSelectedGitContext() {
  const key = getGitContextKey();
  return key ? state.gitContextByCwd[key] || null : null;
}

async function runStandaloneCommand(command, { cwd = null, timeoutMs = 45000 } = {}) {
  if (!Array.isArray(command) || !command.length) {
    throw new Error('command is required');
  }
  const response = await sendRequest('command/exec', {
    command,
    cwd: cwd || null,
    timeoutMs,
    sandboxPolicy: buildTurnSandboxPolicy(state.sandboxPolicy),
  });
  const result = response?.payload?.result || null;
  if (!result) {
    throw new Error('command/exec returned no result');
  }
  if (Number(result.exitCode) !== 0) {
    const stderr = String(result.stderr || '').trim();
    const stdout = String(result.stdout || '').trim();
    throw new Error(stderr || stdout || `command failed with exit code ${result.exitCode}`);
  }
  return {
    stdout: String(result.stdout || ''),
    stderr: String(result.stderr || ''),
    exitCode: Number(result.exitCode) || 0,
  };
}

function isLegacyBwrapArgv0Error(error) {
  return String(error?.message || error || '').includes('bwrap: Unknown option --argv0');
}

function isSafeGitReadArgs(args) {
  if (!Array.isArray(args) || !args.length) {
    return false;
  }
  const joined = args.join(' ').trim();
  return (
    joined.startsWith('rev-parse ') ||
    joined === 'branch --show-current' ||
    joined.startsWith('for-each-ref ') ||
    joined.startsWith('worktree list ') ||
    joined.startsWith('status ') ||
    joined.startsWith('diff ')
  );
}

async function runGitCommandForContext(cwd, args, options = {}) {
  const normalizedCwd = normalizePathValue(cwd);
  if (!normalizedCwd) {
    throw new Error('thread workspace is missing');
  }
  const command = ['git', '-C', normalizedCwd, ...args];
  let result;
  try {
    result = await runStandaloneCommand(command, {
      cwd: normalizedCwd,
      timeoutMs: options.timeoutMs || 45000,
    });
  } catch (error) {
    if (!isSafeGitReadArgs(args) || !isLegacyBwrapArgv0Error(error)) {
      throw error;
    }
    // Older Linux runtimes can reject the workspace-write bubblewrap argv0 flag.
    result = await sendRequest('command/exec', {
      command,
      cwd: normalizedCwd,
      timeoutMs: options.timeoutMs || 45000,
      sandboxPolicy: { type: 'dangerFullAccess' },
    }).then((response) => {
      const payloadResult = response?.payload?.result || null;
      if (!payloadResult) {
        throw new Error('command/exec returned no result');
      }
      if (Number(payloadResult.exitCode) !== 0) {
        const stderr = String(payloadResult.stderr || '').trim();
        const stdout = String(payloadResult.stdout || '').trim();
        throw new Error(stderr || stdout || `command failed with exit code ${payloadResult.exitCode}`);
      }
      return {
        stdout: String(payloadResult.stdout || ''),
        stderr: String(payloadResult.stderr || ''),
        exitCode: Number(payloadResult.exitCode) || 0,
      };
    });
  }
  return result.stdout.trim();
}

function parseGitStatusSummary(output) {
  const summary = {
    clean: true,
    stagedCount: 0,
    unstagedCount: 0,
    untrackedCount: 0,
    totalCount: 0,
  };
  for (const line of String(output || '').split('\n')) {
    if (!line || line.startsWith('##')) {
      continue;
    }
    summary.totalCount += 1;
    summary.clean = false;
    if (line.startsWith('??')) {
      summary.untrackedCount += 1;
      continue;
    }
    if (line[0] && line[0] !== ' ') {
      summary.stagedCount += 1;
    }
    if (line[1] && line[1] !== ' ') {
      summary.unstagedCount += 1;
    }
  }
  return summary;
}

function parseWorktreeList(output, mainWorktreePath, cwd) {
  const blocks = String(output || '')
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean);
  const normalizedCwd = normalizePathValue(cwd);
  const normalizedMainWorktreePath = normalizePathValue(mainWorktreePath);
  return blocks
    .map((block) => {
      const entry = {
        path: '',
        head: '',
        branch: '',
        detached: false,
      };
      for (const line of block.split('\n')) {
        if (line.startsWith('worktree ')) {
          entry.path = normalizePathValue(line.slice('worktree '.length));
        } else if (line.startsWith('HEAD ')) {
          entry.head = line.slice('HEAD '.length).trim();
        } else if (line.startsWith('branch ')) {
          entry.branch = line.slice('branch '.length).replace(/^refs\/heads\//, '').trim();
        } else if (line.trim() === 'detached') {
          entry.detached = true;
        }
      }
      if (!entry.path) {
        return null;
      }
      return {
        ...entry,
        isMain: normalizePathValue(entry.path) === normalizedMainWorktreePath,
        isCurrent:
          normalizedCwd === normalizePathValue(entry.path) ||
          normalizedCwd.startsWith(`${normalizePathValue(entry.path)}/`),
        label: basenamePath(entry.path) || entry.path,
      };
    })
    .filter(Boolean);
}

function parseBranchList(output, currentBranch) {
  return String(output || '')
    .split('\n')
    .map((line) => {
      const [name, headMarker, upstream] = line.split('|');
      const normalizedName = String(name || '').trim();
      if (!normalizedName) {
        return null;
      }
      return {
        name: normalizedName,
        current: String(headMarker || '').trim() === '*' || normalizedName === currentBranch,
        upstream: String(upstream || '').trim(),
      };
    })
    .filter(Boolean);
}

function parseGitPathOutput(output) {
  const lines = String(output || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) {
    return '';
  }
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (line.startsWith('/') || line.startsWith('~')) {
      return line;
    }
  }
  return lines[lines.length - 1];
}

async function loadGitContext(cwd, { force = false } = {}) {
  const key = getGitContextKey(cwd);
  if (!key) {
    return null;
  }
  const cached = state.gitContextByCwd[key] || null;
  if (!force && cached && Date.now() - Number(cached.fetchedAt || 0) < 15000) {
    return cached;
  }
  if (state.gitContextLoadingByCwd[key]) {
    return state.gitContextLoadingByCwd[key];
  }

  state.gitContextLoadingByCwd[key] = (async () => {
    try {
      const currentWorktreeRoot = parseGitPathOutput(await runGitCommandForContext(key, ['rev-parse', '--show-toplevel']));
      const commonDir = parseGitPathOutput(
        await runGitCommandForContext(key, ['rev-parse', '--git-common-dir']).catch(() => '')
      );
      const mainWorktreePath = commonDir.endsWith('/.git') ? dirnamePath(commonDir) : currentWorktreeRoot;
      const currentBranch = await runGitCommandForContext(key, ['branch', '--show-current']).catch(() => '');
      const branchOutput = await runGitCommandForContext(key, [
        'for-each-ref',
        'refs/heads',
        '--format=%(refname:short)|%(HEAD)|%(upstream:short)',
      ]).catch(() => '');
      const worktreeOutput = await runGitCommandForContext(key, ['worktree', 'list', '--porcelain']).catch(() => '');
      const statusOutput = await runGitCommandForContext(key, ['status', '--porcelain=v1', '--branch']).catch(() => '');
      const context = {
        cwd: key,
        repoRoot: normalizePathValue(mainWorktreePath || currentWorktreeRoot),
        currentBranch: String(currentBranch || '').trim(),
        branches: parseBranchList(branchOutput, String(currentBranch || '').trim()),
        worktrees: parseWorktreeList(worktreeOutput, mainWorktreePath || currentWorktreeRoot, key),
        status: parseGitStatusSummary(statusOutput),
        fetchedAt: Date.now(),
      };
      state.gitContextByCwd = {
        ...state.gitContextByCwd,
        [key]: context,
      };
      return context;
    } catch (error) {
      const nextContext = {
        cwd: key,
        repoRoot: '',
        currentBranch: '',
        branches: [],
        worktrees: [],
        status: { clean: true, stagedCount: 0, unstagedCount: 0, untrackedCount: 0, totalCount: 0 },
        fetchedAt: Date.now(),
        error: error instanceof Error ? error.message : String(error),
      };
      state.gitContextByCwd = {
        ...state.gitContextByCwd,
        [key]: nextContext,
      };
      return nextContext;
    } finally {
      const nextLoading = { ...state.gitContextLoadingByCwd };
      delete nextLoading[key];
      state.gitContextLoadingByCwd = nextLoading;
    }
  })();

  return state.gitContextLoadingByCwd[key];
}

async function ensureSelectedGitContextLoaded({ force = false } = {}) {
  const cwd = getSelectedThreadCwd();
  if (!cwd || previewMode || !state.remoteSessionId) {
    return null;
  }
  const context = await loadGitContext(cwd, { force });
  render();
  return context;
}

function parseGitNumstatOutput(output) {
  const files = new Map();
  let totalAdded = 0;
  let totalDeleted = 0;
  for (const line of String(output || '').split('\n')) {
    if (!line.trim()) {
      continue;
    }
    const parts = line.split('\t');
    if (parts.length < 3) {
      continue;
    }
    const added = parts[0] === '-' ? 0 : Number(parts[0]) || 0;
    const deleted = parts[1] === '-' ? 0 : Number(parts[1]) || 0;
    const rawPath = parts.slice(2).join('\t').trim();
    const normalizedPath = normalizeGitNumstatPath(rawPath);
    if (!normalizedPath) {
      continue;
    }
    files.set(normalizedPath, {
      path: normalizedPath,
      oldPath: normalizedPath,
      newPath: normalizedPath,
      linesAdded: added,
      linesDeleted: deleted,
    });
    totalAdded += added;
    totalDeleted += deleted;
  }
  return {
    files,
    summary:
      files.size || totalAdded || totalDeleted
        ? {
            linesAdded: totalAdded,
            linesDeleted: totalDeleted,
            fileCount: files.size,
            files: Array.from(files.values()),
          }
        : null,
  };
}

function normalizeGitNumstatPath(value) {
  const text = String(value || '').trim();
  if (!text) {
    return '';
  }
  const renameMatch = text.match(/^\{(.+?) => (.+?)\}$/);
  if (renameMatch) {
    return renameMatch[2].trim();
  }
  const inlineRenameMatch = text.match(/^(.*)\{(.+?) => (.+?)\}(.*)$/);
  if (inlineRenameMatch) {
    return `${inlineRenameMatch[1]}${inlineRenameMatch[3]}${inlineRenameMatch[4]}`.trim();
  }
  const arrowParts = text.split(' => ');
  if (arrowParts.length > 1) {
    return arrowParts[arrowParts.length - 1].trim();
  }
  return text;
}

function buildGitDiffSummaryEntries(summary) {
  return Array.isArray(summary?.files)
    ? summary.files.map((file) => normalizePatchEntry(file)).filter(Boolean)
    : [];
}

function commitGitDiffCacheEntry(key, entry) {
  state.gitDiffByCwd = {
    ...state.gitDiffByCwd,
    [key]: entry,
  };
  const selectedThread = getSelectedThreadForChangeSummary();
  if (
    selectedThread?.cwd &&
    getGitContextKey(selectedThread.cwd) === key &&
    (state.threadDiffPanelOpen || getThreadAggregateChangeSummary(selectedThread))
  ) {
    renderThreadChangeSummary();
    renderThreadDiffPanel();
  }
}

function parseGitPatchEntries(output, numstatFiles = new Map()) {
  const text = String(output || '').trim();
  if (!text) {
    return [];
  }
  const normalized = text.replace(/\r\n?/g, '\n');
  const blocks = normalized
    .split(/^diff --git /m)
    .map((block, index) => (index === 0 ? block : `diff --git ${block}`))
    .filter((block) => block.trim());

  return blocks
    .map((block) => {
      const headerMatch = block.match(/^diff --git a\/(.+?) b\/(.+)$/m);
      const oldPathFromHeader = headerMatch?.[1] ? String(headerMatch[1]).trim() : '';
      const newPathFromHeader = headerMatch?.[2] ? String(headerMatch[2]).trim() : '';
      const oldPathMatch = block.match(/^---\s+(?:a\/(.+)|\/dev\/null)$/m);
      const newPathMatch = block.match(/^\+\+\+\s+(?:b\/(.+)|\/dev\/null)$/m);
      const oldPath = String(oldPathMatch?.[1] || oldPathFromHeader || '').trim();
      const newPath = String(newPathMatch?.[1] || newPathFromHeader || '').trim();
      const path = newPath || oldPath;
      if (!path) {
        return null;
      }
      const counts = numstatFiles.get(path) || null;
      return normalizePatchEntry({
        oldPath,
        newPath,
        path,
        linesAdded: counts?.linesAdded || 0,
        linesDeleted: counts?.linesDeleted || 0,
        patchText: block.trim(),
      });
    })
    .filter(Boolean);
}

async function loadGitDiffForContext(cwd, { force = false } = {}) {
  const key = getGitContextKey(cwd);
  if (!key) {
    return null;
  }
  const cached = state.gitDiffByCwd[key] || null;
  if (!force && cached && Date.now() - Number(cached.fetchedAt || 0) < 15000) {
    return cached;
  }
  if (state.gitDiffLoadingByCwd[key]) {
    return state.gitDiffLoadingByCwd[key];
  }

  state.gitDiffLoadingByCwd[key] = (async () => {
    const cachedContext = state.gitContextByCwd[key] || null;
    const contextPromise = loadGitContext(key, { force }).catch(() => cachedContext);

    let hasHead = true;
    try {
      await runGitCommandForContext(key, ['rev-parse', '--verify', 'HEAD']);
    } catch {
      hasHead = false;
    }

    const numstatArgs = hasHead ? ['diff', '--numstat', 'HEAD', '--'] : ['diff', '--numstat', '--'];
    const patchArgs = hasHead
      ? ['diff', '--patch', '--find-renames', 'HEAD', '--']
      : ['diff', '--patch', '--find-renames', '--'];

    const numstatOutput = await runGitCommandForContext(key, numstatArgs).catch(() => '');
    const numstat = parseGitNumstatOutput(numstatOutput);
    const numstatEntries = buildGitDiffSummaryEntries(numstat.summary);
    const partial = {
      cwd: key,
      repoRoot: cachedContext?.repoRoot || '',
      branch: cachedContext?.currentBranch || '',
      summary: numstat.summary,
      entries: numstatEntries,
      fetchedAt: Date.now(),
      error: '',
      patchPending: true,
    };
    if (partial.summary || partial.entries.length) {
      commitGitDiffCacheEntry(key, partial);
    }

    const [context, patchOutput] = await Promise.all([
      contextPromise,
      runGitCommandForContext(key, patchArgs, { timeoutMs: 120000 }).catch(() => ''),
    ]);
    if ((!context?.repoRoot || context.error) && !numstat.summary && !String(patchOutput || '').trim()) {
      return {
        cwd: key,
        repoRoot: context?.repoRoot || '',
        branch: context?.currentBranch || '',
        summary: null,
        entries: [],
        fetchedAt: Date.now(),
        error: context?.error || 'git repository not available',
      };
    }
    const patchEntries = parseGitPatchEntries(patchOutput, numstat.files);
    const entries = patchEntries.length ? patchEntries : numstatEntries;
    const summary = summarizeDiffEntries(entries) || numstat.summary;
    const next = {
      ...partial,
      repoRoot: context?.repoRoot || partial.repoRoot,
      branch: context?.currentBranch || partial.branch,
      summary,
      entries,
      fetchedAt: Date.now(),
      error: context?.error || '',
      patchPending: false,
    };
    commitGitDiffCacheEntry(key, next);
    return next;
  })();

  try {
    return await state.gitDiffLoadingByCwd[key];
  } finally {
    const nextLoading = { ...state.gitDiffLoadingByCwd };
    delete nextLoading[key];
    state.gitDiffLoadingByCwd = nextLoading;
  }
}

function permissionPresetFromPolicies(approvalPolicy, sandboxPolicy) {
  return normalizeApprovalPolicy(approvalPolicy) === 'never' &&
    normalizeSandboxPolicy(sandboxPolicy) === 'danger-full-access'
    ? 'full'
    : 'default';
}

function applyPermissionPreset(value) {
  if (value === 'full') {
    state.approvalPolicy = 'never';
    state.sandboxPolicy = 'danger-full-access';
    return;
  }
  state.approvalPolicy = 'on-request';
  state.sandboxPolicy = 'workspace-write';
}

function migrateLegacyPermissionPreset(value) {
  if (value === 'full') {
    return {
      approvalPolicy: 'never',
      sandboxPolicy: 'danger-full-access',
    };
  }
  if (value === 'default') {
    return {
      approvalPolicy: 'on-request',
      sandboxPolicy: 'workspace-write',
    };
  }
  return {};
}

function buildThreadStartParams(options = {}) {
  const requestedCwd = String(options.cwd || '').trim();
  return {
    ...threadStartParams,
    ...(requestedCwd ? { cwd: requestedCwd } : {}),
    approvalPolicy: state.approvalPolicy,
    sandbox: state.sandboxPolicy,
  };
}

function resolveComposerStatusState(runtime, hasActiveThread) {
  if (!hasActiveThread) {
    return 'idle';
  }
  if (isAwaitingApprovalThread(runtime)) {
    return 'approval';
  }
  if (isAwaitingResponseThread(runtime)) {
    return 'waiting';
  }
  if (isRunningThread(runtime)) {
    return 'running';
  }
  return 'idle';
}

function syncSelectedReasoningEffort() {
  const modelRecord = getSelectedModelRecord();
  const supported = modelRecord?.supportedReasoningEfforts || [];
  if (!supported.length) {
    state.selectedReasoningEffort = '';
    return;
  }
  if (supported.some((entry) => entry.reasoningEffort === state.selectedReasoningEffort)) {
    return;
  }
  state.selectedReasoningEffort = modelRecord?.defaultReasoningEffort || supported[0]?.reasoningEffort || '';
}

function formatEffortLabel(value) {
  const label = String(value || '').trim();
  if (!label) {
    return 'Reasoning';
  }
  return label === 'xhigh' ? 'X High' : label.charAt(0).toUpperCase() + label.slice(1);
}

function formatModelLabel(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return 'Model';
  }
  const parts = raw.split('-').filter(Boolean);
  if (parts.length >= 2 && parts[0].toLowerCase() === 'gpt') {
    const head = `GPT-${parts[1]}`;
    const tail = parts
      .slice(2)
      .map((part) => {
        const lower = part.toLowerCase();
        if (lower === 'codex') {
          return 'Codex';
        }
        if (lower === 'mini') {
          return 'Mini';
        }
        if (lower === 'max') {
          return 'Max';
        }
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
    return tail ? `${head} ${tail}` : head;
  }
  return raw.replace(/\b\w+/g, (part) => part.charAt(0).toUpperCase() + part.slice(1));
}

function renderDevices() {
  const container = els['devices-list'];
  container.innerHTML = '';
  if (!state.devices.length) {
    container.className = 'devices-list empty-state';
    container.textContent = previewMode ? 'Preview desktop is already connected.' : 'No paired devices yet.';
    return;
  }

  container.className = 'devices-list';
  for (const device of state.devices) {
    const card = document.createElement('article');
    card.className = `device-card${device.deviceId === state.selectedDeviceId ? ' active' : ''}`;
    card.innerHTML = `
      <div class="device-row">
        <div>
          <h3 class="device-title">${escapeHtml(device.deviceName || 'Desktop')}</h3>
          <div class="device-meta">${escapeHtml(device.deviceId)}</div>
        </div>
        <div class="online-state">
          <span class="online-dot ${device.online ? 'online' : ''}"></span>
          ${device.online ? 'online' : 'offline'}
        </div>
      </div>
      <div class="device-footer">
        <div class="device-meta">Last seen: ${escapeHtml(device.lastSeenAt || 'unknown')}</div>
        <button class="panel-button" type="button">Select device</button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      state.selectedDeviceId = device.deviceId;
      persistState();
      render();
    });
    container.appendChild(card);
  }
}

function renderThreads() {
  const container = els['threads-list'];

  if (!state.remoteSessionId) {
    clearRenderedThreadRows();
    container.className = 'threads-list empty-state';
    container.textContent = previewMode ? 'Open preview mode to inspect the Codex-like layout.' : 'Connect a device to load threads.';
    return;
  }

  if (!state.visibleThreads.length) {
    clearRenderedThreadRows();
    container.className = 'threads-list empty-state';
    container.textContent =
      state.allThreads.length && state.threadFilterMode === 'relevant'
        ? 'No relevant threads yet. Switch to All to inspect the full list.'
        : 'No threads loaded yet.';
    return;
  }

  container.className = 'threads-list';
  const model = buildThreadRenderModel();
  if (
    state.threadRenderStructureSignature &&
    state.threadRenderStructureSignature === model.structureSignature &&
    state.threadRowDomById.size
  ) {
    patchRenderedThreadRows(model);
    return;
  }

  rebuildRenderedThreadRows(container, model);
}

function clearRenderedThreadRows() {
  state.threadRowDomById.clear();
  state.threadRenderStructureSignature = '';
}

function buildThreadRenderModel() {
  const sortedVisibleThreads = sortThreads(state.visibleThreads);
  state.sortedVisibleThreadsCache = sortedVisibleThreads.slice();
  const { pinnedThreads, unpinnedThreads } = partitionThreadsByPin(sortedVisibleThreads);
  const activeProjectKey = projectIdentityKey(resolveActiveProjectPath());
  const sections = [];
  const rowEntries = [];

  if (state.threadGroupMode === 'chronological') {
    if (pinnedThreads.length) {
      sections.push({ type: 'heading', key: 'heading:pinned', title: 'Pinned' });
      sections.push({
        type: 'rows',
        key: 'rows:pinned',
        rows: pinnedThreads.map((thread) => ({ thread, showProject: true })),
      });
    }
    if (unpinnedThreads.length) {
      if (pinnedThreads.length) {
        sections.push({ type: 'heading', key: 'heading:threads', title: 'Threads' });
      }
      sections.push({
        type: 'rows',
        key: 'rows:threads',
        rows: unpinnedThreads.map((thread) => ({ thread, showProject: true })),
      });
    }
  } else {
    if (pinnedThreads.length) {
      sections.push({
        type: 'pinned-block',
        key: 'block:pinned',
        title: 'Pinned',
        rows: pinnedThreads.map((thread) => ({ thread, showProject: true })),
      });
    }

    const groups = buildThreadGroups(unpinnedThreads).map((group) => ({
      ...group,
      collapsed: isProjectCollapsed(group.key, group.threads),
      active: group.key === activeProjectKey,
    }));
    state.threadGroupsCache = groups.map((group) => ({ key: group.key, title: group.title, collapsed: group.collapsed }));
    for (const group of groups) {
      sections.push({
        type: 'project',
        key: `project:${group.key}`,
        group,
        rows: group.threads.map((thread) => ({ thread, showProject: false })),
      });
    }
  }

  for (const section of sections) {
    if (!Array.isArray(section.rows)) {
      continue;
    }
    for (const row of section.rows) {
      rowEntries.push(row);
    }
  }

  const structurePayload = {
    mode: state.threadGroupMode,
    sections: sections.map((section) => {
      if (!Array.isArray(section.rows)) {
        return { type: section.type, key: section.key, title: section.title || '' };
      }
      if (section.type === 'project') {
        return {
          type: section.type,
          key: section.key,
          collapsed: Boolean(section.group?.collapsed),
          active: Boolean(section.group?.active),
          rows: section.rows.map((entry) => entry.thread.id),
        };
      }
      return {
        type: section.type,
        key: section.key,
        rows: section.rows.map((entry) => entry.thread.id),
      };
    }),
  };

  return {
    sections,
    rowEntries,
    structureSignature: hashText(JSON.stringify(structurePayload)),
  };
}

function rebuildRenderedThreadRows(container, model) {
  clearRenderedThreadRows();
  container.textContent = '';
  const fragment = document.createDocumentFragment();

  for (const section of model.sections) {
    if (section.type === 'heading') {
      fragment.appendChild(renderThreadSectionHeading(section.title));
      continue;
    }

    if (section.type === 'rows') {
      const rowFragment = document.createDocumentFragment();
      for (const rowEntry of section.rows) {
        const row = renderThreadRow(rowEntry.thread, { showProject: rowEntry.showProject });
        state.threadRowDomById.set(rowEntry.thread.id, row);
        rowFragment.appendChild(row);
      }
      fragment.appendChild(rowFragment);
      continue;
    }

    if (section.type === 'pinned-block') {
      const pinnedSection = document.createElement('section');
      pinnedSection.className = 'project-block pinned-block';
      pinnedSection.dataset.sectionKey = section.key;
      pinnedSection.appendChild(renderThreadSectionHeading(section.title));
      const pinnedItems = document.createElement('div');
      pinnedItems.className = 'project-threads pinned-threads';
      for (const rowEntry of section.rows) {
        const row = renderThreadRow(rowEntry.thread, { showProject: rowEntry.showProject });
        state.threadRowDomById.set(rowEntry.thread.id, row);
        pinnedItems.appendChild(row);
      }
      pinnedSection.appendChild(pinnedItems);
      fragment.appendChild(pinnedSection);
      continue;
    }

    if (section.type === 'project') {
      fragment.appendChild(renderThreadProjectSection(section.group, section.rows));
    }
  }

  container.appendChild(fragment);
  state.threadRenderStructureSignature = model.structureSignature;
  incrementPerfCounter('threads_full_rerender_count');
}

function renderThreadProjectSection(group, rows) {
  const section = document.createElement('section');
  section.className = `project-block${group.active ? ' active' : ''}${group.collapsed ? ' collapsed' : ''}`;
  section.dataset.sectionKey = `project:${group.key}`;

  const header = document.createElement('div');
  header.className = 'project-row';

  const toggleButton = document.createElement('button');
  toggleButton.type = 'button';
  toggleButton.className = 'project-row-toggle';
  toggleButton.innerHTML = `
    <span class="project-row-main">
      <span class="project-icon" aria-hidden="true">${renderUiIcon('folder')}</span>
      <span class="project-name">${escapeHtml(group.title)}</span>
    </span>
    <span class="project-row-chevron" aria-hidden="true">${renderUiIcon('chevron')}</span>
  `;
  toggleButton.addEventListener('click', () => {
    state.projectCollapsedByKey[group.key] = !group.collapsed;
    persistState();
    render(threadStructureRenderDirtyFlags, 'project-collapse');
  });

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'project-row-add';
  addButton.title = `New thread in ${group.title}`;
  addButton.setAttribute('aria-label', `New thread in ${group.title}`);
  addButton.innerHTML = renderUiIcon('new-thread');
  addButton.disabled = !state.remoteSessionId;
  addButton.addEventListener('click', (event) => {
    event.stopPropagation();
    createNewThread({ cwd: group.path }).catch((error) => appendLog(`new thread failed: ${error.message}`));
  });

  header.appendChild(toggleButton);
  header.appendChild(addButton);
  section.appendChild(header);

  if (group.collapsed) {
    return section;
  }

  const items = document.createElement('div');
  items.className = 'project-threads';
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'thread-empty-hint';
    empty.textContent = 'No saved threads in this project yet.';
    items.appendChild(empty);
  }
  for (const rowEntry of rows) {
    const row = renderThreadRow(rowEntry.thread, { showProject: rowEntry.showProject });
    state.threadRowDomById.set(rowEntry.thread.id, row);
    items.appendChild(row);
  }
  section.appendChild(items);
  return section;
}

function patchRenderedThreadRows(model) {
  for (const rowEntry of model.rowEntries) {
    const row = state.threadRowDomById.get(rowEntry.thread.id);
    if (row) {
      patchThreadRow(row, rowEntry.thread, { showProject: rowEntry.showProject });
    }
  }
}

function partitionThreadsByPin(threads) {
  const pinnedThreads = [];
  const unpinnedThreads = [];
  for (const thread of threads) {
    if (isPinnedThread(thread)) {
      pinnedThreads.push(thread);
    } else {
      unpinnedThreads.push(thread);
    }
  }
  return { pinnedThreads, unpinnedThreads };
}

function appendThreadRows(container, threads, options = {}) {
  if (!container || !Array.isArray(threads) || !threads.length) {
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const thread of threads) {
    fragment.appendChild(renderThreadRow(thread, options));
  }
  container.appendChild(fragment);
}

function renderThreadSectionHeading(title) {
  const heading = document.createElement('div');
  heading.className = 'thread-section-heading';
  heading.innerHTML = `<span>${escapeHtml(title)}</span>`;
  return heading;
}

function getThreadDisplayName(thread) {
  return thread?.name || thread?.title || thread?.preview || 'Untitled thread';
}

function getThreadSecondaryLabel(thread, { showProject = false } = {}) {
  if (showProject) {
    return basenamePath(thread?.cwd || '') || 'Unknown project';
  }
  if (thread?.id === state.selectedThreadId) {
    return String(thread?.cwd || '').trim();
  }
  return '';
}

function renderThreadRow(thread, options = {}) {
  const row = document.createElement('article');
  row.__threadRefs = createThreadRowRefs(row);
  patchThreadRow(row, thread, options);
  return row;
}

function createThreadRowRefs(row) {
  const openButton = document.createElement('button');
  openButton.type = 'button';
  openButton.className = 'thread-row-open';
  openButton.innerHTML = `
    <span class="thread-main">
      <span class="thread-runtime-indicator" aria-hidden="true"></span>
      <span class="thread-labels">
        <span class="thread-name"></span>
        <span class="thread-project-label hidden"></span>
      </span>
    </span>
    <span class="thread-side">
      <span class="thread-pin-badge hidden" aria-hidden="true" title="Pinned">${renderUiIcon('pin')}</span>
      <span class="thread-worktree-badge hidden" aria-hidden="true" title="Worktree">⤴</span>
      <span class="thread-stale-badge hidden" title="Recover needed">Recover</span>
      <span class="thread-change-stats hidden" title="Latest completed turn"><span class="thread-change-added"></span><span class="thread-change-deleted"></span></span>
      <span class="thread-time"></span>
    </span>
  `;
  openButton.addEventListener('click', () => {
    const threadId = row.dataset.threadId || '';
    closeThreadOptionsMenu();
    closeThreadDiffPanel();
    loadThread(threadId).catch((error) => appendLog(`load thread failed: ${error.message}`));
  });

  const actions = document.createElement('div');
  actions.className = 'thread-row-actions';

  const archiveButton = document.createElement('button');
  archiveButton.type = 'button';
  archiveButton.className = 'thread-row-action';
  archiveButton.title = 'Archive thread';
  archiveButton.setAttribute('aria-label', 'Archive thread');
  archiveButton.innerHTML = renderUiIcon('archive');
  archiveButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const threadId = row.dataset.threadId || '';
    archiveThread(threadId).catch((error) => appendLog(`archive failed: ${error.message}`));
  });

  actions.appendChild(archiveButton);
  row.appendChild(openButton);
  row.appendChild(actions);

  return {
    openButton,
    archiveButton,
    name: openButton.querySelector('.thread-name'),
    secondary: openButton.querySelector('.thread-project-label'),
    pinBadge: openButton.querySelector('.thread-pin-badge'),
    worktreeBadge: openButton.querySelector('.thread-worktree-badge'),
    staleBadge: openButton.querySelector('.thread-stale-badge'),
    changeStats: openButton.querySelector('.thread-change-stats'),
    added: openButton.querySelector('.thread-change-added'),
    deleted: openButton.querySelector('.thread-change-deleted'),
    time: openButton.querySelector('.thread-time'),
  };
}

function patchThreadRow(row, thread, options = {}) {
  const refs = row.__threadRefs || createThreadRowRefs(row);
  const { showProject = false } = options;
  const visualState = getThreadVisualState(thread);
  const pinned = isPinnedThread(thread);
  const threadWithHistory = getCachedThread(thread.id) || thread;
  const changeSummary = isThreadUnread(thread) ? getThreadConversationChangeSummary(threadWithHistory) : null;
  const secondaryLabel = getThreadSecondaryLabel(thread, { showProject });
  row.dataset.threadId = thread.id || '';
  row.dataset.threadState = visualState;
  row.className = `thread-row${thread.id === state.selectedThreadId ? ' active' : ''}${visualState === 'running' ? ' running' : ''}${
    showProject ? ' chronological' : ''
  }`;
  row.classList.toggle('single-line', !secondaryLabel);
  row.title = `${getThreadDisplayName(thread)}${pinned ? ' · Pinned' : ''} · ${formatThreadVisualStateLabel(visualState)}`;
  refs.name.textContent = getThreadDisplayName(thread);
  refs.secondary.textContent = secondaryLabel;
  refs.secondary.classList.toggle('hidden', !secondaryLabel);
  refs.pinBadge.classList.toggle('hidden', !pinned);
  refs.worktreeBadge.classList.toggle('hidden', !isWorktreePath(thread.cwd));
  refs.staleBadge.classList.toggle('hidden', visualState !== 'stale');
  refs.changeStats.classList.toggle('hidden', !changeSummary);
  if (changeSummary) {
    refs.added.textContent = `+${formatDiffCount(changeSummary.linesAdded)}`;
    refs.deleted.textContent = `-${formatDiffCount(changeSummary.linesDeleted)}`;
  }
  refs.time.textContent = formatRelativeTime(resolveThreadSortValue(thread));
}

function renderTranscript() {
  const container = els['transcript-list'];

  if (!state.remoteSessionId) {
    renderTranscriptEmptyState(container, previewMode ? 'Preview a thread from the left sidebar.' : 'Connect a device to load thread history.');
    return;
  }
  if (!state.selectedThreadId) {
    renderTranscriptEmptyState(container, 'Select a thread to load its history.');
    return;
  }
  if (state.threadLoadingId === state.selectedThreadId && !state.transcript.length) {
    renderTranscriptEmptyState(container, 'Loading thread history...');
    return;
  }
  if (!state.transcript.length) {
    renderTranscriptEmptyState(container, 'This thread is empty.');
    return;
  }

  const allEntries = buildRenderedTranscriptEntries();
  const entries = finalizeRenderedTranscriptEntries(prepareRenderedTranscriptEntries(allEntries));
  container.className = 'transcript-list';
  const shouldFullRender =
    !state.transcriptDomById.size ||
    state.transcriptRenderedThreadId !== state.selectedThreadId ||
    state.transcriptRenderedHistoryMode !== state.selectedThreadHistoryMode;

  if (shouldFullRender) {
    renderTranscriptFull(container, entries);
    return;
  }

  patchTranscript(container, entries);
}

function renderTranscriptEmptyState(container, message) {
  clearRenderedTranscriptState();
  container.className = 'transcript-list empty-state';
  container.textContent = message;
}

function clearRenderedTranscriptState() {
  state.transcriptDomById.clear();
  state.transcriptFooterDomById.clear();
  state.assistantMetaDomById.clear();
  state.transcriptRenderedOrder = [];
  state.transcriptRenderedThreadId = '';
  state.transcriptRenderedHistoryMode = '';
  state.transcriptEntryHeights.clear();
  state.transcriptAverageEntryHeight = transcriptEstimatedEntryHeight;
}

function buildRenderedTranscriptEntries() {
  const entries = [];
  if (state.selectedThreadHistoryMode === 'preview') {
    entries.push({
      kind: 'hint',
      key: 'hint:preview',
    });
  }
  if (state.transcriptHydrating) {
    entries.push({
      kind: 'hint',
      key: 'hint:hydrating',
    });
  }
  for (const [index, item] of state.transcript.entries()) {
    const previous = state.transcript[index - 1] || null;
    entries.push({
      kind: 'item',
      key: transcriptRenderKey(item),
      item,
      previous,
    });
  }
  return entries;
}

function finalizeRenderedTranscriptEntries(entries) {
  return entries.map((entry) => {
    if (entry.kind === 'item') {
      return {
        ...entry,
        signature: transcriptItemRenderSignature(entry.item, entry.previous),
      };
    }
    if (entry.kind === 'hint') {
      return {
        ...entry,
        signature: entry.key === 'hint:preview' ? `preview:${state.selectedThreadHistoryLoading ? 'loading' : 'idle'}` : 'hydrating',
      };
    }
    return entry;
  });
}

function transcriptHasImageAttachments() {
  return state.transcript.some((entry) =>
    Array.isArray(entry?.attachments) && entry.attachments.some((attachment) => attachment?.kind === 'image')
  );
}

function shouldUseVirtualizedTranscript(entryCount = state.transcript.length) {
  if (state.selectedThreadHistoryMode !== 'full' || entryCount < transcriptVirtualizationThreshold) {
    return false;
  }
  if (transcriptHasImageAttachments()) {
    return false;
  }
  return true;
}

function prepareRenderedTranscriptEntries(entries) {
  if (!shouldUseVirtualizedTranscript(entries.length)) {
    return entries;
  }

  const scrollContainer = els['transcript-scroll'];
  const viewportHeight = Math.max(Number(scrollContainer?.clientHeight) || 0, 640);
  const scrollTop = Math.max(0, Number(scrollContainer?.scrollTop) || 0);
  const rangeStartTarget = Math.max(0, scrollTop - transcriptVirtualizationOverscanPx);
  const rangeEndTarget = scrollTop + viewportHeight + transcriptVirtualizationOverscanPx;
  let topHeight = 0;
  let startIndex = 0;

  while (startIndex < entries.length) {
    const nextHeight = estimateTranscriptEntryHeight(entries[startIndex]);
    if (topHeight + nextHeight >= rangeStartTarget) {
      break;
    }
    topHeight += nextHeight;
    startIndex += 1;
  }

  if (startIndex >= entries.length) {
    startIndex = Math.max(0, entries.length - transcriptMinWindowEntries);
    topHeight = estimateTranscriptEntriesHeight(entries, 0, startIndex);
  }

  let visibleHeight = 0;
  let endIndex = startIndex;
  while (endIndex < entries.length && visibleHeight <= rangeEndTarget - topHeight) {
    visibleHeight += estimateTranscriptEntryHeight(entries[endIndex]);
    endIndex += 1;
  }

  if (endIndex - startIndex < transcriptMinWindowEntries) {
    endIndex = Math.min(entries.length, startIndex + transcriptMinWindowEntries);
    visibleHeight = 0;
    for (let index = startIndex; index < endIndex; index += 1) {
      visibleHeight += estimateTranscriptEntryHeight(entries[index]);
    }
  }

  const totalEstimatedHeight = estimateTranscriptEntriesHeight(entries, 0, entries.length);
  const bottomHeight = Math.max(0, totalEstimatedHeight - topHeight - visibleHeight);
  const windowed = [];
  if (topHeight > 0) {
    windowed.push({
      kind: 'spacer',
      key: 'spacer:top',
      height: topHeight,
      signature: `spacer:${Math.round(topHeight)}`,
    });
  }
  windowed.push(...entries.slice(startIndex, endIndex));
  if (bottomHeight > 0) {
    windowed.push({
      kind: 'spacer',
      key: 'spacer:bottom',
      height: bottomHeight,
      signature: `spacer:${Math.round(bottomHeight)}`,
    });
  }
  return windowed;
}

function estimateTranscriptEntriesHeight(entries, startIndex = 0, endIndex = entries.length) {
  let total = 0;
  for (let index = startIndex; index < endIndex; index += 1) {
    total += estimateTranscriptEntryHeight(entries[index]);
  }
  return total;
}

function estimateTranscriptEntryHeight(entry) {
  if (!entry) {
    return transcriptEstimatedEntryHeight;
  }
  if (entry.kind === 'spacer') {
    return Math.max(0, Number(entry.height) || 0);
  }
  if (entry.kind === 'hint') {
    return 56;
  }
  return Math.max(
    32,
    Number(state.transcriptEntryHeights.get(entry.key)) || Number(state.transcriptAverageEntryHeight) || transcriptEstimatedEntryHeight
  );
}

function transcriptRenderKey(item) {
  return item?.id || transcriptEntryIdentity(item);
}

function transcriptItemRenderSignature(item, previous) {
  const activityLines = Array.isArray(item?.activities)
    ? item.activities.map(normalizeActivityEntry).map((entry) => ({
        id: entry.id || '',
        text: entry.text || '',
        semantic: entry.semantic || '',
        live: Boolean(entry.live),
        kind: entry.kind || '',
        command: entry.command || '',
        output: entry.output || '',
        statusLabel: entry.statusLabel || '',
        path: entry.path || '',
        linesAdded: Number(entry.linesAdded) || 0,
        linesDeleted: Number(entry.linesDeleted) || 0,
      }))
    : [];
  const attachments = Array.isArray(item?.attachments)
    ? item.attachments.map((attachment) => ({
        kind: attachment.kind || '',
        name: attachment.name || '',
        previewUrl: attachment.previewUrl || '',
        note: attachment.note || '',
        type: attachment.type || '',
        size: Number(attachment.size) || 0,
      }))
    : [];
  return hashText(
    JSON.stringify({
      role: item?.role || '',
      text: item?.text || '',
      pending: Boolean(item?.pending),
      thinking: Boolean(item?.thinking),
      durationLabel: item?.durationLabel || '',
      completedAt: Number(item?.completedAt) || 0,
      plan: item?.plan || null,
      planExplanation: item?.planExplanation || '',
      planImplementationText: item?.planImplementationText || '',
      planImplementationCompleted: Boolean(item?.planImplementationCompleted),
      attachments,
      activityLines,
      previousRole: previous?.role || '',
    })
  );
}

function renderTranscriptFull(container, entries) {
  clearRenderedTranscriptState();
  container.textContent = '';
  const fragment = document.createDocumentFragment();
  const nextMap = new Map();
  const nextFooterMap = new Map();
  const nextMetaMap = new Map();
  for (const entry of entries) {
    const node = createRenderedTranscriptNode(entry);
    nextMap.set(entry.key, node);
    nextFooterMap.set(entry.key, node.__transcriptFooter || null);
    nextMetaMap.set(entry.key, node.__assistantMeta || null);
    fragment.appendChild(node);
  }

  container.appendChild(fragment);
  state.transcriptDomById = nextMap;
  state.transcriptFooterDomById = nextFooterMap;
  state.assistantMetaDomById = nextMetaMap;
  state.transcriptRenderedOrder = entries.map((entry) => entry.key);
  state.transcriptRenderedThreadId = state.selectedThreadId;
  state.transcriptRenderedHistoryMode = state.selectedThreadHistoryMode;
  incrementPerfCounter('transcript_full_rerender_count');
}

function patchTranscript(container, entries) {
  const nextMap = new Map();
  const nextFooterMap = new Map();
  const nextMetaMap = new Map();
  const existingMap = new Map(state.transcriptDomById);
  let changedItems = 0;
  let cursor = container.firstChild;

  for (const entry of entries) {
    let node = existingMap.get(entry.key) || null;
    if (!node || node.dataset.renderSignature !== entry.signature) {
      const replacement = createRenderedTranscriptNode(entry);
      if (node?.parentNode === container) {
        if (node === cursor) {
          cursor = node.nextSibling;
        }
        container.replaceChild(replacement, node);
      }
      node = replacement;
      changedItems += 1;
    }
    if (node.parentNode !== container || node !== cursor) {
      container.insertBefore(node, cursor);
      changedItems += 1;
    } else {
      cursor = cursor.nextSibling;
    }
    nextMap.set(entry.key, node);
    nextFooterMap.set(entry.key, node.__transcriptFooter || null);
    nextMetaMap.set(entry.key, node.__assistantMeta || null);
  }

  while (cursor) {
    const nextSibling = cursor.nextSibling;
    cursor.remove();
    changedItems += 1;
    cursor = nextSibling;
  }

  state.transcriptDomById = nextMap;
  state.transcriptFooterDomById = nextFooterMap;
  state.assistantMetaDomById = nextMetaMap;
  state.transcriptRenderedOrder = entries.map((entry) => entry.key);
  state.transcriptRenderedThreadId = state.selectedThreadId;
  state.transcriptRenderedHistoryMode = state.selectedThreadHistoryMode;
  pushPerfSample('transcript_patch_items', changedItems);
}

function createRenderedTranscriptNode(entry) {
  if (entry.kind === 'spacer') {
    const spacer = document.createElement('div');
    spacer.dataset.entryKey = entry.key;
    spacer.dataset.renderSignature = entry.signature;
    spacer.dataset.entryKind = 'spacer';
    spacer.className = 'transcript-spacer';
    spacer.style.height = `${Math.max(0, Number(entry.height) || 0)}px`;
    return spacer;
  }
  if (entry.kind === 'hint') {
    return renderTranscriptHintNode(entry);
  }
  return renderTranscriptItemNode(entry.item, entry.previous, entry.key, entry.signature);
}

function measureRenderedTranscriptHeights() {
  let total = 0;
  let count = 0;
  for (const [key, node] of state.transcriptDomById.entries()) {
    if (!node || node.dataset.entryKind === 'spacer') {
      continue;
    }
    const height = Math.round(node.getBoundingClientRect().height || node.offsetHeight || 0);
    if (height <= 0) {
      continue;
    }
    state.transcriptEntryHeights.set(key, height);
    total += height;
    count += 1;
  }
  if (count > 0) {
    state.transcriptAverageEntryHeight = Math.max(32, Math.round(total / count));
  }
}

function renderTranscriptHintNode(entry) {
  const hint = document.createElement('div');
  hint.dataset.entryKey = entry.key;
  hint.dataset.renderSignature = entry.signature;
  hint.className = 'transcript-history-hint';

  if (entry.key === 'hint:preview') {
    const copy = document.createElement('span');
    copy.textContent = state.selectedThreadHistoryLoading
      ? 'Loading older messages...'
      : 'Showing the latest messages first for speed. Older history keeps loading in the background.';
    hint.appendChild(copy);

    if (!state.selectedThreadHistoryLoading) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'transcript-history-button';
      button.textContent = 'Load older now';
      button.addEventListener('click', () => {
        loadOlderMessagesForSelectedThread().catch((error) =>
          appendLog(`load older messages failed: ${error.message}`)
        );
      });
      hint.appendChild(button);
    }
    return hint;
  }

  hint.textContent = 'Loading earlier messages...';
  return hint;
}

function renderTranscriptItemNode(item, previous, entryKey, signature) {
  const assistantDisplay =
    item.role === 'assistant'
      ? splitAssistantDisplayText(item.text || '')
      : { text: item.text || '', activities: [] };
  const activityLines = [
    ...(Array.isArray(item.activities)
      ? item.activities.map(normalizeActivityEntry).filter((entry) => entry.text)
      : []),
    ...assistantDisplay.activities,
  ];
  const isContinued = Boolean(previous && previous.role === item.role);
  const renderActivityOnly = shouldRenderInlineActivity(item) || hasRenderableAssistantMeta(item, activityLines);
  const card = document.createElement('article');
  card.dataset.entryKey = entryKey;
  card.dataset.renderSignature = signature;
  card.className = `transcript-item ${item.role}${isContinued ? ' continued' : ''}${item.pending ? ' pending' : ''}${renderActivityOnly ? ' activity' : ''}${item.thinking ? ' thinking' : ''}`;

  const gutter = document.createElement('div');
  gutter.className = 'transcript-gutter';
  const roleLabel = item.role === 'assistant' ? '' : item.label;
  gutter.innerHTML = roleLabel ? `<div class="transcript-role">${escapeHtml(roleLabel)}</div>` : '';

  const body = document.createElement('div');
  body.className = 'transcript-body';
  const column = document.createElement('div');
  column.className = 'transcript-column';

  if (assistantDisplay.text && !(item.role === 'assistant' && shouldRenderInlineActivity(item))) {
    const content = document.createElement('div');
    content.className = 'transcript-text markdown-root';
    content.innerHTML = renderMarkdown(assistantDisplay.text, entryKey);
    if (item.role === 'assistant') {
      const responseShell = document.createElement('div');
      responseShell.className = 'assistant-response-shell';
      responseShell.appendChild(content);
      body.appendChild(responseShell);
    } else {
      body.appendChild(content);
    }
  }

  if (item.role === 'user') {
    const attachmentStack = renderTranscriptAttachments(item);
    if (attachmentStack) {
      body.appendChild(attachmentStack);
    }
  }

  if (item.role === 'assistant') {
    const diffTrigger = renderAssistantDiffTrigger(item, activityLines);
    if (diffTrigger) {
      body.appendChild(diffTrigger);
    }
    const activityStack = renderAssistantMeta(item, activityLines);
    if (activityStack) {
      body.appendChild(activityStack);
      card.__assistantMeta = activityStack;
    } else {
      card.__assistantMeta = null;
    }
  } else {
    card.__assistantMeta = null;
  }

  const footer = renderTranscriptFooter(item, assistantDisplay.text);
  card.appendChild(gutter);
  column.appendChild(body);
  if (footer) {
    column.appendChild(footer);
  }
  card.appendChild(column);
  card.__transcriptFooter = footer || null;
  return card;
}

function renderTranscriptFooter(item, displayText = item?.text || '') {
  const timeLabel = formatTranscriptTimeLabel(item);
  const actions = renderTranscriptActions(item, displayText);
  if (!actions && !timeLabel) {
    return null;
  }

  const footer = document.createElement('div');
  footer.className = `transcript-footer ${item.role}`;
  if (actions) {
    footer.appendChild(actions);
  }
  if (timeLabel) {
    const time = document.createElement('span');
    time.className = 'transcript-time';
    time.textContent = timeLabel;
    footer.appendChild(time);
  }
  return footer;
}

function renderTranscriptActions(item, displayText = item?.text || '') {
  if (!item?.id || (!displayText && !(Array.isArray(item?.attachments) && item.attachments.length))) {
    return null;
  }

  const actions = [
    {
      action: 'copy',
      label: 'Copy message',
      icon: 'copy',
    },
  ];

  if (item.role === 'user' && item.text) {
    actions.push({
      action: 'edit',
      label: 'Edit message',
      icon: 'edit',
    });
  }

  const row = document.createElement('div');
  row.className = `transcript-actions ${item.role}`;
  for (const entry of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'transcript-action-button';
    button.dataset.transcriptAction = entry.action;
    button.dataset.transcriptEntryId = item.id;
    button.setAttribute('aria-label', entry.label);
    button.title = entry.label;
    button.innerHTML = renderUiIcon(entry.icon);
    row.appendChild(button);
  }
  return row;
}

function normalizeTimestampMs(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return numeric < 1e12 ? numeric * 1000 : numeric;
}

function resolveTranscriptItemTimestamp(item) {
  if (!item) {
    return 0;
  }
  return (
    normalizeTimestampMs(item.completedAt) ||
    normalizeTimestampMs(item.updatedAt) ||
    normalizeTimestampMs(item.createdAt) ||
    normalizeTimestampMs(item.startedAt) ||
    0
  );
}

function formatTranscriptTimeLabel(item) {
  const timestamp = resolveTranscriptItemTimestamp(item);
  if (!timestamp) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

function getTranscriptEntryById(entryId) {
  if (!entryId) {
    return null;
  }
  return state.transcript.find((entry) => entry.id === entryId) || null;
}

function getTranscriptEntryCopyText(entry) {
  if (!entry) {
    return '';
  }
  const visibleText =
    entry.role === 'assistant'
      ? splitAssistantDisplayText(entry.text || '').text
      : entry.text || '';
  return visibleText || buildAttachmentDisplayLabel(Array.isArray(entry.attachments) ? entry.attachments : []);
}

function flashTranscriptActionButton(button, copiedLabel = 'Copied') {
  if (!button) {
    return;
  }
  const resetToken = `${Date.now()}`;
  button.dataset.flashToken = resetToken;
  button.dataset.state = 'done';
  button.title = copiedLabel;
  window.setTimeout(() => {
    if (button.dataset.flashToken !== resetToken) {
      return;
    }
    button.dataset.state = '';
    button.title = button.dataset.transcriptAction === 'edit' ? 'Edit message' : 'Copy message';
  }, 1200);
}

async function handleTranscriptAction(action, entryId, button) {
  const entry = getTranscriptEntryById(entryId);
  if (!entry) {
    throw new Error('message not found');
  }

  switch (action) {
    case 'copy':
      await copyTextToClipboard(getTranscriptEntryCopyText(entry));
      flashTranscriptActionButton(button);
      return;
    case 'edit': {
      if (entry.role !== 'user') {
        return;
      }
      const input = els['prompt-input'];
      if (!input) {
        throw new Error('composer is unavailable');
      }
      input.value = entry.text || '';
      syncPromptHeight();
      renderComposerState();
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
      flashTranscriptActionButton(button, 'Loaded');
      return;
    }
    default:
      return;
  }
}

function hasRenderableAssistantMeta(item, activityLines) {
  if (!item || item.role !== 'assistant') {
    return false;
  }
  const hasPlan = shouldRenderPlanPanel(item);
  return Boolean(
    item.thinking ||
      item.pending ||
      item.durationLabel ||
      activityLines.length ||
      hasPlan
  );
}

function summarizeAssistantEditActivityLines(activityLines) {
  let linesAdded = 0;
  let linesDeleted = 0;
  let fileCount = 0;
  for (const entry of Array.isArray(activityLines) ? activityLines : []) {
    if (entry?.kind !== 'edit') {
      continue;
    }
    fileCount += 1;
    linesAdded += Number(entry.linesAdded) || 0;
    linesDeleted += Number(entry.linesDeleted) || 0;
  }
  return fileCount ? { fileCount, linesAdded, linesDeleted } : null;
}

function renderAssistantDiffTrigger(item, activityLines) {
  const summary = summarizeAssistantEditActivityLines(activityLines);
  if (!summary || !item?.turnId) {
    return null;
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'assistant-diff-trigger';
  button.dataset.diffPanelAction = 'turn';
  button.dataset.diffTurnId = item.turnId || '';
  button.dataset.diffItemId = '';
  button.innerHTML = `
    <span class="assistant-diff-trigger-label">Diff</span>
    <span class="thread-change-added">+${formatDiffCount(summary.linesAdded)}</span>
    <span class="thread-change-deleted">-${formatDiffCount(summary.linesDeleted)}</span>
  `;
  return button;
}

function renderAssistantMeta(item, activityLines) {
  const groups = buildAssistantMetaGroups(item, activityLines);
  if (!groups.length) {
    return null;
  }

  const stack = document.createElement('div');
  stack.className = 'assistant-meta-stack';
  const activityGroups = groups.filter((group) => group.kind !== 'plan');
  const planGroups = groups.filter((group) => group.kind === 'plan');
  const hasLiveActivity = activityGroups.some((group) => group.live);
  const hasLivePlan = planGroups.some((group) => hasInProgressPlanItems(group));
  const keepExpanded = Boolean(item?.pending || hasLiveActivity || hasLivePlan);

  if (activityGroups.length) {
    const activityPanel = renderAssistantActivityPanel(item, activityGroups, {
      defaultOpen: keepExpanded,
      live: hasLiveActivity,
    });
    if (activityPanel) {
      stack.appendChild(activityPanel);
    }
  }

  for (const group of planGroups) {
    const planCard = renderPlanCard(group, {
      defaultOpen: keepExpanded || hasInProgressPlanItems(group),
    });
    if (planCard) {
      stack.appendChild(planCard);
    }
  }

  return stack.childElementCount ? stack : null;
}

function renderAssistantActivityPanel(item, groups, options = {}) {
  const rows = [];
  for (const group of groups) {
    if (group.kind === 'thought') {
      rows.push(
        renderAssistantActivityRow({
          text: group.title,
          detail: group.title,
          semantic: 'thinking',
          groupSemantic: 'thinking',
          live: group.live,
          done: !group.live,
        })
      );
      continue;
    }

    if (group.kind !== 'activity') {
      continue;
    }

    for (const entry of group.items || []) {
      rows.push(renderAssistantActivityRow(entry));
    }
  }

  if (!rows.length) {
    return null;
  }

  const summaryText = summarizeAssistantMetaDisclosure(item, groups);
  const summarySemantic = primaryAssistantMetaSemantic(groups);
  const panel = document.createElement('details');
  panel.className = `assistant-meta-panel assistant-meta-panel-activity ${summarySemantic}${options.live ? ' live' : ''}`;
  panel.open = Boolean(options.defaultOpen);

  const summary = document.createElement('summary');
  summary.className = 'assistant-meta-panel-summary';
  summary.innerHTML = `
    <span class="assistant-meta-badge ${summarySemantic}${options.live ? ' live' : ''}" aria-hidden="true">
      ${activityIconSvgForClass(summarySemantic, { live: options.live })}
    </span>
    <span class="assistant-meta-panel-copy">${escapeHtml(summaryText)}</span>
    <span class="assistant-meta-panel-chevron" aria-hidden="true">›</span>
  `;
  panel.appendChild(summary);

  const body = document.createElement('div');
  body.className = 'assistant-meta-panel-body';

  const scroll = document.createElement('div');
  scroll.className = 'assistant-activity-scroll';
  if (options.live) {
    scroll.dataset.autoscroll = 'bottom';
  }
  for (const row of rows) {
    scroll.appendChild(row);
  }

  body.appendChild(scroll);
  panel.appendChild(body);
  return panel;
}

function hasInProgressPlanItems(group) {
  return Boolean(group?.items?.some((entry) => entry.status === 'in_progress'));
}

function primaryAssistantMetaSemantic(groups) {
  const priority = ['run', 'edit', 'explore', 'read', 'search', 'tool', 'thinking'];
  const liveGroup = [...groups].reverse().find((group) => group.live);
  if (liveGroup?.semantic) {
    return liveGroup.semantic;
  }

  for (const semantic of priority) {
    if (groups.some((group) => group.semantic === semantic)) {
      return semantic;
    }
  }

  return 'thinking';
}

function summarizeAssistantEntryLabel(entry, group) {
  if (!entry) {
    return group?.title || 'Activity details';
  }

  if (entry.kind === 'command' && entry.command) {
    return `${entry.live ? 'Running' : 'Ran'} ${entry.command}`;
  }

  if (entry.kind === 'edit' && entry.path) {
    return `${entry.live ? 'Editing' : 'Edited'} ${entry.path}`;
  }

  if (entry.text) {
    return entry.text;
  }

  return group?.title || 'Activity details';
}

function summarizeAssistantMetaDisclosure(item, groups) {
  const cachePayload = {
    id: item?.id || '',
    turnId: item?.turnId || '',
    durationLabel: item?.durationLabel || '',
    groups: Array.isArray(groups)
      ? groups.map((group) => ({
          kind: group?.kind || '',
          live: Boolean(group?.live),
          semantic: group?.semantic || '',
          title: group?.title || '',
          items: Array.isArray(group?.items)
            ? group.items.map((entry) => ({
                text: entry?.text || '',
                detail: entry?.detail || '',
                live: Boolean(entry?.live),
                kind: entry?.kind || '',
                command: entry?.command || '',
              }))
            : [],
        }))
      : [],
  };
  const cacheKey = `assistant-meta:${hashText(JSON.stringify(cachePayload))}`;
  const cached = readLruCache(state.assistantMetaSummaryCache, cacheKey);
  if (typeof cached === 'string') {
    return cached;
  }

  let summary = 'Activity details';
  const liveGroup = [...groups].reverse().find((group) => group.live);
  if (liveGroup) {
    const liveEntry = [...(liveGroup.items || [])].reverse().find((entry) => entry.live) || liveGroup.items?.[liveGroup.items.length - 1] || null;
    summary = summarizeAssistantEntryLabel(liveEntry, liveGroup);
    return writeLruCache(state.assistantMetaSummaryCache, cacheKey, summary);
  }

  const lastActivity = [...groups].reverse().find((group) => group.kind === 'activity') || null;
  if (lastActivity?.title) {
    summary = item?.durationLabel ? `${lastActivity.title} · ${item.durationLabel}` : lastActivity.title;
    return writeLruCache(state.assistantMetaSummaryCache, cacheKey, summary);
  }

  if (item?.durationLabel) {
    summary = `Worked for ${item.durationLabel}`;
    return writeLruCache(state.assistantMetaSummaryCache, cacheKey, summary);
  }

  const firstPlan = groups.find((group) => group.kind === 'plan') || null;
  if (firstPlan?.title) {
    summary = firstPlan.title;
    return writeLruCache(state.assistantMetaSummaryCache, cacheKey, summary);
  }

  return writeLruCache(state.assistantMetaSummaryCache, cacheKey, summary);
}

function shouldRenderActivityGroupAsRows(group) {
  return group?.kind === 'activity';
}

function renderAssistantActivityRow(entry) {
  const semantic = entry.groupSemantic || entry.semantic || 'generic';
  if (entry.kind === 'command') {
    return renderAssistantCommandRow(entry, semantic);
  }
  if (entry.kind === 'edit') {
    return renderAssistantEditRow(entry, semantic);
  }

  return renderAssistantStepRow({
    semantic,
    live: entry.live,
    copy: renderInlineMarkdown(entry.text || entry.detail || ''),
  });
}

function renderAssistantStepRow({ semantic, live = false, copy = '', command = '', output = '', statusLabel = '', action = null } = {}) {
  const row = document.createElement(action ? 'button' : 'div');
  if (action) {
    row.type = 'button';
    row.dataset.diffPanelAction = action.diffPanelAction || '';
    row.dataset.diffTurnId = action.diffTurnId || '';
    row.dataset.diffItemId = action.diffItemId || '';
  }
  row.className = `assistant-step-row ${semantic}${live ? ' live' : ''}${action ? ' is-action' : ''}`;

  const head = document.createElement('div');
  head.className = 'assistant-step-head';
  head.innerHTML = `
    <span class="assistant-meta-badge ${semantic}${live ? ' live' : ''}" aria-hidden="true">
      ${activityIconSvgForClass(semantic, { live })}
    </span>
    <span class="assistant-step-copy">${copy}</span>
    ${statusLabel ? `<span class="assistant-step-status">${escapeHtml(statusLabel)}</span>` : ''}
  `;
  row.appendChild(head);

  if (command) {
    const code = document.createElement('pre');
    code.className = 'assistant-step-command';
    code.textContent = `$ ${command}`;
    row.appendChild(code);
  }

  if (output) {
    const outputNode = document.createElement('pre');
    outputNode.className = 'assistant-step-output';
    outputNode.textContent = output;
    row.appendChild(outputNode);
  }

  return row;
}

function renderAssistantEditRow(entry, semantic) {
  const canOpenDiff = Boolean(entry.turnId || entry.patchText || (Array.isArray(entry.patches) && entry.patches.length));
  const path = escapeHtml(entry.path || entry.detail || entry.text || '');
  const added = Number(entry.linesAdded) || 0;
  const deleted = Number(entry.linesDeleted) || 0;
  const row = renderAssistantStepRow({
    semantic,
    live: entry.live,
    copy: `
      <span class="assistant-activity-prefix">${escapeHtml(entry.live ? 'Editing' : 'Edited')}</span>
      <span class="assistant-activity-path">${path}</span>
      ${added || deleted ? `<span class="assistant-activity-diff"><span class="plus">+${added}</span> <span class="minus">-${deleted}</span></span>` : ''}
    `,
    statusLabel: canOpenDiff ? 'View diff' : '',
    action: canOpenDiff
      ? {
          diffPanelAction: entry.itemId ? 'item' : 'turn',
          diffTurnId: entry.turnId || '',
          diffItemId: entry.itemId || '',
        }
      : null,
  });
  return row;
}

function renderAssistantCommandRow(entry, semantic) {
  const hasPanel = Boolean(entry.command || entry.output || entry.statusLabel);
  if (!hasPanel) {
    return renderAssistantStepRow({
      semantic,
      live: entry.live,
      copy: escapeHtml(entry.text || entry.detail || ''),
    });
  }

  const row = document.createElement('details');
  row.className = `assistant-step-row assistant-command-row ${semantic}${entry.live ? ' live' : ''}`;
  row.open = Boolean(entry.live);

  const summary = document.createElement('summary');
  summary.className = 'assistant-step-head assistant-command-summary';
  summary.innerHTML = `
    <span class="assistant-meta-badge ${semantic}${entry.live ? ' live' : ''}" aria-hidden="true">
      ${activityIconSvgForClass(semantic, { live: entry.live })}
    </span>
    <span class="assistant-step-copy">${escapeHtml(entry.text || entry.detail || '')}</span>
    <span class="assistant-command-summary-side">
      ${entry.statusLabel ? `<span class="assistant-step-status">${escapeHtml(entry.statusLabel)}</span>` : ''}
      <span class="assistant-command-chevron" aria-hidden="true">›</span>
    </span>
  `;
  row.appendChild(summary);

  const body = document.createElement('div');
  body.className = 'assistant-command-body';

  if (entry.command) {
    const code = document.createElement('pre');
    code.className = 'assistant-step-command';
    code.textContent = `$ ${entry.command}`;
    body.appendChild(code);
  }

  const output = tailActivityOutput(entry.output);
  if (output) {
    const outputNode = document.createElement('pre');
    outputNode.className = 'assistant-step-output';
    outputNode.textContent = output;
    body.appendChild(outputNode);
  }

  row.appendChild(body);
  return row;
}

function renderPlanCard(group, options = {}) {
  const panel = document.createElement('details');
  panel.className = `assistant-meta-panel assistant-meta-panel-plan${hasInProgressPlanItems(group) ? ' live' : ''}`;
  panel.open = Boolean(options.defaultOpen);

  const summary = document.createElement('summary');
  summary.className = 'assistant-meta-panel-summary';
  summary.innerHTML = `
    <span class="assistant-meta-badge plan${hasInProgressPlanItems(group) ? ' live' : ''}" aria-hidden="true">
      ${activityIconSvgForClass('plan', { live: hasInProgressPlanItems(group) })}
    </span>
    <span class="assistant-meta-panel-copy">${escapeHtml(group.title)}</span>
    <span class="assistant-meta-panel-chevron" aria-hidden="true">›</span>
  `;
  panel.appendChild(summary);

  const body = document.createElement('div');
  body.className = 'assistant-meta-panel-body';

  const scroll = document.createElement('div');
  scroll.className = 'assistant-plan-scroll';
  if (hasInProgressPlanItems(group)) {
    scroll.dataset.autoscroll = 'bottom';
  }

  if (group.explanation) {
    const explanation = document.createElement('div');
    explanation.className = 'assistant-plan-explanation markdown-root';
    explanation.innerHTML = renderInlineMarkdown(group.explanation);
    scroll.appendChild(explanation);
  }

  if (Array.isArray(group.items) && group.items.length) {
    const list = document.createElement('ol');
    list.className = 'assistant-plan-list';
    for (const entry of group.items || []) {
      const row = document.createElement('li');
      row.className = `assistant-plan-item ${entry.status || 'pending'}`;
      row.innerHTML = `
        <span class="assistant-plan-marker ${entry.status || 'pending'}" aria-hidden="true">${planMarkerSvg(entry.status)}</span>
        <span class="assistant-plan-copy">${escapeHtml(entry.text || '')}</span>
      `;
      list.appendChild(row);
    }
    scroll.appendChild(list);
  }

  if (group.implementationText) {
    const implementation = document.createElement('div');
    implementation.className = `assistant-plan-implementation${group.implementationCompleted ? ' completed' : ''}`;
    implementation.innerHTML = `
      <div class="assistant-plan-implementation-label">
        ${escapeHtml(group.implementationCompleted ? 'Plan implementation completed' : 'Plan implementation')}
      </div>
      <pre class="assistant-plan-implementation-body">${escapeHtml(group.implementationText)}</pre>
    `;
    scroll.appendChild(implementation);
  }

  body.appendChild(scroll);
  panel.appendChild(body);
  return panel;
}

function buildAssistantMetaGroups(item, activityLines) {
  const groups = [];
  const pendingThought = Boolean(item.thinking || (item.pending && !item.text && !activityLines.length));
  if (pendingThought) {
    groups.push({
      kind: 'thought',
      title: 'Thinking',
      live: true,
    });
  }

  const normalized = activityLines
    .map(describeAssistantActivity)
    .filter(Boolean)
    .filter((entry) => entry.semantic !== 'compact');

  if (item.activity && item.text) {
    const semantic = item.activityClass || classifyActivityLine(item.text || '');
    normalized.push(
      describeAssistantActivity({
        text: item.text,
        semantic,
        live: Boolean(item.pending),
      })
    );
  }

  let current = null;
  for (const entry of normalized) {
    const semantic = entry.groupSemantic || entry.semantic || 'generic';
    const live = Boolean(entry.live);
    if (!current || current.semantic !== semantic || (current.live && !live)) {
      current = {
        kind: 'activity',
        semantic,
        live,
        items: [],
      };
      groups.push(current);
    } else {
      current.live = current.live || live;
    }
    current.items.push(entry);
  }

  for (const group of groups) {
    if (group.kind === 'activity') {
      group.title = summarizeAssistantGroupTitle(group);
    }
  }

  if (shouldRenderPlanPanel(item)) {
    const title = summarizePlanProgressTitle(item);
    groups.push({
      kind: 'plan',
      title,
      items: item.plan?.items || [],
      explanation: item.planExplanation || item.plan?.explanation || '',
      implementationText: item.planImplementationText || '',
      implementationCompleted: Boolean(item.planImplementationCompleted),
    });
  }

  return groups.filter((group) => group.kind !== 'activity' || group.title || group.items?.length);
}

function summarizePlanProgressTitle(item) {
  const items = Array.isArray(item?.plan?.items) ? item.plan.items : [];
  const total = items.length;
  if (!total) {
    if (item?.planImplementationText) {
      return item?.planImplementationCompleted ? 'Plan implementation completed' : 'Plan implementation';
    }
    return 'Plan update';
  }

  const completed = items.filter((entry) => normalizePlanStatus(entry?.status) === 'completed').length;
  const inProgress = items.filter((entry) => normalizePlanStatus(entry?.status) === 'in_progress').length;
  if (completed === total) {
    return `All ${total} ${total === 1 ? 'task' : 'tasks'} completed`;
  }
  if (inProgress > 0) {
    return `${completed} of ${total} ${total === 1 ? 'task' : 'tasks'} completed · ${inProgress} in progress`;
  }
  return `${completed} of ${total} ${total === 1 ? 'task' : 'tasks'} completed`;
}

function describeAssistantActivity(entry) {
  if (!entry || !entry.text) {
    return null;
  }

  const rawText = String(entry.text || '').trim();
  if (!rawText) {
    return null;
  }

  const semantic = entry.semantic || classifyActivityLine(rawText);
  if (semantic === 'thinking') {
    return {
      text: rawText,
      detail: rawText,
      semantic,
      groupSemantic: 'thinking',
      live: Boolean(entry.live),
      done: false,
    };
  }

  const detail = extractActivityDetail(rawText, semantic);
  const next = {
    text: rawText,
    detail,
    semantic,
    groupSemantic: semantic === 'read' || semantic === 'search' ? 'explore' : semantic,
    live: Boolean(entry.live),
    done: !entry.live,
  };
  if (semantic === 'run') {
    next.kind = 'command';
    next.command = entry.command || commandFromActivityText(rawText);
    next.output = entry.output || '';
    next.statusLabel = entry.statusLabel || statusLabelForActivity(entry);
  } else if (semantic === 'edit') {
    next.kind = 'edit';
    next.path = entry.path || '';
    next.linesAdded = Number(entry.linesAdded) || 0;
    next.linesDeleted = Number(entry.linesDeleted) || 0;
  }
  return next;
}

function summarizeAssistantGroupTitle(group) {
  const count = group.items?.length || 0;
  switch (group.semantic) {
    case 'explore':
      return summarizeExploreGroup(group);
    case 'edit':
      return group.live
        ? `Editing ${count === 1 ? 'file' : `${count} files`}`
        : `Edited ${count === 1 ? 'file' : `${count} files`}`;
    case 'run':
      if (count === 1 && group.items?.[0]?.command) {
        return `${group.live ? 'Running' : 'Ran'} ${group.items[0].command}`;
      }
      return group.live ? 'Running commands' : 'Ran commands';
    case 'tool':
      if (count === 1 && group.items?.[0]?.detail) {
        return `${group.live ? 'Use tool' : 'Used tool'} ${group.items[0].detail}`;
      }
      return group.live ? 'Use tool' : `Used ${count === 1 ? 'tool' : `${count} tools`}`;
    case 'thinking':
      return group.items?.[group.items.length - 1]?.text || 'Thinking';
    default:
      return group.items?.[group.items.length - 1]?.text || '';
  }
}

function summarizeExploreGroup(group) {
  const counts = { file: 0, search: 0, item: 0 };
  let parsedSummaryCount = 0;
  for (const entry of group.items || []) {
    const parsed = extractExploreCountsFromText(entry.text);
    if (parsed) {
      counts.file += parsed.file;
      counts.search += parsed.search;
      counts.item += parsed.item;
      parsedSummaryCount += 1;
      continue;
    }
    if (parsedSummaryCount > 0) {
      continue;
    }
    if (entry.semantic === 'read') {
      counts.file += 1;
    } else if (entry.semantic === 'search') {
      counts.search += 1;
    } else {
      counts.item += 1;
    }
  }

  const parts = [];
  if (counts.file) {
    parts.push(`${counts.file} ${counts.file === 1 ? 'file' : 'files'}`);
  }
  if (counts.search) {
    parts.push(`${counts.search} ${counts.search === 1 ? 'search' : 'searches'}`);
  }
  if (counts.item) {
    parts.push(`${counts.item} ${counts.item === 1 ? 'item' : 'items'}`);
  }
  return `${group.live ? 'Exploring' : 'Explored'} ${parts.join(', ') || 'items'}`;
}

function extractExploreCountsFromText(text) {
  const value = String(text || '').trim();
  if (!/^(Explor(?:e|ed|ing)|Search(?:ed|ing)?|Read|Inspect)/i.test(value)) {
    return null;
  }
  const file = Number((value.match(/(\d+)\s+files?\b/i) || [])[1] || 0);
  const search = Number((value.match(/(\d+)\s+search(?:es)?\b/i) || [])[1] || 0);
  const item = Number((value.match(/(\d+)\s+items?\b/i) || [])[1] || 0);
  if (!file && !search && !item) {
    return null;
  }
  return { file, search, item };
}

function extractActivityDetail(text, semantic) {
  const value = String(text || '').trim();
  const patterns = {
    explore:
      /^(?:Exploring|Explored|Search(?:ed|ing)?(?: complete)?|Searched for|Read(?:ing)?|Inspecting|Opened|View(?:ed|ing)?)\s+/i,
    edit: /^(?:Edit(?:ed|ing)?|Create(?:d|ing)?|Delete(?:d|ing)?|Update(?:d|ing)?|Write|Patch(?:ed|ing)?)\s+/i,
    run: /^(?:Run(?:ning)?|Ran|Command output)\s+/i,
    tool: /^(?:Use tool|Using tool|Call(?:ed|ing)?|MCP)\s+/i,
  };

  if (semantic === 'read' || semantic === 'search') {
    return value.replace(patterns.explore, '') || value;
  }
  if (semantic === 'edit') {
    return basenamePath(value.replace(patterns.edit, '').split(' - ')[0] || value);
  }
  if (semantic === 'run') {
    return value.replace(patterns.run, '') || value;
  }
  if (semantic === 'tool') {
    return value.replace(patterns.tool, '') || value;
  }
  return value;
}

function planMarkerSvg(status) {
  if (status === 'completed') {
    return `
      <svg class="assistant-plan-marker-icon completed" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="m4.2 8.2 2.2 2.2 5-5.1" />
      </svg>
    `;
  }
  if (status === 'in_progress') {
    return `
      <svg class="assistant-plan-marker-icon in-progress" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.2" stroke="currentColor" stroke-width="1.6" opacity="0.22" />
        <path d="M8 2.8A5.2 5.2 0 0 1 12.45 5.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
    `;
  }
  return `
    <svg class="assistant-plan-marker-icon pending" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="4.65" stroke="currentColor" stroke-width="1.4" opacity="0.62" />
    </svg>
  `;
}

function renderMarkdown(source, cacheScope = '') {
  const normalized = String(source || '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) {
    return '';
  }

  const cacheKey = `md:${cacheScope || 'global'}:${hashText(normalized)}`;
  const cached = readLruCache(state.markdownCache, cacheKey);
  if (typeof cached === 'string') {
    return cached;
  }

  const lines = normalized.split('\n');
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^```([\w.+-]+)?\s*$/);
    if (fence) {
      const language = fence[1] || '';
      const codeLines = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      blocks.push(renderCodeBlock(language, codeLines.join('\n')));
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      blocks.push(`<h${level}>${renderInlineMarkdown(heading[2].trim())}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push('<hr />');
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push(`<blockquote>${renderMarkdown(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    if (isListLine(line)) {
      const list = collectList(lines, index);
      blocks.push(renderListBlock(list.items, list.ordered));
      index = list.nextIndex;
      continue;
    }

    if (isTableStart(lines, index)) {
      const table = collectTable(lines, index);
      blocks.push(renderTableBlock(table.header, table.rows));
      index = table.nextIndex;
      continue;
    }

    const paragraphLines = [];
    while (index < lines.length) {
      const current = lines[index];
      if (!current.trim()) {
        index += 1;
        break;
      }
      if (
        /^```/.test(current) ||
        /^(#{1,6})\s+/.test(current) ||
        /^>\s?/.test(current) ||
        /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(current) ||
        isListLine(current) ||
        isTableStart(lines, index)
      ) {
        break;
      }
      paragraphLines.push(current);
      index += 1;
    }
    blocks.push(`<p>${renderInlineMarkdown(paragraphLines.join('\n'))}</p>`);
  }

  const rendered = blocks.join('');
  return writeLruCache(state.markdownCache, cacheKey, rendered);
}

function renderInlineMarkdown(text, cacheScope = '') {
  const normalized = String(text || '');
  const cacheKey = `inline:${cacheScope || 'global'}:${hashText(normalized)}`;
  const cached = readLruCache(state.inlineMarkdownCache, cacheKey);
  if (typeof cached === 'string') {
    return cached;
  }
  const tokenStore = [];
  let value = escapeHtml(normalized);

  value = value.replace(/`([^`\n]+)`/g, (_, code) => stashHtmlToken(tokenStore, `<code>${code}</code>`));

  value = value.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, href) => {
    return stashHtmlToken(tokenStore, renderLinkHtml(label, href));
  });

  value = value.replace(/(^|[\s(])((?:https?:\/\/|mailto:)[^\s<]+)/g, (match, prefix, href) => {
    return `${prefix}${stashHtmlToken(tokenStore, renderLinkHtml(href, href))}`;
  });

  value = value
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

  value = value.replace(/\n/g, '<br />');
  return writeLruCache(state.inlineMarkdownCache, cacheKey, restoreHtmlTokens(value, tokenStore));
}

function renderLinkHtml(label, href) {
  const safeHref = sanitizeHref(href);
  const text = escapeHtml(label);
  if (!safeHref) {
    return text;
  }
  return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noreferrer noopener">${text}</a>`;
}

function sanitizeHref(href) {
  try {
    const url = new URL(href, window.location.href);
    if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
      return url.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function stashHtmlToken(tokenStore, html) {
  const token = `\u0000${tokenStore.length}\u0000`;
  tokenStore.push(html);
  return token;
}

function restoreHtmlTokens(value, tokenStore) {
  return value.replace(/\u0000(\d+)\u0000/g, (_, index) => tokenStore[Number(index)] || '');
}

function renderCodeBlock(language, code) {
  const label = language || 'text';
  return `
    <div class="markdown-codeblock">
      <div class="markdown-codebar">
        <span class="markdown-codelang">${escapeHtml(label)}</span>
        <button class="markdown-copy-button" type="button" data-copied-label="Copied">Copy code</button>
      </div>
      <pre><code class="language-${escapeHtml(label)}">${escapeHtml(code)}</code></pre>
    </div>
  `;
}

function isListLine(line) {
  return /^\s*(?:[-*+]\s+|\d+\.\s+)/.test(line);
}

function collectList(lines, startIndex) {
  const items = [];
  const ordered = /^\s*\d+\.\s+/.test(lines[startIndex] || '');
  let index = startIndex;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      break;
    }
    if (!isListLine(line)) {
      break;
    }
    const content = line.replace(/^\s*(?:[-*+]|\d+\.)\s+/, '');
    const taskMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
    if (taskMatch) {
      items.push({
        checked: taskMatch[1].toLowerCase() === 'x',
        text: taskMatch[2],
      });
    } else {
      items.push(content);
    }
    index += 1;
  }

  return { items, ordered, nextIndex: index };
}

function renderListBlock(items, ordered) {
  const tag = ordered ? 'ol' : 'ul';
  const body = items
    .map((item) => {
      if (typeof item === 'object' && item !== null && Object.prototype.hasOwnProperty.call(item, 'checked')) {
        const marker = item.checked ? 'checked' : '';
        return `<li class="task-list-item"><label class="task-list-row"><input type="checkbox" disabled ${marker} /><span>${renderInlineMarkdown(item.text || '')}</span></label></li>`;
      }
      return `<li>${renderInlineMarkdown(String(item || ''))}</li>`;
    })
    .join('');
  return `<${tag}>${body}</${tag}>`;
}

function isTableStart(lines, index) {
  if (index + 1 >= lines.length) {
    return false;
  }
  const header = lines[index];
  const divider = lines[index + 1];
  return header.includes('|') && /^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(divider);
}

function collectTable(lines, startIndex) {
  const header = splitTableRow(lines[startIndex]);
  const rows = [];
  let index = startIndex + 2;
  while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
    rows.push(splitTableRow(lines[index]));
    index += 1;
  }
  return { header, rows, nextIndex: index };
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function renderTableBlock(header, rows) {
  const head = header.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="markdown-table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function copyTextToClipboard(value) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }

  return new Promise((resolve, reject) => {
    try {
      const input = document.createElement('textarea');
      input.value = value;
      input.setAttribute('readonly', 'readonly');
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      resolve();
    } catch (error) {
      reject(error);
    }
  });
}

function summarizeAssistantOutput(value) {
  return String(value || '')
    .replace(/```[\s\S]*?```/g, '[code]')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6})\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/_([^_\n]+)_/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTheme(value) {
  return ['light', 'dark', 'system'].includes(value) ? value : 'light';
}

function resolveThemeMode(theme) {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
}

function getAppearancePreviewModel() {
  const resolvedTheme = resolveThemeMode(state.theme);
  return {
    selectedTheme: state.theme,
    resolvedTheme,
    surface: resolvedTheme === 'dark' ? 'sidebar-elevated' : 'paper',
    accent: readCssVar('--blue-300') || '#3B82F6',
    background: readCssVar('--gray-0') || '#FFFFFF',
    foreground: readCssVar('--gray-900') || '#171717',
    contrast: resolvedTheme === 'dark' ? '68' : '45',
    preset: 'Codex Remote',
    fontUi: formatFontStackForSettings(
      readCssVar('--font-sans') || 'SF Pro Text, Segoe UI, Helvetica Neue, sans-serif'
    ),
    fontCode: formatFontStackForSettings(
      readCssVar('--font-mono') || 'SFMono-Regular, Cascadia Code, Consolas, monospace'
    ),
  };
}

function setSettingsSection(section) {
  const nextSection = normalizeSettingsSection(section, isMobileSettingsLayout() ? 'home' : 'general');
  state.settingsSection = nextSection;
  if (nextSection !== 'home') {
    persistState();
  }
  if (['git', 'environment', 'worktree'].includes(nextSection)) {
    void ensureSelectedGitContextLoaded({ force: false }).catch(() => {});
  }
  renderSettingsState();
}

function toggleSettings(open, section = '') {
  if (open && section) {
    state.settingsSection = normalizeSettingsSection(section, isMobileSettingsLayout() ? 'home' : 'general');
    if (state.settingsSection !== 'home') {
      persistState();
    }
  } else if (open) {
    state.settingsSection = isMobileSettingsLayout() ? 'home' : normalizeSettingsSection(state.settingsSection, 'general');
  }
  if (open) {
    closeMobileSettingsMenu();
    closeMobileSidebar();
    if (!previewMode && state.remoteSessionId) {
      loadArchivedThreads({ silent: true }).catch((error) => appendLog(`load archived threads failed: ${error.message}`));
    }
    if (['git', 'environment', 'worktree'].includes(state.settingsSection)) {
      void ensureSelectedGitContextLoaded({ force: false }).catch(() => {});
    }
  }
  els['settings-overlay'].classList.toggle('hidden', !open);
  renderSettingsState();
}

function renderSettingsState() {
  const mobileLayout = isMobileSettingsLayout();
  let activeSection = normalizeSettingsSection(state.settingsSection || '', mobileLayout ? 'home' : 'general');
  if (!mobileLayout && activeSection === 'home') {
    activeSection = 'general';
  }
  state.settingsSection = activeSection;
  for (const button of document.querySelectorAll('[data-settings-section]')) {
    const isActive = button.dataset.settingsSection === activeSection;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }
  for (const panel of document.querySelectorAll('[data-settings-panel]')) {
    panel.classList.toggle('hidden', panel.dataset.settingsPanel !== activeSection);
  }
  document.body.dataset.settingsSection = activeSection;
  document.body.dataset.settingsMobileView = mobileLayout ? (activeSection === 'home' ? 'home' : 'detail') : 'desktop';
  const meta = getSettingsSectionMeta(activeSection);
  if (els['settings-mobile-title']) {
    els['settings-mobile-title'].textContent = meta.mobileTitle;
  }
  if (els['settings-mobile-back-button']) {
    els['settings-mobile-back-button'].setAttribute('aria-label', activeSection === 'home' ? 'Close settings' : 'Back to settings');
  }
  renderAccountSettings();
  renderAppearanceSettings();
  renderConnectionSettings();
  renderEnvironmentSettings();
  renderGitSettings();
  renderWorktreeSettings();
  renderArchivedThreadList();
}

function renderAppearanceSettings() {
  if (els['theme-select']) {
    els['theme-select'].value = state.theme;
  }
  for (const button of document.querySelectorAll('[data-theme-option]')) {
    const isActive = normalizeTheme(button.dataset.themeOption || '') === state.theme;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }

  const preview = getAppearancePreviewModel();
  const textTargets = [
    ['appearance-preview-mode', preview.selectedTheme],
    ['appearance-preview-surface', preview.surface],
    ['appearance-preview-accent', preview.accent],
    ['appearance-preview-contrast', preview.contrast],
    ['appearance-preview-background', preview.background],
    ['appearance-preview-foreground', preview.foreground],
    ['appearance-preview-preset', preview.preset],
    ['appearance-accent-value', preview.accent],
    ['appearance-background-value', preview.background],
    ['appearance-foreground-value', preview.foreground],
    ['appearance-font-ui', preview.fontUi],
    ['appearance-font-code', preview.fontCode],
  ];
  for (const [id, value] of textTargets) {
    const node = document.getElementById(id);
    if (node) {
      node.textContent = value;
    }
  }

  const swatchTargets = [
    ['appearance-accent-swatch', preview.accent],
    ['appearance-background-swatch', preview.background],
    ['appearance-foreground-swatch', preview.foreground],
  ];
  for (const [id, color] of swatchTargets) {
    const node = document.getElementById(id);
    if (node) {
      node.style.background = color;
      node.style.borderColor = color.toLowerCase() === '#ffffff' ? 'rgba(24, 24, 24, 0.12)' : 'transparent';
    }
  }
}

function setNodeText(id, value) {
  const node = document.getElementById(id);
  if (node) {
    node.textContent = value;
  }
}

function setNodeDisabled(id, disabled) {
  const node = document.getElementById(id);
  if (node) {
    node.disabled = Boolean(disabled);
  }
}

function formatDateTimeLabel(value) {
  if (!value) {
    return 'Not available';
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return String(value);
  }
  return new Date(timestamp).toLocaleString();
}

function previewSecret(value, { start = 8, end = 4 } = {}) {
  const text = String(value || '').trim();
  if (!text) {
    return 'not signed in';
  }
  if (text.length <= start + end + 1) {
    return text;
  }
  return `${text.slice(0, start)}...${text.slice(-end)}`;
}

function sortRemoteSessions(sessions) {
  return (Array.isArray(sessions) ? sessions : [])
    .slice()
    .sort(
      (left, right) =>
        Date.parse(right?.lastActivityAt || right?.createdAt || 0) -
        Date.parse(left?.lastActivityAt || left?.createdAt || 0)
    );
}

function rememberRemoteSession(session) {
  if (!session?.remoteSessionId) {
    return;
  }
  const existing = state.activeSessions.filter((entry) => entry?.remoteSessionId !== session.remoteSessionId);
  state.activeSessions = sortRemoteSessions([session, ...existing]);
}

function applyMobileProfilePayload(payload = {}) {
  state.currentUser = payload.user || state.currentUser || null;
  state.currentClient = payload.client || state.currentClient || null;
  state.devices = Array.isArray(payload.devices) ? payload.devices : state.devices;
  state.activeSessions = sortRemoteSessions(payload.sessions || state.activeSessions);
}

function renderAccountSettings() {
  const user = state.currentUser || null;
  const client = state.currentClient || null;
  const status = state.mobileToken ? 'signed in' : 'idle';

  setNodeText('account-display-name', user?.displayName || state.displayName || 'Not signed in');
  setNodeText('account-status-badge', status);
  setNodeText('account-user-id', user?.userId || 'none');
  setNodeText('account-created-at', formatDateTimeLabel(user?.createdAt));
  setNodeText('account-client-name', client?.clientName || state.clientName || 'Web Remote');
  setNodeText('account-client-updated-at', formatDateTimeLabel(client?.updatedAt || client?.createdAt));
  setNodeText('account-device-count', String(state.devices.length || user?.deviceCount || 0));
  setNodeText('account-session-count', String(state.activeSessions.length));
  setNodeText('account-token-preview', previewSecret(state.mobileToken));
  setNodeText('account-control-url', state.controlUrl || 'not set');

  setNodeDisabled('account-export-button', !state.mobileToken);
  setNodeDisabled('account-clear-button', !state.mobileToken && !state.selectedDeviceId);
}

function renderConnectionSettings() {
  const selectedSession = state.activeSessions.find((session) => session?.remoteSessionId === state.remoteSessionId) || null;
  setNodeText('connection-session-created', formatDateTimeLabel(selectedSession?.createdAt));
  setNodeText('connection-session-last-activity', formatDateTimeLabel(selectedSession?.lastActivityAt));
  setNodeText('connection-session-count', String(state.activeSessions.length));
  setNodeDisabled('session-repair-button', !state.mobileToken || !state.selectedDeviceId);
  setNodeDisabled('session-disconnect-button', !state.remoteSessionId);
}

function renderEnvironmentSettings() {
  const thread = state.selectedThread || null;
  setNodeText('settings-environment-project', state.selectedProjectPath || 'No project selected');
  setNodeText('settings-environment-workspace', thread?.cwd || 'Waiting for a thread');
  setNodeText('settings-environment-device', state.selectedDeviceId || 'none');
  setNodeText('settings-environment-session', state.remoteSessionId || 'none');
  setNodeText('settings-environment-thread', state.selectedThreadId || 'none');
}

function renderGitSettings() {
  const thread = state.selectedThread || null;
  const context = getSelectedGitContext();
  const currentWorktree = getCurrentWorktreeRecord(context);
  const hasGit = Boolean(state.remoteSessionId && state.selectedThreadId && context && !context.error && context.repoRoot);
  const diffSummary = getThreadAggregateChangeSummary(thread) || getCachedGitDiffForThread(thread)?.summary || null;
  const diffLabel = diffSummary
    ? `+${formatDiffCount(diffSummary.linesAdded)} · -${formatDiffCount(diffSummary.linesDeleted)}`
    : 'Open thread diff';

  setNodeText('settings-git-repo-title', hasGit ? basenamePath(context.repoRoot) || context.repoRoot : 'No active repository');
  setNodeText('settings-git-status-badge', hasGit ? formatGitStatusLabel(context) : 'idle');
  setNodeText(
    'settings-git-summary-text',
    hasGit
      ? `${context.currentBranch || 'Detached HEAD'} · ${currentWorktree?.label || 'Current worktree'}`
      : 'Select a git-backed thread to open branch, diff, and commit tools.'
  );
  setNodeText('settings-git-branch-copy', hasGit ? context.currentBranch || 'Detached HEAD' : 'Unavailable');
  setNodeText('settings-git-worktree-copy', hasGit ? currentWorktree?.label || 'Current worktree' : 'Unavailable');
  setNodeText(
    'settings-git-commit-copy',
    hasGit ? formatGitStatusLabel(context) : 'Unavailable'
  );
  setNodeText('settings-git-diff-copy', diffLabel);

  for (const id of [
    'settings-git-branch-button',
    'settings-git-worktree-button',
    'settings-git-commit-button',
    'settings-git-diff-button',
  ]) {
    setNodeDisabled(id, !hasGit && id !== 'settings-git-diff-button');
  }
  setNodeDisabled('settings-git-diff-button', !thread?.id);
}

function renderWorktreeSettings() {
  const context = getSelectedGitContext();
  const currentWorktree = getCurrentWorktreeRecord(context);
  const hasGit = Boolean(state.remoteSessionId && state.selectedThreadId && context && !context.error && context.repoRoot);
  const title = hasGit
    ? currentWorktree?.isMain
      ? `Local checkout · ${basenamePath(context.repoRoot) || context.repoRoot}`
      : currentWorktree?.label || currentWorktree?.path || 'Current worktree'
    : 'No active worktree';
  const summary = hasGit
    ? `${context.worktrees?.length || 0} worktrees · ${context.currentBranch || 'Detached HEAD'}`
    : 'Select a git-backed thread to manage its worktree.';

  setNodeText('settings-worktree-title', title);
  setNodeText('settings-worktree-badge', hasGit ? 'ready' : 'idle');
  setNodeText('settings-worktree-summary-text', summary);
  setNodeText(
    'settings-worktree-fork-copy',
    hasGit ? `Create from ${context.currentBranch || 'current branch'}` : 'Create a parallel checkout'
  );
  setNodeText(
    'settings-worktree-handoff-copy',
    hasGit ? (currentWorktree?.isMain ? 'Already in local checkout' : 'Move into the local checkout') : 'Move to the local checkout'
  );
  setNodeDisabled('settings-worktree-fork-button', !hasGit);
  setNodeDisabled('settings-worktree-handoff-button', !hasGit);
}

function connectionDiagnosticHint() {
  const selectedDevice = getSelectedDevice();
  const onlineDevices = state.devices.filter((device) => device.online);
  if (!state.mobileToken) {
    return 'Create an identity first, then pair with Gy4090.';
  }
  if (!state.devices.length) {
    return 'No devices came back from /api/mobile/me yet. Pair the desktop, then click Refresh devices.';
  }
  if (!selectedDevice) {
    return onlineDevices.length
      ? 'Select the online desktop, then click Connect device.'
      : 'Your paired desktops are currently offline.';
  }
  if (!selectedDevice.online) {
    return 'The selected desktop is offline. Restart the public desktop agent or choose another device.';
  }
  if (!state.remoteSessionId) {
    return 'The desktop is visible. Click Connect device to open the remote session.';
  }
  if (!state.selectedThreadId) {
    return 'Connection is live. Pick a thread from the left rail to continue.';
  }
  return 'Remote session is connected and ready.';
}

function renderConnectionDiagnostics() {
  const summary = els['connection-diagnostic-summary'];
  const eventLog = els['event-log'];
  if (!summary && !eventLog) {
    return;
  }

  const selectedDevice = getSelectedDevice();
  const onlineCount = state.devices.filter((device) => device.online).length;
  const lines = [
    `Control plane: ${state.controlUrl || 'not set'}`,
    `Identity: ${state.currentUser?.displayName || (state.mobileToken ? 'signed in' : 'not signed in')}`,
    `Client: ${state.currentClient?.clientName || state.clientName || 'unknown'}`,
    `Paired devices: ${state.devices.length}${state.devices.length ? ` (${onlineCount} online)` : ''}`,
    `Active sessions: ${state.activeSessions.length}`,
    `Selected device: ${selectedDevice?.deviceName || state.selectedDeviceId || 'none'}`,
    `Remote session: ${state.remoteSessionId || 'none'}`,
    `Next step: ${connectionDiagnosticHint()}`,
  ];

  if (summary) {
    summary.textContent = lines.join('\n');
  }
  if (eventLog) {
    eventLog.textContent = state.logLines.length
      ? state.logLines.join('\n')
      : 'No connection events yet.';
  }
}

function renderArchivedThreadList() {
  const container = els['archived-thread-list'];
  if (!container) {
    return;
  }

  container.textContent = '';
  if (!state.remoteSessionId) {
    container.className = 'archived-thread-list empty-state';
    container.textContent = previewMode ? 'Preview archived threads appear here.' : 'Connect a device to load archived threads.';
    return;
  }

  if (!state.archivedThreads.length) {
    container.className = 'archived-thread-list empty-state';
    container.textContent = 'No archived threads yet.';
    return;
  }

  container.className = 'archived-thread-list';
  for (const thread of sortThreads(state.archivedThreads)) {
    const row = document.createElement('div');
    row.className = 'archived-thread-row';

    const copy = document.createElement('div');
    copy.className = 'archived-thread-copy';
    copy.innerHTML = `
      <div class="archived-thread-name">${escapeHtml(getThreadDisplayName(thread))}</div>
      <div class="archived-thread-meta">${escapeHtml(basenamePath(thread.cwd || 'workspace'))} · ${escapeHtml(formatRelativeTime(resolveThreadSortValue(thread)))}</div>
    `;

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'panel-button';
    action.textContent = 'Restore';
    action.addEventListener('click', () => {
      restoreArchivedThread(thread.id).catch((error) => appendLog(`restore failed: ${error.message}`));
    });

    row.appendChild(copy);
    row.appendChild(action);
    container.appendChild(row);
  }
}

function installViewportObservers() {
  const mediaQuery = window.matchMedia('(max-width: 920px)');
  const syncLayout = () => {
    if (!mediaQuery.matches) {
      state.mobileSidebarOpen = false;
      state.mobileSettingsMenuOpen = false;
    }
    if (!els['settings-overlay']?.classList.contains('hidden')) {
      renderSettingsState();
    }
    renderMobileSidebarState();
    renderMobileSettingsMenuState();
  };
  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', syncLayout);
  } else {
    window.addEventListener('resize', syncLayout);
  }
  syncLayout();
}

function isMobileViewport() {
  return window.matchMedia('(max-width: 920px)').matches;
}

function toggleMobileSidebar(focus = 'threads') {
  if (!isMobileViewport()) {
    return;
  }
  const nextOpen = !(state.mobileSidebarOpen && state.mobileDrawerFocus === 'threads');
  setMobileSidebar(nextOpen, focus);
}

function closeMobileSidebar() {
  if (!state.mobileSidebarOpen) {
    return;
  }
  setMobileSidebar(false, state.mobileDrawerFocus);
}

function setMobileSidebar(open, focus = state.mobileDrawerFocus || 'threads') {
  state.mobileSidebarOpen = Boolean(open) && isMobileViewport();
  state.mobileDrawerFocus = 'threads';
  if (state.mobileSidebarOpen) {
    closeMobileSettingsMenu();
  }
  renderMobileSidebarState();
  if (!state.mobileSidebarOpen) {
    return;
  }
  window.requestAnimationFrame(() => {
    els['threads-list']?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}

function renderMobileSidebarState() {
  const open = state.mobileSidebarOpen && isMobileViewport();
  document.body.dataset.mobileSidebar = open ? 'open' : 'closed';
  document.body.dataset.mobileDrawerFocus = state.mobileDrawerFocus || 'threads';
  els['mobile-sidebar-button']?.setAttribute('aria-pressed', String(open && state.mobileDrawerFocus === 'threads'));
  els['mobile-settings-button']?.setAttribute('aria-pressed', 'false');
  els['mobile-sidebar-backdrop']?.setAttribute('aria-hidden', String(!open));
}

function syncPromptHeight() {
  const input = els['prompt-input'];
  if (!input) {
    return;
  }
  const minHeight = isMobileViewport() ? 24 : 24;
  const maxHeight = isMobileViewport() ? 120 : 220;
  input.style.height = '0px';
  input.style.height = `${Math.max(minHeight, Math.min(input.scrollHeight, maxHeight))}px`;
}

async function createIdentity() {
  if (previewMode) {
    appendLog('preview mode uses a local fake identity');
    return;
  }

  syncInputsToState();
  const payload = await apiPost(
    '/api/mobile/auth/anonymous',
    {
      clientName: state.clientName,
      displayName: state.displayName,
    },
    { allowAnonymous: true }
  );
  state.mobileToken = payload.mobileToken || '';
  state.currentUser = payload.user || null;
  state.currentClient = payload.client || {
    clientName: state.clientName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.activeSessions = [];
  state.devices = [];
  resetSessionState();
  persistState();
  appendLog(`created mobile identity for ${state.displayName}`);
  await refreshDevices().catch(() => {});
  render();
}

async function refreshDevices() {
  if (previewMode) {
    applyPreviewState();
    appendLog('loaded preview device state');
    render();
    return;
  }

  syncInputsToState();
  ensureToken();
  const payload = await apiGet('/api/mobile/me');
  applyMobileProfilePayload(payload);
  if (!state.selectedDeviceId && state.devices[0]) {
    state.selectedDeviceId = state.devices[0].deviceId;
  }
  persistState();
  appendLog(`loaded ${state.devices.length} paired device(s)`);
  render();
}

async function pairDevice() {
  if (previewMode) {
    appendLog('preview mode does not pair real devices');
    return;
  }

  syncInputsToState();
  ensureToken();
  const pairingCode = els['pairing-code'].value.trim();
  if (!pairingCode) {
    appendLog('pairing code is required');
    return;
  }
  const payload = await apiPost('/api/mobile/pair', {
    pairingCode,
    clientName: state.clientName,
  });
  if (payload.user || payload.client) {
    applyMobileProfilePayload(payload);
  }
  appendLog(`paired device ${payload.device?.deviceId || 'unknown'}`);
  await refreshDevices();
}

async function disconnectRemoteSessionById(
  remoteSessionId,
  { silent = false, expectedMissing = false } = {}
) {
  const targetSessionId = String(remoteSessionId || '').trim();
  if (!targetSessionId) {
    return false;
  }

  try {
    await apiPost(`/api/mobile/sessions/${targetSessionId}/disconnect`, {});
  } catch (error) {
    if (expectedMissing && /remote_session_not_found/i.test(String(error?.message || ''))) {
      state.activeSessions = state.activeSessions.filter(
        (session) => session?.remoteSessionId !== targetSessionId
      );
      return false;
    }
    throw error;
  }

  state.activeSessions = state.activeSessions.filter(
    (session) => session?.remoteSessionId !== targetSessionId
  );
  if (!silent) {
    appendLog(`disconnected remote session ${targetSessionId}`);
  }
  return true;
}

async function connectSelectedDevice() {
  if (previewMode) {
    applyPreviewState();
    appendLog('opened preview remote session');
    render();
    return;
  }

  syncInputsToState();
  ensureToken();
  const selectedDevice = getSelectedDevice();
  if (!selectedDevice) {
    appendLog('select a device first');
    return;
  }
  if (!selectedDevice.online) {
    appendLog('selected desktop is offline');
    render();
    return;
  }

  const previousRemoteSessionId = state.remoteSessionId;
  closeEventStream();
  resetSessionState();
  render();

  const payload = await apiPost('/api/mobile/sessions', {
    deviceId: state.selectedDeviceId,
  });
  state.remoteSessionId = payload.session?.remoteSessionId || '';
  rememberRemoteSession(payload.session);
  if (previousRemoteSessionId && previousRemoteSessionId !== state.remoteSessionId) {
    try {
      await disconnectRemoteSessionById(previousRemoteSessionId, {
        silent: true,
        expectedMissing: true,
      });
    } catch (error) {
      appendLog(`previous session cleanup skipped: ${error.message}`);
    }
  }
  openEventStream();
  appendLog(`opened remote session ${state.remoteSessionId}`);
  await loadThreads({ resumeSelection: true, autoLoadSelected: false });
  ensureModelCatalogLoaded().catch((error) => {
    appendLog(`model preload skipped: ${error.message}`);
  });
  appendLog('session ready; select a thread to load history');
}

async function repairConnection() {
  if (previewMode) {
    appendLog('preview mode does not repair live connections');
    return;
  }

  syncInputsToState();
  ensureToken();
  appendLog('repairing connection');
  await refreshDevices();
  if (!state.selectedDeviceId) {
    throw new Error('select a device first');
  }
  if (state.remoteSessionId) {
    const previousRemoteSessionId = state.remoteSessionId;
    try {
      await recoverRemoteSession({
        reason: 'manual repair requested',
        threadId: state.selectedThreadId,
        replaceExistingSessionId: previousRemoteSessionId,
      });
      appendLog('remote session repaired');
      return;
    } catch (error) {
      appendLog(`session recovery fallback: ${error.message}`);
    }
  }
  await connectSelectedDevice();
}

async function disconnectCurrentSession() {
  if (previewMode) {
    appendLog('preview mode does not disconnect live sessions');
    return;
  }

  const remoteSessionId = state.remoteSessionId;
  if (!remoteSessionId) {
    appendLog('no remote session to disconnect');
    return;
  }

  await disconnectRemoteSessionById(remoteSessionId, { silent: true });
  resetSessionState();
  persistState();
  render();
  appendLog(`disconnected remote session ${remoteSessionId}`);
}

async function exportAccountProfile() {
  syncInputsToState();
  ensureToken();
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    controlUrl: state.controlUrl,
    clientName: state.clientName,
    displayName: state.displayName,
    mobileToken: state.mobileToken,
    selectedDeviceId: state.selectedDeviceId,
  };
  const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `codex-remote-profile-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  appendLog('exported local account profile');
}

async function importAccountProfile(file) {
  const text = await file.text();
  const payload = JSON.parse(text);
  if (!payload || typeof payload !== 'object') {
    throw new Error('invalid profile file');
  }
  if (!payload.mobileToken) {
    throw new Error('profile is missing mobileToken');
  }

  state.controlUrl = String(payload.controlUrl || state.controlUrl || '').trim().replace(/\/$/, '') || state.controlUrl;
  state.clientName = String(payload.clientName || state.clientName || '').trim() || state.clientName;
  state.displayName = String(payload.displayName || state.displayName || '').trim() || state.displayName;
  state.mobileToken = String(payload.mobileToken || '').trim();
  state.selectedDeviceId = String(payload.selectedDeviceId || '').trim();
  state.currentUser = null;
  state.currentClient = null;
  state.activeSessions = [];
  resetSessionState();
  persistState();
  restoreState();
  render();
  appendLog('imported local account profile');
  await initializeRealBackend();
}

function clearAccountProfile() {
  resetSessionState();
  clearStoredIdentity();
  render();
  appendLog('cleared local account profile');
}

async function loadModelCatalog() {
  if (previewMode) {
    state.availableModels = previewModelCatalog.slice();
    if (!state.selectedModel) {
      state.selectedModel = pickDefaultModel(state.availableModels)?.model || '';
    }
    syncSelectedReasoningEffort();
    render();
    return;
  }

  ensureSession();
  const response = await sendRequest('model/list', {
    includeHidden: false,
    cursor: null,
    limit: 100,
  });
  const models = response?.payload?.result?.data || [];
  const seenModels = new Set();
  state.availableModels = models.filter((entry) => {
    if (!entry?.model || entry.hidden || entry.isHidden || seenModels.has(entry.model)) {
      return false;
    }
    seenModels.add(entry.model);
    return true;
  });
  if (!state.selectedModel) {
    state.selectedModel = pickDefaultModel(state.availableModels)?.model || '';
  }
  syncSelectedReasoningEffort();
  persistState();
  render();
}

async function ensureModelCatalogLoaded() {
  if (previewMode || !state.remoteSessionId || state.availableModels.length) {
    return;
  }
  await loadModelCatalog();
}

function getCachedThread(threadId) {
  if (!threadId) {
    return null;
  }
  return state.threadCache.get(threadId) || null;
}

function getCachedThreadMode(threadId) {
  return state.threadCacheModes.get(threadId) === 'full' ? 'full' : 'preview';
}

function cacheThread(thread, { historyMode = 'full' } = {}) {
  if (!thread?.id) {
    return;
  }
  state.threadCache.set(thread.id, thread);
  state.threadCacheModes.set(thread.id, historyMode === 'full' ? 'full' : 'preview');
}

function clearSelectedThreadRefreshTimer() {
  if (state.selectedThreadRefreshTimer) {
    window.clearTimeout(state.selectedThreadRefreshTimer);
    state.selectedThreadRefreshTimer = null;
  }
}

function clearSelectedThreadHistoryWarmTimer() {
  if (state.selectedThreadHistoryWarmTimer) {
    window.clearTimeout(state.selectedThreadHistoryWarmTimer);
    state.selectedThreadHistoryWarmTimer = null;
  }
  state.selectedThreadHistoryWarmThreadId = '';
}

function clearTranscriptHydrationTimer() {
  if (state.transcriptHydrationTimer) {
    window.clearTimeout(state.transcriptHydrationTimer);
    state.transcriptHydrationTimer = null;
  }
}

function isTranscriptInteractionRecent() {
  return Date.now() - Number(state.lastTranscriptUserScrollAt || 0) < transcriptHistoryInteractionQuietMs;
}

function isReviewingTranscriptHistory() {
  return state.selectedThreadHistoryMode === 'full' && !state.transcriptAutoStick;
}

function shouldDeferHeavyTranscriptWork() {
  return Boolean(state.selectedThreadId && (isReviewingTranscriptHistory() || isTranscriptInteractionRecent()));
}

function shouldDeferSelectedThreadRefresh() {
  if (!shouldDeferHeavyTranscriptWork()) {
    return false;
  }
  return !selectedThreadNeedsLiveConsistency();
}

function markSelectedThreadRefreshDeferred() {
  if (!previewMode && state.selectedThreadId) {
    state.selectedThreadRefreshDeferred = true;
  }
}

function flushDeferredSelectedThreadRefresh(options = {}) {
  const { force = false } = options;
  if (
    previewMode ||
    !state.selectedThreadRefreshDeferred ||
    !state.remoteSessionId ||
    !state.selectedThreadId ||
    ((!force && state.selectedThreadPollInFlight) ||
      (!force && state.threadLoadingId === state.selectedThreadId) ||
      (!force && shouldDeferSelectedThreadRefresh()))
  ) {
    return;
  }
  state.selectedThreadRefreshDeferred = false;
  const refreshPromise = selectedThreadNeedsLiveConsistency()
    ? refreshCurrentThreadResumeFromServer({ force: true })
    : state.selectedThreadHistoryMode === 'full'
      ? refreshCurrentThreadFromServer({ force: true })
      : refreshCurrentThreadPreviewFromServer({ force: true });
  refreshPromise.catch((error) => appendLog(`deferred refresh failed: ${error.message}`));
}

function queueTranscriptHydration(thread, turns, hydrationToken, delay = 32) {
  clearTranscriptHydrationTimer();
  state.transcriptPendingHydration = {
    thread,
    turns,
    hydrationToken,
  };
  state.transcriptHydrationTimer = window.setTimeout(() => {
    state.transcriptHydrationTimer = null;
    flushDeferredTranscriptHydration();
  }, Math.max(0, delay));
}

function flushDeferredTranscriptHydration(options = {}) {
  const { force = false } = options;
  const pending = state.transcriptPendingHydration;
  if (!pending) {
    return;
  }
  if (!force && shouldDeferHeavyTranscriptWork()) {
    queueTranscriptHydration(pending.thread, pending.turns, pending.hydrationToken, selectedThreadRefreshDeferMs);
    return;
  }
  if (
    state.transcriptHydrationToken !== pending.hydrationToken ||
    state.selectedThreadId !== pending.thread?.id
  ) {
    state.transcriptPendingHydration = null;
    return;
  }
  state.transcriptPendingHydration = null;
  rebuildSelectedThreadTranscript(buildTranscript({ ...pending.thread, turns: pending.turns }));
  reconcileTranscriptRuntimeState(state.selectedThread || pending.thread, getThreadRuntimeStatus(state.selectedThread || pending.thread));
  state.transcriptHydrating = false;
  render(transcriptMetricsRenderDirtyFlags, 'hydrate-thread-transcript');
}

function scheduleSelectedThreadRefresh({ delay = selectedThreadRefreshBurstMs } = {}) {
  if (previewMode || !state.remoteSessionId || !state.selectedThreadId) {
    return;
  }
  if (shouldDeferSelectedThreadRefresh()) {
    markSelectedThreadRefreshDeferred();
    return;
  }
  clearSelectedThreadRefreshTimer();
  const threadId = state.selectedThreadId;
  const loadSequence = state.threadLoadSequence;
  state.selectedThreadRefreshTimer = window.setTimeout(() => {
    state.selectedThreadRefreshTimer = null;
    if (
      threadId !== state.selectedThreadId ||
      loadSequence !== state.threadLoadSequence ||
      state.selectedThreadPollInFlight ||
      state.threadLoadingId === threadId
    ) {
      return;
    }
    const refreshPromise = selectedThreadNeedsLiveConsistency()
      ? refreshCurrentThreadResumeFromServer({ force: true })
      : state.selectedThreadHistoryMode === 'full'
        ? refreshCurrentThreadFromServer({ force: true })
        : refreshCurrentThreadPreviewFromServer({ force: true });
    refreshPromise.catch((error) => appendLog(`refresh preview failed: ${error.message}`));
  }, Math.max(0, delay));
}

function scheduleSelectedThreadHistoryWarmup(thread) {
  if (
    previewMode ||
    !state.remoteSessionId ||
    !thread?.id ||
    thread.id !== state.selectedThreadId ||
    state.selectedThreadHistoryMode !== 'preview' ||
    state.selectedThreadHistoryLoading
  ) {
    return;
  }

  const cooldownUntil = Number(state.selectedThreadHistoryWarmCooldownById[thread.id]) || 0;
  if (cooldownUntil > Date.now()) {
    return;
  }

  if (shouldDeferHeavyTranscriptWork()) {
    return;
  }

  clearSelectedThreadHistoryWarmTimer();
  const runtime = getThreadRuntimeStatus(thread);
  const delay = isRunningThread(runtime) ? selectedThreadHistoryWarmRunningDelayMs : selectedThreadHistoryWarmDelayMs;
  const loadSequence = state.threadLoadSequence;
  state.selectedThreadHistoryWarmThreadId = thread.id;
  state.selectedThreadHistoryWarmTimer = window.setTimeout(() => {
    state.selectedThreadHistoryWarmTimer = null;
    state.selectedThreadHistoryWarmThreadId = '';
    if (
      thread.id !== state.selectedThreadId ||
      loadSequence !== state.threadLoadSequence ||
      state.selectedThreadHistoryMode !== 'preview' ||
      state.selectedThreadHistoryLoading
    ) {
      return;
    }
    loadOlderMessagesForSelectedThread({ auto: true }).catch((error) => {
      appendLog(`background history load failed: ${error.message}`);
    });
  }, delay);
}

function scheduleThreadPreviewPrefetch() {
  if (previewMode || !state.remoteSessionId) {
    return;
  }

  const token = state.threadPreviewPrefetchToken + 1;
  state.threadPreviewPrefetchToken = token;
  const queue = sortThreads(state.visibleThreads)
    .filter((thread) => thread?.id && thread.id !== state.selectedThreadId && !getCachedThread(thread.id))
    .slice(0, threadPreviewPrefetchCount);

  if (!queue.length) {
    return;
  }

  const runNext = async (index) => {
    if (token !== state.threadPreviewPrefetchToken || index >= queue.length) {
      return;
    }
    const thread = queue[index];
    try {
      const response = await sendRequest('thread/read', { threadId: thread.id }, { silent: true });
      const previewThread = response?.payload?.result?.thread;
      if (token !== state.threadPreviewPrefetchToken || !previewThread?.id || previewThread.id === state.selectedThreadId) {
        return;
      }
      cacheThread(previewThread, { historyMode: 'preview' });
    } catch (error) {
      appendLog(`prefetch thread preview failed: ${error.message}`);
    }

    if (token !== state.threadPreviewPrefetchToken || index + 1 >= queue.length) {
      return;
    }
    window.setTimeout(() => {
      runNext(index + 1);
    }, threadPreviewPrefetchDelayMs);
  };

  window.setTimeout(() => {
    runNext(0);
  }, threadPreviewPrefetchDelayMs);
}

function buildThreadListParams({ archived = false } = {}) {
  return {
    archived,
    cursor: null,
    limit: 200,
    modelProviders: null,
    sortKey: 'updated_at',
  };
}

async function fetchThreadListRecords({ archived = false, silent = false } = {}) {
  const response = await sendRequest('thread/list', buildThreadListParams({ archived }), { silent });
  return response?.payload?.result?.data || [];
}

async function loadArchivedThreads({ silent = false } = {}) {
  if (previewMode) {
    state.archivedThreads = previewArchivedThreads.map((thread) => structuredClone(thread));
    renderSettingsState();
    return state.archivedThreads;
  }

  if (!state.remoteSessionId) {
    state.archivedThreads = [];
    renderSettingsState();
    return [];
  }

  const previousArchivedById = new Map(state.archivedThreads.map((thread) => [thread.id, thread]));
  const records = await fetchThreadListRecords({ archived: true, silent });
  state.archivedThreads = sortThreads(
    records.map((thread) => mergeThreadListRecord(thread, previousArchivedById.get(thread.id), getCachedThread(thread.id)))
  );
  renderSettingsState();
  return state.archivedThreads;
}

async function loadThreads({ resumeSelection = false, autoLoadSelected = true, silentArchived = true } = {}) {
  notePerfMark('threadList');
  if (previewMode) {
    state.archivedThreads = previewArchivedThreads.map((thread) => structuredClone(thread));
    render(threadStructureRenderDirtyFlags, 'preview-load-threads');
    return;
  }

  ensureSession();
  const response = await sendRequest('thread/list', buildThreadListParams({ archived: false }));
  const previousThreadsById = new Map(state.allThreads.map((thread) => [thread.id, thread]));
  const remoteThreads = (response?.payload?.result?.data || []).map((thread) =>
    mergeThreadListRecord(thread, previousThreadsById.get(thread.id), getCachedThread(thread.id))
  );
  const hasSelectedThread = Boolean(
    state.selectedThreadId && remoteThreads.some((thread) => thread.id === state.selectedThreadId)
  );
  const nextThreads =
    resumeSelection && state.selectedThread && state.selectedThreadId && !hasSelectedThread
      ? upsertThreadRecord(remoteThreads, state.selectedThread)
      : sortThreads(remoteThreads);
  state.allThreads = nextThreads;
  reconcileThreadTracking();
  syncVisibleThreads();
  appendLog(`loaded ${state.allThreads.length} thread(s)`);

  let targetThreadId = '';
  if (
    resumeSelection &&
    state.selectedThreadId &&
    state.allThreads.some((thread) => thread.id === state.selectedThreadId)
  ) {
    targetThreadId = state.selectedThreadId;
  } else if (state.visibleThreads[0]) {
    targetThreadId = state.visibleThreads[0].id;
  } else if (state.allThreads[0]) {
    targetThreadId = state.allThreads[0].id;
  }

  if (!state.selectedProjectPath && state.visibleThreads[0]) {
    state.selectedProjectPath = state.visibleThreads[0].cwd || '';
  }

  if (!targetThreadId) {
    state.selectedThreadId = '';
    state.selectedThread = null;
    state.selectedThreadCanonical = null;
    state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
    state.transcript = [];
    state.threadStatus = state.remoteSessionId ? 'not loaded' : 'idle';
  }

  render(threadStructureRenderDirtyFlags, 'load-threads');
  await loadArchivedThreads({ silent: silentArchived });
  scheduleThreadPreviewPrefetch();
  if (targetThreadId && autoLoadSelected) {
    await loadThread(targetThreadId);
  }
}

async function createNewThread(options = {}) {
  if (previewMode) {
    appendLog('preview mode keeps a static thread list');
    return;
  }

  ensureSession();
  const response = await sendRequest('thread/start', buildThreadStartParams(options));
  const thread = response?.payload?.result?.thread;
  if (!thread?.id) {
    throw new Error('thread/start did not return a thread id');
  }

  const nextThread = {
    ...thread,
    cwd: thread.cwd || String(options.cwd || '').trim() || state.selectedProjectPath,
  };
  movePendingNextTurnMode(nextThread.id);
  state.selectedThreadId = nextThread.id;
  state.selectedThread = nextThread;
  state.selectedThreadCanonical = nextThread;
  state.selectedProjectPath = nextThread.cwd || state.selectedProjectPath;
  state.allThreads = upsertThreadRecord(state.allThreads, nextThread);
  syncVisibleThreads();
  state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
  state.transcript = [];
  state.threadStatus = nextThread.status?.type || 'idle';
  state.assistantText = '';
  state.pendingAssistantId = null;
  state.activeTurnId = '';
  markThreadSeen(nextThread, { persist: false });
  render(mergeDirtyFlags(threadStructureRenderDirtyFlags, liveTranscriptRenderDirtyFlags), 'create-thread');
  closeMobileSidebar();
  closeMobileSettingsMenu();
  appendLog(`created thread ${nextThread.id}`);

  await loadThread(nextThread.id).catch(() => null);
  await loadThreads({ resumeSelection: true, autoLoadSelected: false });
}

function applyThreadNamePatch(threadId, name) {
  if (!threadId) {
    return;
  }

  const patch = { id: threadId, name };
  state.allThreads = upsertThreadRecord(state.allThreads, patch);
  state.archivedThreads = upsertThreadRecord(state.archivedThreads, patch);
  if (state.selectedThread?.id === threadId) {
    state.selectedThread = {
      ...state.selectedThread,
      name,
    };
  }
  const cachedThread = getCachedThread(threadId);
  if (cachedThread) {
    cacheThread(
      {
        ...cachedThread,
        name,
      },
      { historyMode: getCachedThreadMode(threadId) }
    );
  }
  syncVisibleThreads();
}

async function sendThreadRenameRequest(threadId, name) {
  const attempts = [
    { method: 'thread/name/set', params: { threadId, name } },
    { method: 'thread/update', params: { threadId, name } },
    { method: 'thread/rename', params: { threadId, name } },
  ];

  let lastError = null;
  for (const attempt of attempts) {
    try {
      return await sendRequest(attempt.method, attempt.params);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('thread rename failed');
}

async function renameThread(threadId, nextName) {
  const trimmedName = String(nextName || '').trim();
  if (!threadId) {
    return;
  }
  if (!trimmedName) {
    throw new Error('thread name is required');
  }

  const existingThread =
    state.allThreads.find((entry) => entry.id === threadId) ||
    state.archivedThreads.find((entry) => entry.id === threadId) ||
    (state.selectedThread?.id === threadId ? state.selectedThread : null);
  const previousName = existingThread?.name || '';

  applyThreadNamePatch(threadId, trimmedName);
  render(threadStructureRenderDirtyFlags, 'rename-thread-optimistic');

  if (previewMode) {
    appendLog(`renamed thread ${threadId}`);
    return;
  }

  try {
    const response = await sendThreadRenameRequest(threadId, trimmedName);
    const updatedThread = response?.payload?.result?.thread || null;
    if (updatedThread?.id) {
      state.allThreads = upsertThreadRecord(state.allThreads, updatedThread);
      state.archivedThreads = upsertThreadRecord(state.archivedThreads, updatedThread);
      if (state.selectedThread?.id === updatedThread.id) {
        state.selectedThread = {
          ...state.selectedThread,
          ...updatedThread,
        };
      }
      syncVisibleThreads();
    }
    appendLog(`renamed thread ${threadId}`);
    await loadThreads({ resumeSelection: true, autoLoadSelected: false, silentArchived: true }).catch(() => null);
    if (state.selectedThreadId === threadId) {
      await loadThread(threadId).catch(() => null);
    }
    render(threadStructureRenderDirtyFlags, 'rename-thread-finish');
  } catch (error) {
    applyThreadNamePatch(threadId, previousName);
    render(threadStructureRenderDirtyFlags, 'rename-thread-revert');
    throw error;
  }
}

async function openThreadRenamePrompt() {
  const threadId = state.selectedThreadId;
  if (!threadId) {
    appendLog('select a thread first');
    return;
  }

  const thread =
    state.selectedThread ||
    state.allThreads.find((entry) => entry.id === threadId) ||
    state.archivedThreads.find((entry) => entry.id === threadId) ||
    null;
  const currentName = getThreadDisplayName(thread);
  const nextName = window.prompt('Rename thread', currentName);
  if (nextName == null) {
    return;
  }
  await renameThread(threadId, nextName);
}

async function archiveThread(threadId) {
  if (!threadId) {
    return;
  }
  if (threadId === state.selectedThreadId) {
    closeThreadDiffPanel();
  }
  if (previewMode) {
    const thread = state.allThreads.find((entry) => entry.id === threadId);
    if (!thread) {
      return;
    }
    state.archivedThreads = upsertThreadRecord(state.archivedThreads, { ...thread, archived: true });
    state.allThreads = state.allThreads.filter((entry) => entry.id !== threadId);
    syncVisibleThreads();
    if (state.selectedThreadId === threadId) {
      state.selectedThreadId = '';
      state.selectedThread = null;
      state.transcript = [];
      state.threadStatus = 'not loaded';
    }
    render(threadAndTranscriptRenderDirtyFlags, 'preview-archive-thread');
    return;
  }

  await sendRequest('thread/archive', { threadId });
  appendLog(`archived thread ${threadId}`);
  await loadThreads({ resumeSelection: false, autoLoadSelected: true, silentArchived: true });
}

async function restoreArchivedThread(threadId) {
  if (!threadId) {
    return;
  }
  if (previewMode) {
    const thread = state.archivedThreads.find((entry) => entry.id === threadId);
    if (!thread) {
      return;
    }
    state.archivedThreads = state.archivedThreads.filter((entry) => entry.id !== threadId);
    state.allThreads = upsertThreadRecord(state.allThreads, { ...thread, archived: false });
    syncVisibleThreads();
    render(threadStructureRenderDirtyFlags, 'preview-restore-thread');
    return;
  }

  await sendRequest('thread/unarchive', { threadId });
  appendLog(`restored thread ${threadId}`);
  await loadThreads({ resumeSelection: true, autoLoadSelected: false, silentArchived: true });
}

async function loadThread(threadId) {
  if (previewMode) {
    const thread = state.allThreads.find((entry) => entry.id === threadId);
    if (!thread) {
      throw new Error('preview thread not found');
    }
    state.selectedThreadId = thread.id;
    state.selectedThread = thread;
    state.selectedThreadCanonical = thread;
    state.selectedProjectPath = thread.cwd || state.selectedProjectPath;
    state.allThreads = upsertThreadRecord(state.allThreads, thread);
    syncVisibleThreads();
    state.transcriptAutoStick = true;
    state.forceTranscriptScroll = true;
    state.transcriptScrollMode = 'follow-bottom';
    state.transcriptScrollAnchor = null;
    state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
    state.transcript = buildTranscript(thread);
    state.threadStatus = thread.status?.type || 'idle';
    state.assistantText = findLatestAssistantText(state.transcript);
    state.pendingAssistantId = null;
    state.activeTurnId = '';
    state.selectedThreadHistoryMode = 'full';
    state.selectedThreadHistoryLoading = false;
    markThreadSeen(thread, { persist: false });
    persistState();
    render(threadAndTranscriptRenderDirtyFlags, 'preview-load-thread');
    closeMobileSidebar();
    appendLog(`loaded preview thread ${thread.id}`);
    return;
  }

  ensureSession();
  const threadSummary = state.allThreads.find((entry) => entry.id === threadId) || null;
  const cachedThread = getCachedThread(threadId);
  const loadSequence = state.threadLoadSequence + 1;
  state.threadLoadSequence = loadSequence;
  if (cachedThread && cachedThread.id) {
    state.selectedThreadId = threadId;
    state.selectedThread = threadSummary || cachedThread;
    state.selectedThreadCanonical = cachedThread;
    state.selectedProjectPath = (threadSummary || cachedThread).cwd || state.selectedProjectPath;
    state.threadStatus = 'loading';
    state.threadLoadingId = '';
    resetSelectedThreadTimelineState();
    clearPendingRemoteRequests(threadId);
    state.transcriptAutoStick = true;
    state.forceTranscriptScroll = true;
    state.transcriptScrollMode = 'follow-bottom';
    applyLoadedThread(cachedThread, { skipLog: true, isFullThread: getCachedThreadMode(threadId) === 'full' });
    appendLog(`loaded cached thread ${threadId}`);
    return;
  }

  notePerfMark('threadOpenPreview', { threadId });
  state.selectedThreadId = threadId;
  state.selectedThread = threadSummary;
  state.selectedThreadCanonical = threadSummary;
  state.selectedProjectPath = threadSummary?.cwd || state.selectedProjectPath;
  state.threadStatus = 'loading';
  state.threadLoadingId = threadId;
  resetSelectedThreadTimelineState();
  clearPendingRemoteRequests(threadId);
  state.transcriptAutoStick = true;
  state.forceTranscriptScroll = true;
  state.transcriptScrollMode = 'follow-bottom';
  syncVisibleThreads();
  persistState();
  render(transcriptMetricsRenderDirtyFlags, 'load-thread-start');

  try {
    const previewSync = beginSelectedThreadSyncRequest(threadId, 'read', loadSequence);
    const response = await sendRequest('thread/read', { threadId });
    if (!isCurrentSelectedThreadSyncRequest(previewSync)) {
      return;
    }
    const thread = response?.payload?.result?.thread;
    if (!thread?.id) {
      if (state.threadLoadingId === threadId) {
        state.threadLoadingId = '';
        state.threadStatus = threadSummary?.status?.type || 'not loaded';
        render();
      }
      throw new Error('thread/read did not return thread data');
    }

    applyLoadedThread(thread, { isFullThread: false });
    appendLog(`loaded thread preview ${thread.id}`);
  } catch (error) {
    if (state.threadLoadingId === threadId) {
      state.threadLoadingId = '';
      state.threadStatus = threadSummary?.status?.type || 'not loaded';
      render(transcriptMetricsRenderDirtyFlags, 'load-thread-error');
    }
    throw error;
  }
}

async function loadFullThreadInBackground(threadId, { loadSequence = state.threadLoadSequence, force = false } = {}) {
  if (previewMode || !threadId || !state.remoteSessionId) {
    return;
  }
  if (!force && shouldDeferHeavyTranscriptWork()) {
    markSelectedThreadRefreshDeferred();
    return;
  }

  const currentThread = getCachedThread(threadId);
  if (!force && currentThread?.turns?.length && getCachedThreadMode(threadId) === 'full') {
    return;
  }

  if (threadId === state.selectedThreadId) {
    notePerfMark('threadOpenFull', { threadId });
  }
  const resumeSync = beginSelectedThreadSyncRequest(threadId, 'resume', loadSequence);
  notePollRequest('resume');
  const response = await sendRequest('thread/resume', { threadId }, { silent: true });
  if (!isCurrentSelectedThreadSyncRequest(resumeSync)) {
    return;
  }

  const thread = response?.payload?.result?.thread;
  if (!thread?.id) {
    return;
  }

  cacheThread(thread, { historyMode: 'full' });
  applyLoadedThread(thread, {
    skipLog: true,
    isFullThread: true,
    preserveScrollPosition: true,
  });
}

async function loadOlderMessagesForSelectedThread({ auto = false } = {}) {
  if (
    previewMode ||
    !state.selectedThreadId ||
    !state.remoteSessionId ||
    state.selectedThreadHistoryLoading ||
    state.selectedThreadHistoryMode === 'full'
  ) {
    return false;
  }

  const threadId = state.selectedThreadId;
  const container = els['transcript-scroll'];
  const previousScrollHeight = container?.scrollHeight || 0;
  const previousScrollTop = container?.scrollTop || 0;

  state.selectedThreadHistoryLoading = true;
  notePerfMark('threadOpenFull', { threadId });
  render(transcriptMetricsRenderDirtyFlags, 'load-older-start');

  try {
    const resumeSync = beginSelectedThreadSyncRequest(threadId, 'resume');
    notePollRequest('resume');
    const response = await sendRequest('thread/resume', { threadId }, { silent: true });
    if (!isCurrentSelectedThreadSyncRequest(resumeSync)) {
      return false;
    }
    const thread = response?.payload?.result?.thread;
    if (!thread?.id) {
      return false;
    }
    cacheThread(thread, { historyMode: 'full' });
    applyLoadedThread(thread, {
      skipLog: true,
      isFullThread: true,
      syncPolling: true,
      preserveScrollPosition: true,
    });
    if (container && previousScrollHeight > 0) {
      window.requestAnimationFrame(() => {
        const delta = container.scrollHeight - previousScrollHeight;
        container.scrollTop = Math.max(0, previousScrollTop + delta);
      });
    }
    if (!auto) {
      appendLog(`loaded full history for ${thread.id}`);
    }
    return true;
  } catch (error) {
    if (auto && threadId) {
      state.selectedThreadHistoryWarmCooldownById[threadId] = Date.now() + selectedThreadHistoryWarmCooldownMs;
      persistState();
    }
    throw error;
  } finally {
    state.selectedThreadHistoryLoading = false;
    render(transcriptMetricsRenderDirtyFlags, 'load-older-finish');
  }
}

function applyLoadedThread(
  thread,
  { skipLog = false, isFullThread = true, syncPolling = true, preserveScrollPosition = false } = {}
) {
  const mergedThread = mergeThreadPayload(
    getCachedThread(thread?.id) || (state.selectedThreadCanonical?.id === thread?.id ? state.selectedThreadCanonical : null),
    thread
  );
  const canonicalRuntime = reconcileThreadRuntime(mergedThread, mergedThread.status || null);
  const shouldStickTranscript = preserveScrollPosition ? state.transcriptAutoStick : true;
  if (isRunningThread(canonicalRuntime) || isAwaitingApprovalThread(canonicalRuntime) || isAwaitingResponseThread(canonicalRuntime)) {
    markThreadOptimisticallyRunning(mergedThread.id);
  } else {
    clearThreadOptimisticRunning(mergedThread.id);
  }
  state.selectedThreadId = mergedThread.id;
  state.selectedThreadCanonical = mergedThread;
  state.selectedThread = mergedThread;
  state.selectedProjectPath = mergedThread.cwd || state.selectedProjectPath;
  state.allThreads = upsertThreadRecord(state.allThreads, mergedThread);
  syncVisibleThreads();
  state.transcriptAutoStick = shouldStickTranscript;
  state.forceTranscriptScroll = shouldStickTranscript;
  state.transcriptScrollMode = shouldStickTranscript ? 'follow-bottom' : state.transcriptScrollMode;
  if (shouldStickTranscript) {
    state.transcriptScrollAnchor = null;
  } else {
    state.forceTranscriptScroll = false;
  }
  if (isFullThread || (Array.isArray(mergedThread.turns) && mergedThread.turns.length)) {
    state.threadLoadingId = '';
  }
  state.selectedThreadHistoryMode = isFullThread
    ? 'full'
    : Array.isArray(mergedThread.turns) && mergedThread.turns.length
      ? 'preview'
      : 'empty';
  state.selectedThreadHistoryLoading = false;
  state.threadStatus = canonicalRuntime?.type || mergedThread.status?.type || 'idle';
  if (Array.isArray(mergedThread.turns) && mergedThread.turns.length) {
    if (isFullThread || !state.transcript.length) {
      applyThreadTranscript(mergedThread);
    } else {
      applyPreviewThreadTranscript(mergedThread);
    }
  }
  reconcileTranscriptRuntimeState(mergedThread, canonicalRuntime);
  state.activeTurnId = findActiveTurnIdFromThread(mergedThread, canonicalRuntime);
  noteSelectedThreadSignal(mergedThread.id);
  if (isFullThread) {
    delete state.selectedThreadHistoryWarmCooldownById[mergedThread.id];
    state.selectedThreadFullRefreshAt = Date.now();
    state.selectedThreadPreviewSignature = signatureForThreadPreview(mergedThread);
  } else {
    state.selectedThreadPreviewSignature = signatureForThreadPreview(mergedThread);
  }
  prunePendingRemoteRequests(mergedThread.id, { thread: mergedThread });
  markThreadSeen(mergedThread, { persist: false });
  persistState();
  render(mergeDirtyFlags(threadStructureRenderDirtyFlags, transcriptMetricsRenderDirtyFlags), 'apply-loaded-thread');
  if (syncPolling) {
    syncSelectedThreadPolling();
  }
  maybePrefetchThreadGitDiff(mergedThread);
  if (!isFullThread) {
    cacheThread(mergedThread, { historyMode: 'preview' });
    scheduleSelectedThreadHistoryWarmup(mergedThread);
  } else {
    cacheThread(mergedThread, { historyMode: 'full' });
  }
  closeMobileSidebar();
}

function beginSelectedThreadSyncRequest(
  threadId,
  kind,
  loadSequence = state.threadLoadSequence
) {
  const requestKey =
    kind === 'resume' ? 'selectedThreadResumeRequestId' : 'selectedThreadReadRequestId';
  const requestId = state[requestKey] + 1;
  state[requestKey] = requestId;
  return {
    kind,
    threadId,
    loadSequence,
    requestId,
  };
}

function isCurrentSelectedThreadSyncRequest(requestMeta) {
  if (previewMode || !requestMeta?.threadId) {
    return false;
  }
  if (requestMeta.threadId !== state.selectedThreadId) {
    return false;
  }
  if (requestMeta.loadSequence !== state.threadLoadSequence) {
    return false;
  }
  if (requestMeta.kind === 'resume') {
    return requestMeta.requestId === state.selectedThreadResumeRequestId;
  }
  return requestMeta.requestId === state.selectedThreadReadRequestId;
}

function applyThreadTranscript(thread) {
  const turns = getSortedThreadTurns(thread);
  const recentStartIndex = Math.max(0, turns.length - initialTranscriptTurnLimit);
  const shouldHydrate = recentStartIndex > 0;
  const canonicalTranscript = buildTranscript({ ...thread, turns }, { startTurnIndex: recentStartIndex });

  clearTranscriptHydrationTimer();
  state.transcriptPendingHydration = null;
  rebuildSelectedThreadTranscript(canonicalTranscript);
  state.transcriptHydrating = shouldHydrate;

  if (!shouldHydrate) {
    state.transcriptHydrationToken += 1;
    return;
  }

  const hydrationToken = state.transcriptHydrationToken + 1;
  state.transcriptHydrationToken = hydrationToken;
  queueTranscriptHydration(thread, turns, hydrationToken, shouldDeferHeavyTranscriptWork() ? selectedThreadRefreshDeferMs : 32);
}

function applyPreviewThreadTranscript(thread) {
  const previewTranscript = buildTranscript({ ...thread, turns: getSortedThreadTurns(thread) });
  rebuildSelectedThreadTranscript(previewTranscript);
  state.transcriptHydrating = false;
}

function mergeTranscriptEntries(existingTranscript, incomingTranscript) {
  const existing = Array.isArray(existingTranscript) ? existingTranscript : [];
  const incoming = Array.isArray(incomingTranscript) ? incomingTranscript : [];
  if (!existing.length) {
    return incoming.slice();
  }
  if (!incoming.length) {
    return existing.slice();
  }

  const existingByIdentity = new Map();
  for (const entry of existing) {
    existingByIdentity.set(transcriptEntryIdentity(entry), entry);
  }
  const incomingTurnIds = new Set(incoming.map((entry) => entry.turnId).filter(Boolean));

  const used = new Set();
  const merged = incoming.map((entry) => {
    const identity = transcriptEntryIdentity(entry);
    const previous = existingByIdentity.get(identity);
    if (!previous) {
      return entry;
    }
    used.add(identity);
    return mergeTranscriptEntry(previous, entry);
  });

  const preservedBefore = [];
  const preservedAfter = [];
  for (const entry of existing) {
    const identity = transcriptEntryIdentity(entry);
    if (used.has(identity) || !shouldPreservePreviewTranscriptEntry(entry, incomingTurnIds, incoming)) {
      continue;
    }
    if (entry.turnId) {
      preservedBefore.push(entry);
    } else {
      preservedAfter.push(entry);
    }
  }

  return pruneTranscriptPlanPanels(preservedBefore.concat(merged, preservedAfter));
}

function transcriptEntryIdentity(entry) {
  if (!entry) {
    return '';
  }
  if (entry.streamKey) {
    return `stream:${entry.streamKey}`;
  }
  if (entry.optimistic && entry.clientTurnKey && entry.role) {
    return `optimistic:${entry.role}:${entry.clientTurnKey}`;
  }
  if (entry.turnId && entry.role) {
    return `${entry.role}:${entry.turnId}`;
  }
  if (entry.id) {
    return `id:${entry.id}`;
  }
  return `${entry.role || 'unknown'}:${entry.text || ''}`;
}

function transcriptAttachmentIdentity(attachment) {
  if (!attachment) {
    return '';
  }
  return [
    attachment.kind || '',
    attachment.name || '',
    attachment.note || '',
    attachment.type || '',
    String(attachment.previewUrl || '').slice(0, 128),
    Number(attachment.size) || 0,
  ].join('::');
}

function transcriptUserContentIdentity(entry) {
  if (!entry || entry.role !== 'user') {
    return '';
  }
  const attachments = Array.isArray(entry.attachments) ? entry.attachments.map(transcriptAttachmentIdentity) : [];
  return JSON.stringify({
    text: String(entry.text || '').trim(),
    attachments,
  });
}

function hasMatchingCanonicalUserEntry(entry, incomingTranscript) {
  if (!entry || entry.role !== 'user') {
    return false;
  }
  const identity = transcriptUserContentIdentity(entry);
  if (!identity) {
    return false;
  }
  const normalizedTurnId = String(entry.turnId || '').trim();
  const optimisticCreatedAt = Number(entry.createdAt || entry.completedAt || 0);
  const matches = incomingTranscript.filter((candidate) => {
    if (!candidate || candidate.role !== 'user' || !candidate.turnId) {
      return false;
    }
    return transcriptUserContentIdentity(candidate) === identity;
  });
  if (!matches.length) {
    return false;
  }
  if (normalizedTurnId) {
    return matches.some((candidate) => String(candidate.turnId || '').trim() === normalizedTurnId);
  }
  if (optimisticCreatedAt) {
    return matches.some(
      (candidate) => Number(candidate.completedAt || candidate.createdAt || 0) >= optimisticCreatedAt - 15000
    );
  }
  return matches.length === 1;
}

function mergeTranscriptEntry(previous, next) {
  if (!previous) {
    return next;
  }
  if (!next) {
    return previous;
  }
  if (previous.role === 'assistant' && next.role === 'assistant') {
    const merged = {
      ...previous,
      ...next,
      itemId: next.itemId || previous.itemId || '',
      streamKey: next.streamKey || previous.streamKey || '',
      text:
        String(next.text || '').length >= String(previous.text || '').length
          ? next.text || ''
          : previous.text || '',
      pending: Boolean(previous.pending || next.pending),
      thinking: Boolean(previous.thinking || next.thinking),
      durationLabel: next.durationLabel || previous.durationLabel || '',
    };
    merged.activities = mergeAssistantActivityCollections(previous.activities, next.activities);
    if (previous.plan || next.plan) {
      merged.plan = mergePlanState(previous.plan, next.plan);
    }
    merged.planExplanation = next.planExplanation || previous.planExplanation || '';
    merged.planImplementationText = next.planImplementationText || previous.planImplementationText || '';
    merged.planImplementationCompleted = Boolean(
      next.planImplementationCompleted || previous.planImplementationCompleted
    );
    return pruneAssistantPlanState(merged);
  }
  return {
    ...previous,
    ...next,
  };
}

function shouldPreservePreviewTranscriptEntry(entry, previewTurnIds, incomingTranscript = []) {
  if (!entry) {
    return false;
  }

  if (entry.turnId) {
    return !previewTurnIds.has(entry.turnId);
  }

  if (entry.role === 'user') {
    return !hasMatchingCanonicalUserEntry(entry, incomingTranscript);
  }

  if (entry.role !== 'assistant') {
    return true;
  }

  if (!entry.pending && !entry.thinking) {
    return false;
  }

  const runtime = getThreadRuntimeStatus(state.selectedThread);
  return Boolean(
    isRunningThread(runtime) ||
      isAwaitingApprovalThread(runtime) ||
      isAwaitingResponseThread(runtime) ||
      getLatestPendingRemoteRequest(state.selectedThreadId)
  );
}

function reconcileTranscriptRuntimeState(thread, runtime) {
  if (!Array.isArray(state.transcript) || !state.transcript.length) {
    state.pendingAssistantId = null;
    return;
  }

  const shouldKeepLivePending = Boolean(
    isRunningThread(runtime) ||
      isAwaitingApprovalThread(runtime) ||
      isAwaitingResponseThread(runtime) ||
      getLatestPendingRemoteRequest(thread?.id || state.selectedThreadId)
  );
  const validTurnIds = new Set(
    getSortedThreadTurns(thread)
      .map((turn) => String(turn?.id || '').trim())
      .filter(Boolean)
  );
  let nextPendingAssistantId = null;

  state.transcript = state.transcript.filter((entry) => {
    if (!entry || entry.role !== 'assistant') {
      return true;
    }

    const turnId = String(entry.turnId || '').trim();
    const hasKnownTurn = Boolean(turnId && validTurnIds.has(turnId));

    if (!shouldKeepLivePending) {
      entry.pending = false;
      entry.thinking = false;
      finalizeLiveActivities(entry);
    }

    const hasText = Boolean(String(entry.text || '').trim());
    const hasActivities = Array.isArray(entry.activities) && entry.activities.length > 0;
    const hasPlan = hasRenderablePlanState(entry);
    const shouldDropEmptyOrphanAssistant =
      !shouldKeepLivePending && !hasKnownTurn && !hasText && !hasActivities && !hasPlan;

    if (shouldDropEmptyOrphanAssistant) {
      return false;
    }

    if (entry.pending || entry.thinking) {
      nextPendingAssistantId = entry.id || nextPendingAssistantId;
    }

    return true;
  });

  state.transcript = pruneTranscriptPlanPanels(state.transcript);
  state.pendingAssistantId = nextPendingAssistantId;
  state.assistantText = findLatestAssistantText(state.transcript);
}

function clearSelectedThreadPolling() {
  if (state.selectedThreadPollTimer) {
    window.clearTimeout(state.selectedThreadPollTimer);
    state.selectedThreadPollTimer = null;
  }
  clearSelectedThreadRefreshTimer();
  clearSelectedThreadHistoryWarmTimer();
  state.selectedThreadPollSequence += 1;
}

function isStaleThread(runtimeStatus, thread = state.selectedThread) {
  return isStaleApprovalThread(thread, runtimeStatus) || isRecoverableStaleThread(thread);
}

function selectedThreadPollDelay(runtimeStatus) {
  const now = Date.now();
  const lastSelectedSignalAt = Number(state.selectedThreadLastSignalAt || state.lastEventReceivedAt || 0);
  const lastEventDelta = now - lastSelectedSignalAt;
  if (isStaleThread(runtimeStatus)) {
    return selectedThreadPollStaleMs;
  }
  if (isAwaitingApprovalThread(runtimeStatus) || isAwaitingResponseThread(runtimeStatus) || isAwaitingUserInputThread(runtimeStatus)) {
    return selectedThreadPollWaitingMs;
  }
  if (isRunningThread(runtimeStatus)) {
    return lastEventDelta <= selectedThreadPollRecentEventWindowMs
      ? selectedThreadPollActiveRecentMs
      : selectedThreadPollActiveQuietMs;
  }
  return selectedThreadPollIdleMs;
}

function syncSelectedThreadPolling() {
  clearSelectedThreadPolling();
  if (previewMode || !state.remoteSessionId || !state.selectedThreadId) {
    state.selectedThreadPollInFlight = false;
    return;
  }

  const runtimeStatus = getThreadRuntimeStatus(state.selectedThread) || { type: state.threadStatus };
  const delay = selectedThreadPollDelay(runtimeStatus);
  const pollSequence = state.selectedThreadPollSequence;
  state.selectedThreadPollTimer = window.setTimeout(() => {
    pollSelectedThread(pollSequence).catch((error) => {
      appendLog(`thread poll failed: ${error.message}`);
      syncSelectedThreadPolling();
    });
  }, delay);
}

async function pollSelectedThread(pollSequence) {
  if (
    previewMode ||
    !state.remoteSessionId ||
    !state.selectedThreadId ||
    pollSequence !== state.selectedThreadPollSequence ||
    state.selectedThreadPollInFlight
  ) {
    return;
  }

  const threadId = state.selectedThreadId;
  const loadSequence = state.threadLoadSequence;
  const previousThread = state.selectedThread || getCachedThread(threadId) || null;
  const previousSignature = state.selectedThreadPreviewSignature;
  const previousStatus = getThreadRuntimeStatus(previousThread) || { type: state.threadStatus };
  state.selectedThreadPollInFlight = true;

  try {
    const previewSync = beginSelectedThreadSyncRequest(threadId, 'read', loadSequence);
    notePollRequest('read');
    const response = await sendRequest('thread/read', { threadId }, { silent: true });
    if (
      previewMode ||
      pollSequence !== state.selectedThreadPollSequence ||
      !isCurrentSelectedThreadSyncRequest(previewSync)
    ) {
      return;
    }

    const thread = response?.payload?.result?.thread;
    if (!thread?.id) {
      return;
    }

    const nextSignature = signatureForThreadPreview(thread);
    const nextStatus = getThreadRuntimeStatus(thread) || thread.status || null;
    const previewChanged = nextSignature !== previousSignature;
    const statusChanged = JSON.stringify(nextStatus || {}) !== JSON.stringify(previousStatus || {});
    const selectedSignalDelta = Date.now() - Number(state.selectedThreadLastSignalAt || state.lastEventReceivedAt || 0);

    if (previewChanged || statusChanged || state.threadLoadingId === thread.id) {
      applyLoadedThread(thread, {
        skipLog: true,
        isFullThread: false,
        syncPolling: false,
        preserveScrollPosition: true,
      });
    }

    const now = Date.now();
    const becameIdle = isRunningThread(previousStatus) && !isRunningThread(nextStatus);
    const refreshDue = now - (state.selectedThreadFullRefreshAt || 0) >= selectedThreadFullRefreshDebounceMs;
    const shouldRefreshFullHistory = state.selectedThreadHistoryMode === 'full' && (becameIdle || (previewChanged && refreshDue));
    const shouldRunResumeReconcile =
      selectedThreadNeedsLiveConsistency(nextStatus) &&
      selectedThreadOverlayNeedsCanonicalCatchup() &&
      (selectedSignalDelta >= selectedThreadResumeReconcileMs || state.selectedThreadStreamDisconnectedAt > 0);
    if (shouldRefreshFullHistory) {
      if (shouldDeferHeavyTranscriptWork()) {
        markSelectedThreadRefreshDeferred();
      } else {
        void loadFullThreadInBackground(thread.id, { loadSequence: state.threadLoadSequence, force: true });
      }
    } else if (shouldRunResumeReconcile) {
      await refreshCurrentThreadResumeFromServer({ force: true });
    }
  } finally {
    if (pollSequence === state.selectedThreadPollSequence) {
      state.selectedThreadPollInFlight = false;
    }
  }

  if (pollSequence === state.selectedThreadPollSequence) {
    syncSelectedThreadPolling();
  }
}

function signatureForThreadPreview(thread) {
  if (!thread?.id) {
    return '';
  }

  const runtime = reconcileThreadRuntime(thread, thread.status || null);
  const statusType = String(runtime?.type || '');
  const activeFlags = Array.isArray(runtime?.activeFlags) ? runtime.activeFlags.join(',') : '';
  const updatedAt = Number(thread.updatedAt) || 0;
  const turns = Array.isArray(thread.turns)
    ? getSortedThreadTurns(thread)
        .slice(-initialTranscriptTurnLimit)
        .map((turn) => {
          const itemSignature = Array.isArray(turn.items)
            ? turn.items
                .map((item) => {
                  if (!item || typeof item !== 'object') {
                    return '';
                  }
                  if (item.type === 'userMessage') {
                    const userText = extractUserText(item);
                    const attachmentLabel = buildAttachmentDisplayLabel(extractUserAttachments(item));
                    return `u:${(userText || attachmentLabel).slice(0, 160)}`;
                  }
                  if (item.type === 'agentMessage') {
                    return `a:${String(item.text || '').slice(0, 160)}`;
                  }
                  return `${item.type || 'unknown'}:${String(item.text || item.title || '').slice(0, 80)}`;
                })
                .join('~')
            : '';
          return [turn.id || '', turn.status?.type || '', itemSignature].join(':');
        })
        .join('|')
    : '';

  return [thread.id, updatedAt, thread.name || '', thread.cwd || '', statusType, activeFlags, turns].join('::');
}

async function sendPrompt() {
  return sendPromptFromText(getComposerDraftText());
}

async function sendPromptFromText(prompt, options = {}) {
  const { fromQueue = false, attachments: providedAttachments = null } = options;
  syncInputsToState();
  if (previewMode) {
    appendLog('preview mode does not send live prompts');
    return;
  }

  ensureToken();
  ensureSession();
  const attachments = cloneComposerAttachments(
    Array.isArray(providedAttachments) ? providedAttachments : state.composerAttachments
  );
  rememberAttachmentMetadata(attachments);
  const turnInput = buildTurnInputFromComposer(prompt, attachments);
  if (!turnInput.input.length) {
    appendLog('enter a prompt or attach a file first');
    return;
  }
  const composerUi = getComposerUiState();
  if (!fromQueue && composerUi.canInterrupt && composerUi.hasDraft && state.followUpBehavior !== 'steer') {
    enqueueComposerPrompt(prompt, attachments);
    appendLog(`queued follow-up: ${turnInput.logLabel || 'attachment'}`);
    els['prompt-input'].value = '';
    state.composerAttachments = [];
    clearComposerAttachmentPicker();
    syncPromptHeight();
    render();
    return;
  }
  const requestedTurnMode = getCurrentNextTurnMode();
  if (!state.selectedThreadId) {
    await createNewThread();
  }

  await recoverSelectedThreadForSend().catch((error) => {
    appendLog(`stale turn recovery skipped: ${error.message}`);
  });

  const startedAt = Date.now();
  const clientTurnKey = nextSelectedThreadClientTurnKey();
  const overlay = ensureSelectedThreadLiveOverlay();
  const userEntry = {
    id: `user-${Date.now()}`,
    role: 'user',
    label: 'You',
    text: turnInput.displayText,
    attachments: attachments.map((attachment) => buildTranscriptAttachment(attachment)),
    createdAt: startedAt,
    optimistic: true,
    clientTurnKey,
  };
  const assistantEntry = {
    id: `assistant-live-${Date.now()}`,
    role: 'assistant',
    label: 'Codex',
    text: '',
    pending: true,
    thinking: true,
    startedAt,
    createdAt: startedAt,
    itemId: '',
    turnId: '',
    clientTurnKey,
    streamKey: selectedThreadAssistantStreamKey({ clientTurnKey }),
    activities: [],
  };
  overlay.pendingClientTurnKey = clientTurnKey;
  overlay.optimisticEntries.push(userEntry);
  overlay.assistantEntries.push(assistantEntry);
  rebuildSelectedThreadTranscript(
    buildSelectedThreadCanonicalTranscript()
  );
  state.pendingAssistantId = assistantEntry.id;
  state.activeTurnId = '';
  state.assistantText = '';
  state.lastCompletedAssistantMeta = null;
  state.forceTranscriptScroll = isTranscriptNearBottom();
  markThreadOptimisticallyRunning(state.selectedThreadId);
  if (!fromQueue && els['prompt-input']) {
    els['prompt-input'].value = '';
    state.composerAttachments = [];
    clearComposerAttachmentPicker();
    syncPromptHeight();
  }
  render();

  await ensureModelCatalogLoaded().catch((error) => {
    appendLog(`model preload skipped: ${error.message}`);
  });
  const collaborationMode = buildSelectedCollaborationMode(requestedTurnMode);
  const requestParams = {
    threadId: state.selectedThreadId,
    input: turnInput.input,
    model: state.selectedModel || null,
    effort: state.selectedReasoningEffort || null,
    approvalPolicy: state.approvalPolicy,
    sandboxPolicy: buildTurnSandboxPolicy(state.sandboxPolicy),
    collaborationMode,
  };
  if (collaborationMode) {
    requestParams.model = null;
    requestParams.effort = null;
  }
  closeComposerContextMenu();

  try {
    let request;
    try {
      request = await sendPromptTurnRequest(requestParams);
    } catch (error) {
      const recovered = await recoverSelectedThreadAfterSendFailure(error);
      if (!recovered) {
        throw error;
      }
      request = await sendPromptTurnRequest(requestParams);
    }
    state.lastTurnRequestMeta = {
      threadId: state.selectedThreadId,
      requestedMethod: request.requestedMethod,
      finalMethod: request.finalMethod,
      fallback: Boolean(request.fallback),
      at: Date.now(),
    };
    syncThreadCollaborationMode(state.selectedThreadId, requestedTurnMode);
    appendLog(
      `sent ${request.finalMethod}${
        request.fallback ? ` (fallback from ${request.requestedMethod})` : ''
      }: ${turnInput.logLabel || 'attachment'}`
    );
    render();
  } catch (error) {
    const liveOverlay = ensureSelectedThreadLiveOverlay();
    liveOverlay.optimisticEntries = liveOverlay.optimisticEntries.filter((entry) => entry?.id !== userEntry.id);
    liveOverlay.assistantEntries = liveOverlay.assistantEntries.filter((entry) => entry?.id !== assistantEntry.id);
    if (liveOverlay.pendingClientTurnKey === clientTurnKey) {
      liveOverlay.pendingClientTurnKey = '';
    }
    state.pendingAssistantId = null;
    state.activeTurnId = '';
    clearThreadOptimisticRunning(state.selectedThreadId);
    if (!fromQueue && els['prompt-input'] && !getComposerDraftText()) {
      els['prompt-input'].value = prompt;
      state.composerAttachments = attachments;
      clearComposerAttachmentPicker();
      syncPromptHeight();
    }
    rebuildSelectedThreadTranscript(
      buildSelectedThreadCanonicalTranscript()
    );
    throw error;
  }
}

function shouldUseSteerRequest() {
  const selectedRuntime = getThreadRuntimeStatus(state.selectedThread) || {
    ...(state.selectedThread?.status || {}),
    type: state.threadStatus || state.selectedThread?.status?.type || '',
  };
  const status = String(selectedRuntime.type || '').toLowerCase();
  if (!['active', 'waiting', 'thinking', 'streaming'].includes(status)) {
    return false;
  }
  if (isAwaitingApprovalThread(selectedRuntime) || isAwaitingResponseThread(selectedRuntime)) {
    return false;
  }

  return Boolean(getSteerTurnId());
}

function getSteerTurnId() {
  const selectedRuntime = getThreadRuntimeStatus(state.selectedThread) || {
    ...(state.selectedThread?.status || {}),
    type: state.threadStatus || state.selectedThread?.status?.type || '',
  };
  if (!isRunningThread(selectedRuntime)) {
    return '';
  }
  if (isAwaitingApprovalThread(selectedRuntime) || isAwaitingResponseThread(selectedRuntime)) {
    return '';
  }
  return findActiveTurnIdFromThread(state.selectedThread, selectedRuntime);
}

async function sendPromptTurnRequest(params) {
  const steerTurnId = getSteerTurnId();
  const initialMethod = steerTurnId ? 'turn/steer' : 'turn/start';
  const initialParams = steerTurnId
    ? {
        threadId: params.threadId,
        input: params.input,
        turnId: steerTurnId,
        expectedTurnId: steerTurnId,
      }
    : params;
  try {
    await sendRequest(initialMethod, initialParams);
    return {
      requestedMethod: initialMethod,
      finalMethod: initialMethod,
      fallback: false,
      turnId: steerTurnId,
    };
  } catch (error) {
    if (!shouldRetryTurnSteerAsStart(initialMethod, error)) {
      throw error;
    }

    appendLog(`turn/steer failed; retrying as turn/start (${error.message})`);
    state.threadStatus = 'idle';
    state.activeTurnId = '';
    await sendRequest('turn/start', params);
    return {
      requestedMethod: initialMethod,
      finalMethod: 'turn/start',
      fallback: true,
      fallbackReason: error.message,
      turnId: steerTurnId,
    };
  }
}

function shouldRetryTurnSteerAsStart(method, error) {
  if (method !== 'turn/steer') {
    return false;
  }

  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('steerturninactiveerror') ||
    message.includes('cannot steer conversation') ||
    message.includes('active turn already ended') ||
    message.includes('without an active turn id') ||
    message.includes('no active turn') ||
    message.includes('bridge request failed')
  );
}

function shouldRetrySendAfterRecovery(error) {
  if (!state.selectedThreadId || !state.selectedThread) {
    return false;
  }

  const runtime = getThreadRuntimeStatus(state.selectedThread);
  if (isAwaitingApprovalThread(runtime) || isAwaitingResponseThread(runtime)) {
    return false;
  }

  const message = String(error?.message || '').toLowerCase();
  if (!message) {
    return false;
  }

  return (
    message.includes('already has active turn') ||
    message.includes('already has an active turn') ||
    message.includes('conversation already has active turn') ||
    message.includes('conversation already has an active turn') ||
    message.includes('active turn already exists') ||
    message.includes('active turn already ended') ||
    message.includes('steerturninactiveerror') ||
    message.includes('cannot steer conversation') ||
    message.includes('without an active turn id') ||
    message.includes('no active turn') ||
    message.includes('turninactive')
  );
}

async function recoverSelectedThreadAfterSendFailure(error) {
  if (!shouldRetrySendAfterRecovery(error) || !state.selectedThreadId) {
    return false;
  }

  const threadId = state.selectedThreadId;
  const turnId = getInterruptTurnId() || latestTurnIdForThread(state.selectedThread);
  if (!turnId) {
    return false;
  }

  appendLog(`send failed; attempting thread recovery before retry (${error.message})`);
  try {
    await sendRequest(
      'turn/interrupt',
      {
        threadId,
        turnId,
      },
      { silent: true }
    );
  } catch (interruptError) {
    if (!shouldIgnoreInterruptError(interruptError)) {
      throw interruptError;
    }
    appendLog(`recovery interrupt settled without live turn: ${interruptError.message}`);
  }

  state.activeTurnId = '';
  state.threadStatus = 'idle';
  await refreshCurrentThreadFromServer().catch((refreshError) => {
    appendLog(`refresh after recovery retry failed: ${refreshError.message}`);
  });
  return true;
}

async function sendRequest(method, params, options = {}) {
  const { silent = false } = options;
  ensureSession();
  let accepted;
  try {
    accepted = await postToCurrentRemoteSession(
      '/request',
      {
        method,
        params,
      },
      {
        recoveryReason: `remote session expired while sending ${method}`,
        threadId: params?.threadId || state.selectedThreadId,
      }
    );
  } catch (error) {
    setStatusStrip(`${method} failed: ${error.message}`, 'error');
    throw error;
  }
  if (silent) {
    state.silentRequestIds.add(accepted.requestId);
  } else {
    appendLog(`request accepted: ${method} (${accepted.requestId})`);
  }
  let envelope;
  try {
    envelope = await waitForResponse(accepted.requestId, method);
  } catch (error) {
    setStatusStrip(`${method} failed: ${error.message}`, 'error');
    throw error;
  }
  const responseError = envelope?.error || envelope?.payload?.error || null;
  if (responseError) {
    const detailCandidates = [
      envelope?.payload?.message,
      responseError?.message,
      envelope?.message,
    ];
    const detail =
      detailCandidates.find((value) => typeof value === 'string' && value.trim()) || '';
    const errorCode =
      typeof responseError === 'string'
        ? responseError
        : typeof responseError?.code === 'string'
          ? responseError.code
          : '';
    const summary = errorCode
      ? errorMessageForCode(errorCode, { status: 500, statusText: 'Relay Error' })
      : 'request failed';
    const nextError = new Error(detail ? `${summary}: ${detail}` : summary);
    setStatusStrip(`${method} failed: ${nextError.message}`, errorCode === 'device_offline' ? 'warn' : 'error');
    throw nextError;
  }
  if (!silent) {
    clearStatusStrip();
  }
  return envelope;
}

function waitForResponse(requestId, method) {
  if (state.completedResponses.has(requestId)) {
    const payload = state.completedResponses.get(requestId);
    state.completedResponses.delete(requestId);
    state.silentRequestIds.delete(requestId);
    return Promise.resolve(payload);
  }

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      state.pendingResponses.delete(requestId);
      state.completedResponses.delete(requestId);
      state.silentRequestIds.delete(requestId);
      reject(new Error(`${method} timed out`));
    }, 60000);

    state.pendingResponses.set(requestId, {
      resolve: (payload) => {
        window.clearTimeout(timeout);
        state.silentRequestIds.delete(requestId);
        resolve(payload);
      },
      reject,
    });
  });
}

function openEventStream() {
  ensureSession();
  const url = new URL(`${state.controlUrl}/api/mobile/sessions/${state.remoteSessionId}/events`);
  url.searchParams.set('mobileToken', state.mobileToken);
  state.eventSource = new EventSource(url.toString());
  state.eventSource.onopen = () => {
    state.selectedThreadStreamDisconnectedAt = 0;
    clearLiveActivityItem('activity-connection');
    if (selectedThreadNeedsLiveConsistency()) {
      window.setTimeout(() => {
        refreshCurrentThreadResumeFromServer({ force: true }).catch((error) =>
          appendLog(`resume reconcile after reconnect failed: ${error.message}`)
        );
      }, 80);
    }
  };
  state.eventSource.onmessage = (event) => {
    try {
      clearLiveActivityItem('activity-connection', { silent: true });
      handleEnvelope(JSON.parse(event.data));
    } catch (error) {
      appendLog(`failed to parse SSE event: ${error.message}`);
    }
  };
  state.eventSource.onerror = () => {
    appendLog('event stream dropped');
    state.selectedThreadStreamDisconnectedAt = Date.now();
    upsertLiveActivityItem({
      id: 'activity-connection',
      text: 'Reconnecting...',
      semantic: 'thinking',
      pending: true,
    });
  };
}

function closeEventStream() {
  if (state.eventSource) {
    state.eventSource.close();
    state.eventSource = null;
  }
}

function handleEnvelope(envelope) {
  const isSilentRequest = Boolean(envelope?.requestId && state.silentRequestIds.has(envelope.requestId));
  if (!isSilentRequest) {
    appendLog(summarizeEnvelope(envelope));
  }

  if (envelope.type === 'response' && envelope.requestId) {
    const pending = state.pendingResponses.get(envelope.requestId);
    if (pending) {
      state.pendingResponses.delete(envelope.requestId);
      pending.resolve(envelope);
    } else {
      state.completedResponses.set(envelope.requestId, envelope);
      window.setTimeout(() => {
        state.completedResponses.delete(envelope.requestId);
        state.silentRequestIds.delete(envelope.requestId);
      }, 60000);
    }
  }

  if (envelope.type !== 'event') {
    return;
  }

  const payload = envelope.payload || {};
  const params = payload.params || {};
  const threadId = params.threadId || params.thread?.id || params.conversationId || null;
  state.lastEventReceivedAt = Date.now();
  if (!threadId || threadId === state.selectedThreadId) {
    noteSelectedThreadSignal(threadId || state.selectedThreadId);
  }
  notePendingEventPaint();
  if (isRemoteInteractiveRequest(payload.method)) {
    const request = rememberRemoteInteractiveRequest(payload);
    const activeFlag = requestActiveFlagForMethod(payload.method);
    if (threadId && activeFlag) {
      updateThreadRuntimeStatus(threadId, { type: 'active', activeFlags: [activeFlag] }, { markUnreadOnCompletion: false });
      if (threadId === state.selectedThreadId) {
        state.threadStatus = 'active';
      }
    }
    if (request?.turnId) {
      state.activeTurnId = request.turnId;
    }
    if (request?.method === 'item/tool/call') {
      handleDynamicToolCallRequest(request).catch((error) =>
        appendLog(`dynamic tool call failed: ${error.message}`)
      );
    } else {
      render(threadAndTranscriptRenderDirtyFlags, 'remote-interactive-request');
    }
  }
  const isOffscreenThreadEvent = Boolean(threadId && state.selectedThreadId && threadId !== state.selectedThreadId);
  if (isOffscreenThreadEvent) {
    handleOffscreenThreadEvent(payload.method, params, threadId);
  }
  if (threadId && state.selectedThreadId && threadId !== state.selectedThreadId) {
    return;
  }

  if (payload.method === 'item/agentMessage/delta' && typeof params.delta === 'string') {
    appendAssistantDelta(params.delta, params.itemId || null);
    return;
  }

  if (payload.method === 'turn/started') {
    markThreadOptimisticallyRunning(threadId || state.selectedThreadId);
    state.activeTurnId = params.turn?.id || params.turnId || '';
    bindSelectedThreadLiveOverlayToTurn(state.activeTurnId);
    const pendingItem = getPendingAssistantEntry();
    if (!pendingItem?.pending) {
      state.pendingAssistantId = null;
    }
    rebuildSelectedThreadTranscript(
      buildSelectedThreadCanonicalTranscript()
    );
    scheduleSelectedThreadRefresh({ delay: 80 });
    return;
  }

  if (handleRichLiveActivityEvent(payload.method, params)) {
    return;
  }

  if (handleLivePlanEvent(payload.method, params)) {
    return;
  }

  if (payload.method === 'item/completed' && params.item?.type === 'agentMessage') {
    finalizeAssistantItem(params.item.text || '', params.item.id || params.itemId || null);
    scheduleSelectedThreadRefresh({ delay: 60 });
    return;
  }

  if (payload.method === 'thread/status/changed' && params.status?.type) {
    if (!isAwaitingApprovalThread(params.status) && !isAwaitingResponseThread(params.status)) {
      clearPendingRemoteRequests(params.threadId || state.selectedThreadId);
    }
    updateThreadRuntimeStatus(params.threadId || state.selectedThreadId, params.status);
    if (!params.threadId || params.threadId === state.selectedThreadId) {
      state.threadStatus = params.status.type;
      const selectedRuntime = {
        ...(state.selectedThread?.status || {}),
        type: params.status.type,
        ...(Array.isArray(params.status.activeFlags) ? { activeFlags: params.status.activeFlags } : {}),
      };
      state.activeTurnId = findActiveTurnIdFromThread(state.selectedThread, selectedRuntime);
    }
    render(threadAndTranscriptRenderDirtyFlags, 'thread-status-changed');
    scheduleSelectedThreadRefresh({ delay: isRunningThread(params.status) ? 80 : 140 });
    return;
  }

  if (payload.method === 'thread/updated' && params.thread?.id) {
    state.allThreads = upsertThreadRecord(state.allThreads, params.thread);
    state.archivedThreads = upsertThreadRecord(state.archivedThreads, params.thread);
    if (state.selectedThread?.id === params.thread.id) {
      state.selectedThread = mergeThreadPayload(state.selectedThread, params.thread);
      state.selectedThreadCanonical = mergeThreadPayload(state.selectedThreadCanonical, params.thread);
      rebuildSelectedThreadTranscript(buildSelectedThreadCanonicalTranscript());
    }
    syncVisibleThreads();
    render(threadAndTranscriptRenderDirtyFlags, 'thread-updated');
    return;
  }

  if (
    (payload.method === 'sessionConfigured' || payload.method === 'codex/event/session_configured') &&
    (params.model || params.reasoning_effort)
  ) {
    if (params.model) {
      state.selectedModel = params.model;
    }
    if (params.reasoning_effort) {
      state.selectedReasoningEffort = params.reasoning_effort;
    }
    syncSelectedReasoningEffort();
    persistState();
    render(toolbarComposerRenderDirtyFlags, 'session-configured');
    return;
  }

  if (payload.method === 'model/rerouted' && params.toModel) {
    state.selectedModel = params.toModel;
    syncSelectedReasoningEffort();
    persistState();
    render(toolbarComposerRenderDirtyFlags, 'model-rerouted');
    return;
  }

  if (payload.method === 'turn/completed') {
    clearThreadOptimisticRunning(threadId || state.selectedThreadId);
    clearPendingRemoteRequests(threadId || state.selectedThreadId);
    const activeAssistant = getPendingAssistantEntry() || [...state.transcript].reverse().find((entry) => entry.role === 'assistant');
    finalizeLiveActivities(activeAssistant);
    state.pendingAssistantId = null;
    state.activeTurnId = '';
    refreshCurrentThreadResumeFromServer({ force: true }).catch((error) =>
      appendLog(`refresh completed turn failed: ${error.message}`)
    );
    render(threadAndTranscriptRenderDirtyFlags, 'turn-completed');
    return;
  }

  if (isTerminalTurnEvent(payload.method)) {
    clearThreadOptimisticRunning(threadId || state.selectedThreadId);
    clearPendingRemoteRequests(threadId || state.selectedThreadId);
    const activeAssistant = getPendingAssistantEntry() || [...state.transcript].reverse().find((entry) => entry.role === 'assistant');
    finalizeLiveActivities(activeAssistant);
    if (activeAssistant?.pending) {
      activeAssistant.pending = false;
    }
    state.pendingAssistantId = null;
    state.activeTurnId = '';
    state.threadStatus = 'idle';
    refreshCurrentThreadResumeFromServer({ force: true }).catch((error) =>
      appendLog(`refresh interrupted turn failed: ${error.message}`)
    );
    render(threadAndTranscriptRenderDirtyFlags, 'turn-terminal');
    return;
  }

  if (/^(item|turn|thread)\//.test(payload.method)) {
    scheduleSelectedThreadRefresh();
  }
}

function appendAssistantDelta(delta, itemId) {
  const stickTranscript = isTranscriptNearBottom();
  state.assistantText += delta;

  const item = findOrCreateLiveAssistantItem(itemId, state.activeTurnId);
  if (!item) {
    return;
  }

  item.pending = true;
  item.thinking = false;
  item.activity = false;
  finalizeLiveActivities(item);
  item.text += delta;
  state.pendingAssistantId = item.id;
  state.forceTranscriptScroll = stickTranscript;
  rebuildSelectedThreadTranscript(
    buildSelectedThreadCanonicalTranscript()
  );
  render(liveTranscriptRenderDirtyFlags, 'assistant-delta');
}

function finalizeAssistantItem(text, itemId) {
  const stickTranscript = isTranscriptNearBottom();
  let item =
    findSelectedThreadLiveAssistantItem({
      itemId,
      assistantId: state.pendingAssistantId,
      turnId: state.activeTurnId,
    }) ||
    ensureSelectedThreadLiveAssistantEntry(state.transcript.find((entry) => entry.id === itemId)) ||
    ensureSelectedThreadLiveAssistantEntry(state.transcript.find((entry) => entry.id === state.pendingAssistantId));
  if (!item) {
    item = {
      id: itemId || `assistant-${Date.now()}`,
      role: 'assistant',
      label: 'Codex',
      text: '',
      turnId: state.activeTurnId || '',
      itemId: itemId || '',
      streamKey: selectedThreadAssistantStreamKey({ turnId: state.activeTurnId, itemId, assistantId: itemId }),
    };
    ensureSelectedThreadLiveOverlay().assistantEntries.push(item);
  }
  updateSelectedThreadLiveAssistantIdentity(item, {
    turnId: item.turnId || state.activeTurnId,
    itemId: item.itemId || itemId || '',
    clientTurnKey: item.clientTurnKey || '',
    assistantId: item.id,
  });
  if (!item.text && text) {
    item.text = text;
  }
  item.pending = false;
  item.thinking = false;
  item.activity = isActivityLikeText(item.text);
  if (!item.completedAt) {
    item.completedAt = Date.now();
  }
  finalizeLiveActivities(item);
  if (!item.durationLabel && Number.isFinite(item.startedAt)) {
    item.durationLabel = formatDuration(Date.now() - item.startedAt);
  }
  if (item.durationLabel) {
    state.lastCompletedAssistantMeta = {
      threadId: state.selectedThreadId,
      durationLabel: item.durationLabel,
    };
  }
  pruneAssistantPlanState(item);
  state.assistantText = item.text;
  state.pendingAssistantId = item.id;
  state.forceTranscriptScroll = stickTranscript;
  rebuildSelectedThreadTranscript(
    buildSelectedThreadCanonicalTranscript()
  );
  render(liveTranscriptRenderDirtyFlags, 'assistant-finalized');
}

async function refreshCurrentThreadFromServer(options = {}) {
  if (previewMode || !state.selectedThreadId || !state.remoteSessionId) {
    return;
  }
  const { force = false } = options;
  if (!force && shouldDeferSelectedThreadRefresh()) {
    markSelectedThreadRefreshDeferred();
    return;
  }

  const threadId = state.selectedThreadId;
  const loadSequence = state.threadLoadSequence;
  const requestedHistoryMode = state.selectedThreadHistoryMode;
  const previewSync = beginSelectedThreadSyncRequest(threadId, 'read', loadSequence);
  notePollRequest('read');
  const response = await sendRequest('thread/read', { threadId }, { silent: true });
  if (!isCurrentSelectedThreadSyncRequest(previewSync)) {
    return;
  }
  const thread = response?.payload?.result?.thread;
  if (!thread?.id) {
    return;
  }
  const cachedThread = getCachedThread(thread.id);
  const mergedThread = mergeThreadPayload(cachedThread, thread);
  const hasFullCachedHistory =
    getCachedThreadMode(thread.id) === 'full' &&
    Array.isArray(mergedThread.turns) &&
    mergedThread.turns.length;
  const shouldKeepFullHistory = requestedHistoryMode === 'full' && hasFullCachedHistory;
  if (shouldKeepFullHistory) {
    cacheThread(mergedThread, { historyMode: 'full' });
  }
  applyLoadedThread(mergedThread, {
    skipLog: true,
    isFullThread: shouldKeepFullHistory,
    preserveScrollPosition: true,
  });
  if (state.lastCompletedAssistantMeta?.threadId === thread.id) {
    const lastAssistant = [...state.transcript].reverse().find((entry) => entry.role === 'assistant');
    if (lastAssistant) {
      lastAssistant.durationLabel = state.lastCompletedAssistantMeta.durationLabel;
      render(liveTranscriptRenderDirtyFlags, 'thread-refresh-duration');
    }
  }
}

async function refreshCurrentThreadPreviewFromServer(options = {}) {
  if (previewMode || !state.selectedThreadId || !state.remoteSessionId) {
    return;
  }
  const { force = false } = options;
  if (!force && shouldDeferSelectedThreadRefresh()) {
    markSelectedThreadRefreshDeferred();
    return;
  }

  const threadId = state.selectedThreadId;
  const loadSequence = state.threadLoadSequence;
  const previewSync = beginSelectedThreadSyncRequest(threadId, 'read', loadSequence);
  notePollRequest('read');
  const response = await sendRequest('thread/read', { threadId }, { silent: true });
  if (!isCurrentSelectedThreadSyncRequest(previewSync)) {
    return;
  }
  const thread = response?.payload?.result?.thread;
  if (!thread?.id) {
    return;
  }

  const cachedThread = getCachedThread(thread.id);
  const mergedThread = mergeThreadPayload(cachedThread, thread);
  const hasFullCachedHistory = getCachedThreadMode(thread.id) === 'full' && Array.isArray(mergedThread.turns) && mergedThread.turns.length;
  const shouldKeepFullHistory = state.selectedThreadHistoryMode === 'full' && hasFullCachedHistory;

  cacheThread(mergedThread, { historyMode: shouldKeepFullHistory ? 'full' : 'preview' });
  applyLoadedThread(mergedThread, {
    skipLog: true,
    isFullThread: shouldKeepFullHistory,
    preserveScrollPosition: true,
  });
}

async function refreshCurrentThreadResumeFromServer(options = {}) {
  if (previewMode || !state.selectedThreadId || !state.remoteSessionId) {
    return;
  }
  const { force = false } = options;
  if (!force && shouldDeferSelectedThreadRefresh()) {
    markSelectedThreadRefreshDeferred();
    return;
  }

  const threadId = state.selectedThreadId;
  const loadSequence = state.threadLoadSequence;
  const isFullThread = state.selectedThreadHistoryMode === 'full';
  const resumeSync = beginSelectedThreadSyncRequest(threadId, 'resume', loadSequence);
  notePollRequest('resume');
  const response = await sendRequest('thread/resume', { threadId }, { silent: true });
  if (!isCurrentSelectedThreadSyncRequest(resumeSync)) {
    return;
  }
  const thread = response?.payload?.result?.thread;
  if (!thread?.id) {
    return;
  }
  cacheThread(thread, { historyMode: isFullThread ? 'full' : 'preview' });
  applyLoadedThread(thread, {
    skipLog: true,
    isFullThread,
    preserveScrollPosition: true,
  });
}

function clearStaleApprovalState(threadId = state.selectedThreadId) {
  if (!threadId) {
    return;
  }

  clearPendingRemoteRequests(threadId);
  const thread =
    (state.selectedThread?.id === threadId
      ? state.selectedThread
      : state.allThreads.find((entry) => entry.id === threadId)) || null;
  const latestTurnRuntime = normalizeTurnRuntimeStatus(latestTurnForThread(thread)?.status);
  updateThreadRuntimeStatus(
    threadId,
    {
      type: latestTurnRuntime === 'active' ? 'active' : 'idle',
    },
    { markUnreadOnCompletion: false }
  );
}

function findOrCreateLiveAssistantItem(itemId, turnId = '') {
  const overlay = ensureSelectedThreadLiveOverlay();
  const pendingItem = getPendingAssistantEntry();
  const activePendingClientTurnKey = String(overlay.pendingClientTurnKey || '').trim();
  let item =
    findSelectedThreadLiveAssistantItem({
      itemId,
      pendingOnly: true,
    }) ||
    findSelectedThreadLiveAssistantItem({
      assistantId: state.pendingAssistantId,
      turnId,
      pendingOnly: true,
    }) ||
    findSelectedThreadLiveAssistantItem({
      clientTurnKey: activePendingClientTurnKey,
      pendingOnly: true,
    }) ||
    findSelectedThreadLiveAssistantItem({
      turnId,
      pendingOnly: true,
    });
  if (item) {
    updateSelectedThreadLiveAssistantIdentity(item, {
      turnId: item.turnId || turnId,
      itemId: item.itemId || itemId || '',
      clientTurnKey: item.clientTurnKey || activePendingClientTurnKey,
      assistantId: item.id,
    });
    state.pendingAssistantId = item.id;
    return item;
  }

  if (pendingItem && pendingItem.pending && (!turnId || !pendingItem.turnId || pendingItem.turnId === turnId)) {
    const persistedPendingItem = ensureSelectedThreadLiveAssistantEntry(pendingItem) || pendingItem;
    updateSelectedThreadLiveAssistantIdentity(persistedPendingItem, {
      turnId: pendingItem.turnId || turnId,
      itemId: pendingItem.itemId || itemId || '',
      clientTurnKey: pendingItem.clientTurnKey || activePendingClientTurnKey,
      assistantId: pendingItem.id,
    });
    state.pendingAssistantId = persistedPendingItem.id;
    return persistedPendingItem;
  }

  if (!itemId && turnId) {
    const itemForTurn = findSelectedThreadLiveAssistantItem({
      turnId,
      pendingOnly: true,
    });
    if (itemForTurn) {
      state.pendingAssistantId = itemForTurn.id;
      return itemForTurn;
    }
  }

  item = {
    id: itemId || `assistant-${Date.now()}`,
    role: 'assistant',
    label: 'Codex',
    text: '',
    pending: true,
    thinking: false,
    activity: false,
    activities: [],
    startedAt: Date.now(),
    turnId: turnId || '',
    itemId: itemId || '',
    clientTurnKey: activePendingClientTurnKey,
  };
  updateSelectedThreadLiveAssistantIdentity(item, { assistantId: item.id });
  overlay.assistantEntries.push(item);
  state.pendingAssistantId = item.id;
  return item;
}

function handleRichLiveActivityEvent(method, params) {
  if (!method) {
    return false;
  }

  if (method === 'item/reasoning/summaryTextDelta' || method === 'item/reasoning/textDelta') {
    const delta = params.summaryTextDelta || params.delta || params.textDelta || '';
    const itemId = params.itemId || 'reasoning';
    upsertLiveActivityItem({
      id: `activity-${itemId}`,
      text: delta || 'Thinking',
      semantic: 'thinking',
      pending: true,
      append: Boolean(delta),
      turnId: params.turnId || state.activeTurnId,
    });
    return true;
  }

  if (method === 'item/mcpToolCall/progress') {
    const summary =
      params.message ||
      params.progress ||
      params.status ||
      params.title ||
      formatToolLabel(params.server, params.toolName) ||
      'Using tool';
    const itemId = params.itemId || params.toolCallId || 'tool';
    upsertLiveActivityItem({
      id: `activity-${itemId}`,
      text: truncateLiveActivityText(summary),
      semantic: classifyActivityLine(summary) === 'generic' ? 'tool' : classifyActivityLine(summary),
      pending: true,
      turnId: params.turnId || state.activeTurnId,
    });
    return true;
  }

  if (method === 'item/commandExecution/outputDelta') {
    const summary = summarizeCommandProgress(params);
    if (!summary) {
      return true;
    }
    upsertLiveActivityItem({
      id: `activity-${params.itemId || params.commandId || 'command'}`,
      text: summary,
      semantic: 'run',
      pending: true,
      kind: 'command',
      command: params.command || params.title || params.label || '',
      output: params.outputDelta || params.delta || params.chunk || '',
      outputAppend: true,
      statusLabel: 'Running',
      turnId: params.turnId || state.activeTurnId,
    });
    return true;
  }

  if (method === 'item/fileChange/outputDelta') {
    const summary = summarizeFileChangeProgress(params);
    if (!summary) {
      return true;
    }
    upsertLiveActivityItem({
      id: `activity-${params.itemId || params.fileChangeId || 'file-change'}`,
      text: summary,
      semantic: 'edit',
      pending: true,
      itemId: params.itemId || params.fileChangeId || '',
      turnId: params.turnId || state.activeTurnId,
    });
    return true;
  }

  if (method === 'item/started' || method === 'item/completed') {
    return handleStructuredItemActivity(params, method === 'item/completed');
  }

  return false;
}

function handleLivePlanEvent(method, params) {
  if (!method || !/plan|todo|tasklist/i.test(method)) {
    return false;
  }

  if (method === 'item/plan/delta') {
    const deltaPlan = normalizePlanItem(params);
    if (hasMeaningfulPlanState(deltaPlan)) {
      return applyPlanUpdateToTranscript({
        turnId: params.turnId || state.activeTurnId,
        itemId: params.itemId || 'plan',
        plan: deltaPlan,
        completed: false,
      });
    }
    upsertLiveActivityItem({
      id: `activity-plan-delta-${params.turnId || params.itemId || 'plan'}`,
      text: 'Updating plan',
      semantic: 'thinking',
      pending: true,
      turnId: params.turnId || state.activeTurnId,
    });
    return true;
  }

  const plan = normalizePlanItem(params);
  if (!hasMeaningfulPlanState(plan)) {
    return false;
  }

  return applyPlanUpdateToTranscript({
    turnId: params.turnId || state.activeTurnId,
    itemId: params.itemId || 'plan',
    plan,
    completed: false,
  });
}

function pruneDuplicatePlanOnlyAssistantItems(primaryItem, turnId = '') {
  if (!primaryItem || !turnId) {
    return;
  }

  const overlay = ensureSelectedThreadLiveOverlay();
  overlay.assistantEntries = overlay.assistantEntries.filter((entry) => {
    if (!entry || entry.id === primaryItem.id) {
      return true;
    }
    if (entry.role !== 'assistant' || entry.turnId !== turnId) {
      return true;
    }

    const hasText = Boolean(String(entry.text || '').trim());
    const hasActivities = Array.isArray(entry.activities) && entry.activities.length > 0;
    const hasPlan = hasRenderablePlanState(entry);
    const isLive = Boolean(entry.pending || entry.thinking);

    if (isLive || hasText || hasActivities || !hasPlan) {
      return true;
    }

    return false;
  });
}

function shouldKeepAssistantPendingAfterPlanUpdate(turnId, completed) {
  if (!completed) {
    return true;
  }
  if (turnId && state.activeTurnId && String(turnId) === String(state.activeTurnId)) {
    return true;
  }
  return isRunningThread(getThreadRuntimeStatus(state.selectedThread));
}

function applyPlanUpdateToTranscript({ turnId = '', itemId = '', plan, completed = false } = {}) {
  if (!hasMeaningfulPlanState(plan)) {
    return false;
  }

  const stickTranscript = isTranscriptNearBottom();
  const normalizedTurnId = turnId || state.activeTurnId;
  const assistant = findOrCreateLiveAssistantItem(null, normalizedTurnId);
  if (!assistant) {
    return false;
  }

  clearLiveActivityItem(`activity-plan-delta-${normalizedTurnId || itemId || 'plan'}`, { silent: true });
  assistant.plan = mergePlanState(assistant.plan, plan);
  assistant.planExplanation = plan.explanation || assistant.planExplanation || '';
  assistant.planImplementationText = plan.implementationText || assistant.planImplementationText || '';
  assistant.planImplementationCompleted =
    typeof plan.implementationCompleted === 'boolean'
      ? plan.implementationCompleted || Boolean(assistant.planImplementationCompleted)
      : Boolean(assistant.planImplementationCompleted);
  assistant.pending = shouldKeepAssistantPendingAfterPlanUpdate(normalizedTurnId, completed);
  assistant.thinking = false;
  pruneDuplicatePlanOnlyAssistantItems(assistant, normalizedTurnId);
  state.pendingAssistantId = assistant.id;
  state.forceTranscriptScroll = stickTranscript;
  rebuildSelectedThreadTranscript(
    buildSelectedThreadCanonicalTranscript()
  );
  render(liveTranscriptRenderDirtyFlags, 'plan-update');
  return true;
}

function upsertLiveActivityItem({
  id,
  text,
  semantic,
  pending = true,
  append = false,
  turnId = '',
  command = '',
  output = '',
  outputAppend = false,
  statusLabel = '',
  kind = '',
  itemId = '',
  path = '',
  linesAdded = 0,
  linesDeleted = 0,
  patches = [],
  patchText = '',
} = {}) {
  const value = String(text || '').trim();
  if (!id || (!value && !command && !output && !path)) {
    return;
  }

  const stickTranscript = isTranscriptNearBottom();
  const item = findOrCreateLiveAssistantItem(null, turnId || state.activeTurnId);
  if (!item) {
    return;
  }

  if (!Array.isArray(item.activities)) {
    item.activities = [];
  }

  let activity = item.activities.find((entry) => entry.id === id);
  if (!activity) {
    activity = {
      id,
      text: '',
      semantic: semantic || classifyActivityLine(value),
      live: pending,
      command: '',
      output: '',
      statusLabel: '',
      kind: '',
      itemId: '',
      path: '',
      linesAdded: 0,
      linesDeleted: 0,
      patches: [],
      patchText: '',
      updatedAt: Date.now(),
    };
    item.activities.push(activity);
  }

  activity.semantic = semantic || activity.semantic || classifyActivityLine(value);
  if (value) {
    activity.text = append ? truncateLiveActivityText(`${activity.text || ''}${value}`) : truncateLiveActivityText(value);
  }
  if (command) {
    activity.command = command;
  }
  if (output) {
    activity.output = outputAppend ? truncateActivityOutput(`${activity.output || ''}${output}`) : truncateActivityOutput(output);
  }
  if (statusLabel) {
    activity.statusLabel = statusLabel;
  }
  if (kind) {
    activity.kind = kind;
  } else if ((semantic || activity.semantic) === 'run') {
    activity.kind = 'command';
  }
  if (itemId) {
    activity.itemId = itemId;
  }
  if (path) {
    activity.path = path;
  }
  if (Number.isFinite(linesAdded)) {
    activity.linesAdded = linesAdded;
  }
  if (Number.isFinite(linesDeleted)) {
    activity.linesDeleted = linesDeleted;
  }
  if (Array.isArray(patches) && patches.length) {
    activity.patches = patches;
  }
  if (patchText) {
    activity.patchText = patchText;
  }
  activity.live = pending;
  activity.updatedAt = Date.now();
  item.pending = pending || item.pending;
  item.thinking = false;
  state.forceTranscriptScroll = stickTranscript;
  rebuildSelectedThreadTranscript(
    buildSelectedThreadCanonicalTranscript()
  );
  render(liveTranscriptRenderDirtyFlags, 'live-activity-upsert');
}

function hasMeaningfulPlanState(plan) {
  return Boolean(
    Array.isArray(plan?.items) && plan.items.length ||
    String(plan?.explanation || '').trim() ||
    String(plan?.implementationText || '').trim()
  );
}

function hasRenderablePlanState(item) {
  if (!item) {
    return false;
  }
  return hasMeaningfulPlanState({
    items: item.plan?.items,
    explanation: item.planExplanation || item.plan?.explanation || '',
    implementationText: item.planImplementationText || '',
  });
}

function shouldRenderPlanPanel(item) {
  if (!hasRenderablePlanState(item)) {
    return false;
  }

  if (item?.pending || item?.thinking) {
    return true;
  }

  const activities = Array.isArray(item?.activities) ? item.activities : [];
  const hasLivePlanActivity = activities.some(
    (entry) => String(entry?.semantic || '').toLowerCase() === 'plan' && Boolean(entry?.live)
  );
  if (hasLivePlanActivity) {
    return true;
  }

  const hasLiveMetaActivity = activities.some((entry) => Boolean(entry?.live));
  if (hasLiveMetaActivity) {
    return true;
  }

  return false;
}

function pruneAssistantPlanState(item) {
  if (!item || item.role !== 'assistant') {
    return item;
  }
  if (!hasRenderablePlanState(item) || shouldRenderPlanPanel(item)) {
    return item;
  }
  item.plan = null;
  item.planExplanation = '';
  item.planImplementationText = '';
  item.planImplementationCompleted = false;
  return item;
}

function pruneTranscriptPlanPanels(transcript) {
  const entries = Array.isArray(transcript) ? transcript : [];
  return entries.filter((item) => {
    if (!item || item.role !== 'assistant') {
      return true;
    }
    pruneAssistantPlanState(item);
    const hasText = Boolean(String(item.text || '').trim());
    const hasActivities = Array.isArray(item.activities) && item.activities.length > 0;
    const hasPlan = hasRenderablePlanState(item);
    const isLive = Boolean(item.pending || item.thinking);
    if (!hasText && !hasActivities && !hasPlan && !isLive) {
      return false;
    }
    return true;
  });
}

function planStatusRank(status) {
  switch (normalizePlanStatus(status)) {
    case 'completed':
      return 2;
    case 'in_progress':
      return 1;
    default:
      return 0;
  }
}

function mergePlanItems(existingItems, nextItems) {
  const existing = Array.isArray(existingItems) ? existingItems : [];
  const incoming = Array.isArray(nextItems) ? nextItems : [];
  if (!existing.length) {
    return incoming.slice();
  }
  if (!incoming.length) {
    return existing.slice();
  }

  const existingByText = new Map(
    existing.map((entry) => [String(entry?.text || '').trim().toLowerCase(), entry]).filter(([text]) => text)
  );
  const incomingByText = new Map(
    incoming.map((entry) => [String(entry?.text || '').trim().toLowerCase(), entry]).filter(([text]) => text)
  );
  const incomingIsSubset = incoming.every((entry) => existingByText.has(String(entry?.text || '').trim().toLowerCase()));
  const existingIsSubset = existing.every((entry) => incomingByText.has(String(entry?.text || '').trim().toLowerCase()));

  if (incomingIsSubset) {
    return existing.map((entry) => {
      const key = String(entry?.text || '').trim().toLowerCase();
      const incomingEntry = incomingByText.get(key);
      if (!incomingEntry) {
        return entry;
      }
      const status =
        planStatusRank(entry.status) > planStatusRank(incomingEntry.status) ? entry.status : incomingEntry.status;
      return {
        ...incomingEntry,
        status: normalizePlanStatus(status),
      };
    });
  }

  return incoming.map((entry) => {
    const key = String(entry?.text || '').trim().toLowerCase();
    const previous = existingByText.get(key);
    if (!previous) {
      return entry;
    }
    const status =
      planStatusRank(previous.status) > planStatusRank(entry.status) ? previous.status : entry.status;
    return {
      ...entry,
      status: normalizePlanStatus(status),
    };
  }).concat(
    existingIsSubset
      ? []
      : existing.filter((entry) => {
          const key = String(entry?.text || '').trim().toLowerCase();
          return key && !incomingByText.has(key);
        })
  );
}

function mergePlanState(existingPlan, nextPlan) {
  if (!hasMeaningfulPlanState(existingPlan)) {
    return nextPlan ? { ...nextPlan, items: Array.isArray(nextPlan.items) ? nextPlan.items.slice() : [] } : { items: [] };
  }
  if (!hasMeaningfulPlanState(nextPlan)) {
    return existingPlan
      ? { ...existingPlan, items: Array.isArray(existingPlan.items) ? existingPlan.items.slice() : [] }
      : { items: [] };
  }
  return {
    items: mergePlanItems(existingPlan?.items, nextPlan?.items),
    explanation: String(nextPlan?.explanation || '').trim() || String(existingPlan?.explanation || '').trim() || '',
    implementationText:
      String(nextPlan?.implementationText || '').trim() ||
      String(existingPlan?.implementationText || '').trim() ||
      '',
    implementationCompleted:
      typeof nextPlan?.implementationCompleted === 'boolean'
        ? nextPlan.implementationCompleted || Boolean(existingPlan?.implementationCompleted)
        : Boolean(existingPlan?.implementationCompleted),
  };
}

function clearLiveActivityItem(id, options = {}) {
  if (!id) {
    return;
  }
  let changed = false;
  for (const entry of ensureSelectedThreadLiveOverlay().assistantEntries) {
    if (!Array.isArray(entry.activities)) {
      continue;
    }
    const next = entry.activities.filter((item) => item.id !== id);
    if (next.length !== entry.activities.length) {
      entry.activities = next;
      changed = true;
    }
  }
  if (changed) {
    rebuildSelectedThreadTranscript(
      buildSelectedThreadCanonicalTranscript()
    );
  }
  if (changed && !options.silent) {
    render(liveTranscriptRenderDirtyFlags, 'live-activity-clear');
  }
}

function finalizeLiveActivities(item) {
  if (!item || !Array.isArray(item.activities)) {
    return;
  }
  for (const activity of item.activities) {
    activity.live = false;
  }
}

function removeTranscriptItemById(id) {
  const index = state.transcript.findIndex((entry) => entry.id === id);
  if (index >= 0) {
    state.transcript.splice(index, 1);
  }
}

function isActivityLikeText(text) {
  const value = splitAssistantDisplayText(text).text;
  if (!value) {
    return false;
  }
  if (value.length > 180) {
    return false;
  }
  if (/\n\n/.test(value) || /```|^#{1,6}\s+/m.test(value) || /^[-*+]\s+/m.test(value)) {
    return false;
  }
  return (
    /^(Thinking|Exploring|Explored|Searched|Searching|Search complete|Read |Reading |Edited |Editing |Ran |Running |Background terminal|Called |Calling |Applied |Applying |Updated |Updating |Created |Creating |Deleted |Deleting |Opened |Loading |Loaded |Using tool|Use tool|Inspecting )/i.test(
      value
    ) || isLikelyProgressNarrationText(value)
  );
}

function isLikelyProgressNarrationText(text) {
  const value = String(text || '').trim();
  if (!value || !/[\u3400-\u9fff]/.test(value)) {
    return false;
  }

  const hasProgressPrefix = /^(我(先|继续|补|来|再|把|用)|先(看|确认|做)|现在(做|先)|正在|准备|原因我)/.test(value);
  if (!hasProgressPrefix) {
    return false;
  }

  return /(验证|检查|确认|排查|定位|修|改|调整|预览|烟测|部署|重启|哈希|发到公网|逻辑|展开|折叠|渲染|activity|tool|thread|transcript|preview|playwright|task)/i.test(
    value
  );
}

function shouldRenderInlineActivity(item) {
  if (!item || item.role !== 'assistant') {
    return false;
  }
  const visibleText = splitAssistantDisplayText(item.text || '').text;
  if (item.activity) {
    return true;
  }
  if (!item.pending || !visibleText) {
    return false;
  }
  return isActivityLikeText(visibleText);
}

function formatDuration(durationMs) {
  const safe = Math.max(0, Number(durationMs) || 0);
  if (safe < 1000) {
    return '<1s';
  }
  if (safe < 60_000) {
    return `${Math.round(safe / 1000)}s`;
  }
  const minutes = Math.floor(safe / 60_000);
  const seconds = Math.round((safe % 60_000) / 1000);
  if (!seconds) {
    return `${minutes}m`;
  }
  return `${minutes}m ${seconds}s`;
}

function classifyActivityLine(text) {
  const value = String(text || '').trim().toLowerCase();
  if (!value) {
    return 'generic';
  }
  if (
    value.startsWith('thinking') ||
    value.startsWith('reasoning') ||
    value.startsWith('analyz') ||
    value.startsWith('planning') ||
    value.startsWith('reconnecting') ||
    value.startsWith('reconnect') ||
    value.startsWith('waiting')
  ) {
    return 'thinking';
  }
  if (
    value.startsWith('search') ||
    value.startsWith('explored') ||
    value.startsWith('exploring') ||
    value.startsWith('grep') ||
    value.startsWith('find')
  ) {
    return 'search';
  }
  if (
    value.startsWith('read') ||
    value.startsWith('inspect') ||
    value.startsWith('open') ||
    value.startsWith('view')
  ) {
    return 'read';
  }
  if (
    value.startsWith('edit') ||
    value.startsWith('update') ||
    value.startsWith('create') ||
    value.startsWith('delete') ||
    value.startsWith('write') ||
    value.startsWith('patch')
  ) {
    return 'edit';
  }
  if (
    value.startsWith('run') ||
    value.startsWith('background terminal') ||
    value.startsWith('command') ||
    value.startsWith('$ ') ||
    value.startsWith('npm ') ||
    value.startsWith('pnpm ') ||
    value.startsWith('node ')
  ) {
    return 'run';
  }
  if (
    value.startsWith('call') ||
    value.startsWith('using tool') ||
    value.startsWith('use tool') ||
    value.startsWith('compact') ||
    value.startsWith('tool') ||
    value.startsWith('mcp')
  ) {
    if (value.startsWith('compact') || value.includes('context')) {
      return 'compact';
    }
    return 'tool';
  }
  return 'generic';
}

function activityIconSvgForClass(value, options = {}) {
  const liveClass = options.live ? ' activity-icon-live' : '';
  if (options.live) {
    return `
      <svg class="activity-icon-svg${liveClass}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.1" stroke="currentColor" stroke-width="1.6" opacity="0.22" />
        <path d="M8 2.9a5.1 5.1 0 0 1 4.3 2.35" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
    `;
  }
  switch (value) {
    case 'thinking':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 2.5a4 4 0 0 0-2.6 7.04c.48.42.8.98.92 1.6h3.36c.12-.62.44-1.18.92-1.6A4 4 0 0 0 8 2.5Z" />
          <path d="M6.7 13h2.6" />
          <path d="M7 14.5h2" />
        </svg>
      `;
    case 'search':
    case 'explore':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="7" cy="7" r="3.75" />
          <path d="M10 10l3 3" />
        </svg>
      `;
    case 'read':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3.25 3.5h4a2 2 0 0 1 2 2v7H5a1.75 1.75 0 0 0-1.75 1.75V3.5Z" />
          <path d="M12.75 3.5h-4a2 2 0 0 0-2 2v7H11a1.75 1.75 0 0 1 1.75 1.75V3.5Z" />
        </svg>
      `;
    case 'edit':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 11.75 2.5 13.5 4.25 13l6.9-6.9-1.25-1.25L3 11.75Z" />
          <path d="m8.95 4.65 1.25 1.25" />
          <path d="M9.95 3.65 11 2.6a1.15 1.15 0 0 1 1.63 1.63l-1.05 1.05" />
        </svg>
      `;
    case 'run':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 4.25h10v7.5H3z" />
          <path d="m6 7 1.9 1-1.9 1" />
          <path d="M9.4 9h1.85" />
        </svg>
      `;
    case 'tool':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="m9.75 3.25 3 3" />
          <path d="M11.25 2.25a2 2 0 0 0 2.5 2.5l-3.6 3.6a2 2 0 0 1-2.83 0L5 6.03a2 2 0 0 1 0-2.83l3.6-3.6a2 2 0 0 0 2.65 2.65Z" transform="translate(-1 2.5)" />
        </svg>
      `;
    case 'plan':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 4.25h8" />
          <path d="M4 8h8" />
          <path d="M4 11.75h5.5" />
          <circle cx="2.6" cy="4.25" r=".6" fill="currentColor" stroke="none" />
          <circle cx="2.6" cy="8" r=".6" fill="currentColor" stroke="none" />
          <circle cx="2.6" cy="11.75" r=".6" fill="currentColor" stroke="none" />
        </svg>
      `;
    case 'compact':
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2.75" y="3" width="7.5" height="5" rx="1.25" />
          <rect x="5.75" y="8" width="7.5" height="5" rx="1.25" />
        </svg>
      `;
    default:
      return `
        <svg class="activity-icon-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="8" cy="8" r="3.2" />
        </svg>
      `;
  }
}

function normalizeActivityEntry(entry) {
  if (!entry) {
    return { text: '', semantic: 'generic', live: false };
  }
  if (typeof entry === 'string') {
    return { text: entry, semantic: classifyActivityLine(entry), live: false };
  }
  const text = entry.text || entry.label || '';
  return {
    text,
    semantic: entry.semantic || classifyActivityLine(text),
    live: Boolean(entry.live),
    plan: entry.plan || null,
    command: entry.command || '',
    output: entry.output || '',
    statusLabel: entry.statusLabel || '',
    kind: entry.kind || '',
    path: entry.path || '',
    linesAdded: Number(entry.linesAdded) || 0,
    linesDeleted: Number(entry.linesDeleted) || 0,
    turnId: entry.turnId || '',
    detail: entry.detail || '',
  };
}

function isPlanLikeItem(item) {
  const type = String(item?.type || '').toLowerCase();
  if (
    type === 'plan' ||
    type === 'todolist' ||
    type === 'todo-list' ||
    type === 'tasklist' ||
    type === 'updateplan' ||
    type === 'planupdate' ||
    type === 'planimplementation'
  ) {
    return true;
  }
  const candidates =
    item?.items ||
    item?.plan ||
    item?.steps ||
    item?.entries ||
    item?.structuredOutput?.items ||
    item?.structuredOutput?.plan?.items ||
    item?.structuredOutput?.steps;
  return Boolean(
    (Array.isArray(candidates) &&
      candidates.some((entry) => String(entry?.text || entry?.step || entry?.title || '').trim())) ||
      String(item?.explanation || '').trim() ||
      String(item?.planContent || '').trim()
  );
}

function normalizePlanItem(item) {
  const implementationText = String(
    item?.planContent ||
      item?.implementation ||
      item?.implementationText ||
      item?.details ||
      item?.text ||
      ''
  ).trim();
  const candidates =
    item?.items ||
    item?.todo ||
    item?.todos ||
    item?.todoItems ||
    item?.todo_list ||
    item?.plan ||
    item?.steps ||
    item?.entries ||
    item?.structuredOutput?.items ||
    item?.structuredOutput?.todo ||
    item?.structuredOutput?.todos ||
    item?.structuredOutput?.todoItems ||
    item?.structuredOutput?.plan?.items ||
    item?.structuredOutput?.steps ||
    [];
  const items = Array.isArray(candidates)
    ? candidates
        .map((entry) => ({
          text: String(entry?.text || entry?.step || entry?.title || '').trim(),
          status: normalizePlanStatus(entry?.status),
        }))
        .filter((entry) => entry.text)
    : [];
  return {
    items,
    explanation: String(item?.explanation || item?.structuredOutput?.explanation || '').trim(),
    implementationText,
    implementationCompleted:
      typeof item?.isCompleted === 'boolean'
        ? item.isCompleted
        : typeof item?.completed === 'boolean'
          ? item.completed
          : false,
  };
}

function normalizePlanStatus(value) {
  const status = String(value || '').toLowerCase();
  if (status === 'completed' || status === 'done') {
    return 'completed';
  }
  if (status === 'in_progress' || status === 'inprogress' || status === 'active' || status === 'running') {
    return 'in_progress';
  }
  return 'pending';
}

function handleStructuredItemActivity(params, completed) {
  const item = params.item;
  const type = String(item?.type || '');
  const turnId = params.turnId || state.activeTurnId;
  if (!type) {
    return false;
  }

  if (type === 'reasoning') {
    upsertLiveActivityItem({
      id: `activity-${item.id || 'reasoning'}`,
      text: summarizeReasoningItem(item),
      semantic: 'thinking',
      pending: !completed,
      turnId,
    });
    return true;
  }

  if (type === 'commandExecution') {
    upsertLiveActivityItem({
      id: `activity-${item.id || item.processId || 'command'}`,
      text: summarizeCommandExecutionItem(item, completed),
      semantic: 'run',
      pending: !completed && String(item.status || '').toLowerCase() !== 'completed',
      kind: 'command',
      command:
        (Array.isArray(item.commandActions) ? item.commandActions[0]?.command || item.commandActions[0]?.cmd : '') ||
        item.command ||
        '',
      output: item.rawOutput || item.output || '',
      statusLabel: commandStatusLabel(item, completed),
      turnId,
    });
    return true;
  }

  if (type === 'mcpToolCall') {
    const label = formatToolLabel(item.server, item.tool) || item.tool || 'tool';
    upsertLiveActivityItem({
      id: `activity-${item.id || 'tool'}`,
      text: completed ? `Used ${label}` : `Using ${label}`,
      semantic: 'tool',
      pending: !completed && String(item.status || '').toLowerCase() !== 'completed',
      turnId,
    });
    return true;
  }

  if (type === 'collabAgentToolCall') {
    upsertLiveActivityItem({
      id: `activity-${item.id || 'collab-agent'}`,
      text: summarizeCollabAgentToolCall(item),
      semantic: 'tool',
      pending: !completed && String(item.status || '').toLowerCase() !== 'completed',
      kind: 'collab',
      statusLabel: collabAgentStatusLabel(item, completed),
      output: collabAgentOutput(item),
      turnId,
    });
    return true;
  }

  if (isPlanLikeItem(item)) {
    const plan = normalizePlanItem(item);
    return applyPlanUpdateToTranscript({
      turnId,
      itemId: item.id || item.itemId || 'plan',
      plan,
      completed,
    });
  }

  if (type === 'fileChange') {
    const changes = extractFileChangePatchEntries(item);
    upsertLiveActivityItem({
      id: `activity-${item.id || 'file-change'}`,
      text: summarizeFileChangeItem(item, completed),
      semantic: 'edit',
      pending: !completed && String(item.status || '').toLowerCase() !== 'completed',
      kind: 'edit',
      itemId: item.id || '',
      path: item.path || changes[0]?.newPath || changes[0]?.oldPath || '',
      linesAdded: changes.reduce((sum, change) => sum + (Number(change?.linesAdded) || 0), 0),
      linesDeleted: changes.reduce((sum, change) => sum + (Number(change?.linesDeleted) || 0), 0),
      patches: changes,
      patchText: String(item.patchText || ''),
      turnId,
    });
    return true;
  }

  return false;
}

function summarizeReasoningItem(item) {
  const summary = Array.isArray(item?.summary) ? item.summary.filter(Boolean).join(' ') : '';
  return truncateLiveActivityText(summary || item?.text || 'Thinking');
}

function summarizeCommandExecutionItem(item, completed) {
  const primaryAction = Array.isArray(item?.commandActions) ? item.commandActions[0] : null;
  const command = primaryAction?.command || primaryAction?.cmd || item?.command || '';
  const prefix = completed ? 'Ran' : 'Running';
  return truncateLiveActivityText(command ? `${prefix} ${command}` : prefix);
}

function commandStatusLabel(item, completed) {
  if (!completed && String(item?.status || '').toLowerCase() !== 'completed') {
    return 'Running';
  }
  return 'Success';
}

function summarizeFileChangeItem(item, completed) {
  const changes = extractFileChangePatchEntries(item);
  const primaryPath = changes[0]?.newPath || changes[0]?.oldPath || item?.path || '';
  const prefix = completed ? 'Updated' : 'Updating';
  const linesAdded = changes.reduce((sum, change) => sum + (Number(change?.linesAdded) || 0), 0);
  const linesDeleted = changes.reduce((sum, change) => sum + (Number(change?.linesDeleted) || 0), 0);
  const diffSuffix = linesAdded || linesDeleted ? ` +${linesAdded} -${linesDeleted}` : '';
  if (changes.length > 1) {
    return truncateLiveActivityText(`${completed ? 'Edited' : 'Editing'} ${changes.length} files${diffSuffix}`);
  }
  return truncateLiveActivityText(primaryPath ? `${completed ? 'Edited' : 'Editing'} ${primaryPath}${diffSuffix}` : `${prefix} files`);
}

function summarizeCommandProgress(params) {
  const command = params.command || params.title || params.label || '';
  const delta = truncateInlineOutput(params.outputDelta || params.delta || params.chunk || '');
  if (command && delta) {
    return truncateLiveActivityText(`Run ${command} - ${delta}`);
  }
  if (command) {
    return truncateLiveActivityText(`Run ${command}`);
  }
  if (delta) {
    return truncateLiveActivityText(`Command output - ${delta}`);
  }
  return '';
}

function summarizeCollabAgentToolCall(item) {
  const tool = String(item?.tool || item?.name || item?.action || '').trim();
  const receiverThreads = Array.isArray(item?.receiverThreads) ? item.receiverThreads : [];
  const agents = receiverThreads.length;
  const prompt = String(item?.prompt || '').trim();
  const primaryTarget = collabAgentThreadLabel(receiverThreads[0] || null);
  switch (tool) {
    case 'spawnAgent':
      return truncateLiveActivityText(
        agents ? `Spawned ${agents} sub-agent${agents === 1 ? '' : 's'}` : 'Spawned sub-agent'
      );
    case 'sendInput':
      if (prompt) {
        return truncateLiveActivityText(
          primaryTarget ? `Sent input to ${primaryTarget}: ${prompt}` : `Sent input to sub-agent: ${prompt}`
        );
      }
      return truncateLiveActivityText(primaryTarget ? `Sent input to ${primaryTarget}` : 'Sent input to sub-agent');
    case 'resumeAgent':
      return primaryTarget ? `Resumed ${primaryTarget}` : 'Resumed sub-agent';
    case 'closeAgent':
      return primaryTarget ? `Closed ${primaryTarget}` : 'Closed sub-agent';
    case 'wait':
      return agents ? `Waiting on ${agents} sub-agent${agents === 1 ? '' : 's'}` : 'Waiting on sub-agent';
    default:
      return truncateLiveActivityText(tool ? `Ran ${tool} on sub-agent` : 'Updated sub-agent');
  }
}

function collabAgentStatusLabel(item, completed) {
  const status = String(item?.status || '').toLowerCase();
  if (status === 'failed' || status === 'error') {
    return 'Failed';
  }
  if (status === 'cancelled' || status === 'canceled') {
    return 'Cancelled';
  }
  if (!completed && status !== 'completed') {
    return 'Running';
  }
  return 'Success';
}

function collabAgentOutput(item) {
  const lines = [];
  const sender = collabAgentThreadLabel(item?.senderThread || null);
  if (sender) {
    lines.push(`From: ${sender}`);
  }
  const receiverThreads = Array.isArray(item?.receiverThreads) ? item.receiverThreads : [];
  if (receiverThreads.length) {
    const receivers = receiverThreads.map((thread) => collabAgentThreadLabel(thread)).filter(Boolean);
    if (receivers.length) {
      lines.push(`To: ${receivers.join(', ')}`);
    }
  }
  const prompt = String(item?.prompt || '').trim();
  if (prompt) {
    lines.push('', prompt);
  }
  return lines.join('\n').trim();
}

function collabAgentThreadLabel(thread) {
  if (!thread || typeof thread !== 'object') {
    return '';
  }
  return String(thread.name || thread.title || thread.threadName || thread.id || '').trim();
}

function summarizeFileChangeProgress(params) {
  const filePath = params.path || params.filePath || params.title || '';
  const delta = truncateInlineOutput(params.outputDelta || params.delta || '');
  if (filePath && delta) {
    return truncateLiveActivityText(`Edit ${filePath} - ${delta}`);
  }
  if (filePath) {
    return truncateLiveActivityText(`Edit ${filePath}`);
  }
  if (delta) {
    return truncateLiveActivityText(`Editing files - ${delta}`);
  }
  return '';
}

function formatToolLabel(server, toolName) {
  if (server && toolName) {
    return `${server}/${toolName}`;
  }
  if (toolName) {
    return toolName;
  }
  return '';
}

function truncateInlineOutput(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function truncateActivityOutput(value) {
  const text = String(value || '');
  if (text.length <= 16000) {
    return text;
  }
  return text.slice(text.length - 16000);
}

function tailActivityOutput(value, { maxChars = 2400, maxLines = 8 } = {}) {
  const clipped = truncateActivityOutput(value).trim();
  if (!clipped) {
    return '';
  }

  const tail = clipped.length > maxChars ? clipped.slice(clipped.length - maxChars) : clipped;
  const lines = tail.split('\n');
  if (lines.length <= maxLines) {
    return tail;
  }
  return ['...', ...lines.slice(-maxLines)].join('\n');
}

function statusLabelForActivity(entry) {
  if (entry?.live) {
    return 'Running';
  }
  return 'Success';
}

function commandFromActivityText(text) {
  return String(text || '').replace(/^(?:Running|Ran|Run)\s+/i, '').trim();
}

function truncateLiveActivityText(value) {
  const normalized = String(value || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= 140) {
    return normalized;
  }
  return `${normalized.slice(0, 137)}...`;
}

async function apiGet(path) {
  const response = await fetch(`${state.controlUrl}${path}`, {
    headers: authHeaders(),
  });
  return parseJsonResponse(response, { path });
}

async function apiPost(path, body, options = {}) {
  const response = await fetch(`${state.controlUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(options.allowAnonymous ? {} : authHeaders()),
    },
    body: JSON.stringify(body),
  });
  return parseJsonResponse(response, { path });
}

function authHeaders() {
  return state.mobileToken ? { Authorization: `Bearer ${state.mobileToken}` } : {};
}

async function parseJsonResponse(response, context = {}) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(errorMessageForCode(payload.error, response, context));
    error.code = payload.error || '';
    error.status = response.status;
    error.path = context.path || '';
    setStatusStrip(error.message, error.code === 'device_offline' ? 'warn' : 'error');
    throw error;
  }
  return payload;
}

function errorMessageForCode(errorCode, response, context = {}) {
  switch (errorCode) {
    case 'device_offline':
      return 'desktop agent is offline';
    case 'request_timeout':
      return 'desktop request timed out';
    case 'remote_session_not_found':
      return 'remote session expired; reconnect the desktop';
    case 'not_found':
      if (String(context.path || '').includes('/api/mobile/sessions/')) {
        return 'remote session expired; reconnecting';
      }
      return 'not found';
    default:
      return typeof errorCode === 'string' && errorCode
        ? errorCode
        : `${response.status} ${response.statusText}`;
  }
}

function getSelectedDevice() {
  return state.devices.find((device) => device.deviceId === state.selectedDeviceId) || null;
}

function ensureToken() {
  if (!state.mobileToken) {
    throw new Error('create or restore an identity first');
  }
}

function ensureSession() {
  ensureToken();
  if (!state.remoteSessionId) {
    throw new Error('connect a device first');
  }
}

function resetSessionState() {
  clearSelectedThreadPolling();
  closeEventStream();
  clearTranscriptHydrationTimer();
  if (state.scheduledRenderFrame) {
    window.cancelAnimationFrame(state.scheduledRenderFrame);
  }
  state.threadOptionsOpen = false;
  state.threadActionsOpen = false;
  state.threadDiffPanelOpen = false;
  state.threadDiffPanelScope = 'thread';
  state.threadDiffPanelTurnId = '';
  state.threadDiffPanelItemId = '';
  state.gitModalOpen = false;
  state.gitModalMode = '';
  state.gitModalBusy = false;
  state.gitModalError = '';
  state.gitBranchQuery = '';
  state.gitWorktreeQuery = '';
  state.gitCommitMessage = '';
  state.gitCommitNextStep = 'commit';
  state.gitHandoffMode = 'new';
  state.gitHandoffBranchName = '';
  state.gitHandoffExistingBranch = '';
  state.gitHandoffTargetPath = '';
  state.remoteSessionId = '';
  state.selectedThreadId = '';
  state.selectedThread = null;
  state.selectedThreadCanonical = null;
  state.selectedProjectPath = '';
  state.availableModels = [];
  state.allThreads = [];
  state.archivedThreads = [];
  state.visibleThreads = [];
  state.selectedThreadLiveOverlay = createSelectedThreadLiveOverlay();
  state.transcript = [];
  state.transcriptAutoStick = true;
  state.forceTranscriptScroll = false;
  state.transcriptScrollMode = 'follow-bottom';
  state.transcriptScrollAnchor = null;
  state.threadStatus = 'not loaded';
  state.threadLoadingId = '';
  state.threadLoadSequence = 0;
  state.transcriptHydrating = false;
  state.transcriptHydrationToken = 0;
  state.transcriptPendingHydration = null;
  state.selectedThreadHistoryMode = 'empty';
  state.selectedThreadHistoryLoading = false;
  state.selectedThreadHistoryWarmCooldownById = {};
  state.selectedThreadPreviewSignature = '';
  state.selectedThreadFullRefreshAt = 0;
  state.assistantText = '';
  state.pendingAssistantId = null;
  state.activeTurnId = '';
  state.selectedThreadPollInFlight = false;
  state.selectedThreadRefreshDeferred = false;
  state.threadPreviewPrefetchToken += 1;
  state.scheduledRenderFrame = 0;
  state.scheduledRenderDirty = null;
  state.lastEventReceivedAt = 0;
  state.selectedThreadLastSignalAt = 0;
  state.selectedThreadStreamDisconnectedAt = 0;
  state.lastTranscriptUserScrollAt = 0;
  state.transcriptEntryHeights.clear();
  state.transcriptAverageEntryHeight = transcriptEstimatedEntryHeight;
  state.pendingResponses.clear();
  state.completedResponses.clear();
  state.pendingRemoteRequestsByThread.clear();
  state.optimisticRunningThreadIds.clear();
  state.threadActionBusy = false;
  state.userInputDraftsByRequestId = {};
  state.elicitationDraftsByRequestId = {};
  state.composerAttachments = [];
  state.gitContextByCwd = {};
  state.gitContextLoadingByCwd = {};
  state.gitDiffByCwd = {};
  state.gitDiffLoadingByCwd = {};
  state.silentRequestIds.clear();
  state.threadCache.clear();
  state.threadCacheModes.clear();
  clearRenderedTranscriptState();
  clearRenderedThreadRows();
  state.sortedVisibleThreadsCache = [];
  state.threadGroupsCache = [];
  clearLruCache(state.markdownCache);
  clearLruCache(state.inlineMarkdownCache);
  clearLruCache(state.assistantMetaSummaryCache);
  clearLruCache(state.threadRelativeTimeCache);
  resetPerfMetrics();
}

function clearStoredIdentity() {
  state.mobileToken = '';
  state.currentUser = null;
  state.currentClient = null;
  state.devices = [];
  state.activeSessions = [];
  state.selectedDeviceId = '';
  persistState();
}

function isInvalidMobileTokenError(error) {
  const code = String(error?.code || '').toLowerCase();
  const status = Number(error?.status || 0);
  const message = String(error?.message || '').toLowerCase();
  return (
    code === 'invalid_mobile_token' ||
    (status === 401 &&
      (message.includes('invalid_mobile_token') ||
        message.includes('create or restore an identity first')))
  );
}

function isRemoteSessionExpiredError(error) {
  const code = String(error?.code || '').toLowerCase();
  const path = String(error?.path || '');
  const message = String(error?.message || '').toLowerCase();
  return (
    code === 'remote_session_not_found' ||
    (code === 'not_found' && path.includes('/api/mobile/sessions/')) ||
    message.includes('remote session expired')
  );
}

async function recoverRemoteSession({
  reason = 'remote session expired',
  threadId = state.selectedThreadId,
  replaceExistingSessionId = '',
} = {}) {
  if (previewMode) {
    return false;
  }
  if (!state.mobileToken || !state.selectedDeviceId) {
    throw new Error('cannot recover session without a paired desktop');
  }
  if (state.sessionRecoveryPromise) {
    return state.sessionRecoveryPromise;
  }

  const resumeThreadId = threadId || state.selectedThreadId;
  const resumeProjectPath = state.selectedProjectPath;

  state.sessionRecoveryPromise = (async () => {
    appendLog(`${reason}; reopening remote session`);
    resetSessionState();
    render();

    await refreshDevices();
    const selectedDevice = getSelectedDevice();
    if (!selectedDevice) {
      throw new Error('selected desktop is no longer paired');
    }
    if (!selectedDevice.online) {
      throw new Error('desktop agent is offline');
    }

    const payload = await apiPost('/api/mobile/sessions', {
      deviceId: state.selectedDeviceId,
    });
    state.remoteSessionId = payload.session?.remoteSessionId || '';
    rememberRemoteSession(payload.session);
    if (!state.remoteSessionId) {
      throw new Error('reopen session did not return a remote session id');
    }

    if (
      replaceExistingSessionId &&
      replaceExistingSessionId !== state.remoteSessionId
    ) {
      try {
        await disconnectRemoteSessionById(replaceExistingSessionId, {
          silent: true,
          expectedMissing: true,
        });
      } catch (error) {
        appendLog(`previous session cleanup skipped: ${error.message}`);
      }
    }

    openEventStream();
    appendLog(`reopened remote session ${state.remoteSessionId}`);
    await loadThreads({ resumeSelection: false, autoLoadSelected: false });

    if (!state.selectedProjectPath && resumeProjectPath) {
      state.selectedProjectPath = resumeProjectPath;
    }

    if (resumeThreadId && state.allThreads.some((thread) => thread.id === resumeThreadId)) {
      await loadThread(resumeThreadId);
    } else {
      render();
    }

    return true;
  })().finally(() => {
    state.sessionRecoveryPromise = null;
    render();
  });

  return state.sessionRecoveryPromise;
}

async function postToCurrentRemoteSession(pathSuffix, body, options = {}) {
  const { recoveryReason = 'remote session expired', threadId = state.selectedThreadId } = options;
  try {
    return await apiPost(`/api/mobile/sessions/${state.remoteSessionId}${pathSuffix}`, body);
  } catch (error) {
    if (!isRemoteSessionExpiredError(error)) {
      throw error;
    }
    await recoverRemoteSession({ reason: recoveryReason, threadId });
    return apiPost(`/api/mobile/sessions/${state.remoteSessionId}${pathSuffix}`, body);
  }
}

function buildTranscript(thread, { startTurnIndex = 0 } = {}) {
  const transcript = [];
  const turns = Array.isArray(thread?.turns) ? thread.turns.slice(startTurnIndex) : [];
  for (const turn of turns) {
    const assistantMessages = [];
    const assistantActivities = [];
    let assistantPlan = null;
    const turnDurationLabel = durationLabelForTurn(turn);

    for (const item of turn.items || []) {
      if (item.type === 'userMessage') {
        const userText = extractUserText(item);
        const userAttachments = extractUserAttachments(item);
        if (!userText && !userAttachments.length) {
          continue;
        }
        transcript.push({
          id: item.id,
          role: 'user',
          label: 'You',
          text: userText,
          attachments: userAttachments,
          turnId: turn.id || '',
          completedAt: Number(turn.completedAt) || Number(turn.startedAt) || 0,
        });
      } else if (item.type === 'agentMessage') {
        assistantMessages.push({
          id: item.id,
          text: item.text || '',
          turnId: turn.id || '',
          durationLabel: turnDurationLabel,
          completedAt: Number(turn.completedAt) || Number(turn.startedAt) || 0,
        });
      } else if (item.type === 'webSearch') {
        assistantActivities.push({
          text: `Web search: ${item.query || 'unknown query'}`,
          semantic: 'search',
        });
      } else if (isPlanLikeItem(item)) {
        assistantPlan = normalizePlanItem(item);
      } else if (item?.type) {
        assistantActivities.push(formatUnknownTurnItem(item, turn));
      }
    }

    if (assistantMessages.length) {
      const mainIndex = pickPrimaryAssistantMessageIndex(assistantMessages);
      const main = assistantMessages[mainIndex];
      const extraActivities = assistantMessages
        .filter((_, index) => index !== mainIndex)
        .map((entry) => {
          const text = String(entry.text || '').trim();
          const semantic = classifyActivityLine(text);
          if (!text || !shouldCollapseAssistantMessageToActivity(text, semantic)) {
            return null;
          }
          return {
            text,
            semantic,
          };
        })
        .filter(Boolean);

      transcript.push({
        id: main.id,
        role: 'assistant',
        label: 'Codex',
        text: main.text || '',
        turnId: main.turnId || turn.id || '',
        activities: [...extraActivities, ...assistantActivities],
        plan: assistantPlan,
        durationLabel: main.durationLabel || turnDurationLabel,
        completedAt: main.completedAt || Number(turn.completedAt) || Number(turn.startedAt) || 0,
      });
    } else if (assistantActivities.length || assistantPlan?.items?.length) {
      transcript.push({
        id: `assistant-activity-${turn.id || transcript.length}`,
        role: 'assistant',
        label: 'Codex',
        text: '',
        turnId: turn.id || '',
        activities: assistantActivities,
        plan: assistantPlan,
        durationLabel: turnDurationLabel,
        completedAt: Number(turn.completedAt) || Number(turn.startedAt) || 0,
      });
    }
  }
  return pruneTranscriptPlanPanels(coalesceAssistantActivityTranscript(transcript));
}

function durationLabelForTurn(turn) {
  if (!turn) {
    return '';
  }
  if (turn.durationLabel) {
    return String(turn.durationLabel);
  }
  const durationMs = Number(turn.durationMs);
  if (Number.isFinite(durationMs) && durationMs > 0) {
    return formatDuration(durationMs);
  }
  return '';
}

function coalesceAssistantActivityTranscript(transcript) {
  const merged = [];
  let lastAssistantTarget = null;

  for (const item of transcript) {
    if (item.role === 'user' || item.role === 'system') {
      merged.push(item);
      lastAssistantTarget = null;
      continue;
    }

    if (item.role !== 'assistant') {
      merged.push(item);
      continue;
    }

    const hasBody = Boolean(item.text && !shouldRenderInlineActivity(item));
    if (hasBody) {
      if (!Array.isArray(item.activities)) {
        item.activities = [];
      }
      merged.push(item);
      lastAssistantTarget = item;
      continue;
    }

    if (lastAssistantTarget && lastAssistantTarget.turnId && item.turnId && lastAssistantTarget.turnId === item.turnId) {
      mergeAssistantMeta(lastAssistantTarget, item);
      continue;
    }

    if (!Array.isArray(item.activities)) {
      item.activities = [];
    }
    merged.push(item);
    lastAssistantTarget = item;
  }

  return merged;
}

function mergeAssistantMeta(target, source) {
  if (!target || !source) {
    return;
  }

  if (!Array.isArray(target.activities)) {
    target.activities = [];
  }
  if (Array.isArray(source.activities) && source.activities.length) {
    target.activities = mergeAssistantActivityCollections(target.activities, source.activities);
  }

  if (source.activity && source.text) {
    target.activities.push({
      id: source.id,
      text: source.text,
      semantic: source.activityClass || classifyActivityLine(source.text),
      live: Boolean(source.pending),
    });
  }

  if (source.plan?.items?.length) {
    target.plan = mergePlanState(target.plan, source.plan);
  }

  if (source.planExplanation) {
    target.planExplanation = source.planExplanation;
  }

  if (source.planImplementationText) {
    target.planImplementationText = source.planImplementationText;
  }

  if (source.planImplementationCompleted) {
    target.planImplementationCompleted = true;
  }

  if (source.thinking) {
    target.thinking = true;
  }

  if (source.pending) {
    target.pending = true;
  }

  if (!target.durationLabel && source.durationLabel) {
    target.durationLabel = source.durationLabel;
  }
  pruneAssistantPlanState(target);
}

function assistantActivityIdentity(entry) {
  if (entry?.id) {
    return `id:${entry.id}`;
  }
  return [
    entry?.kind || '',
    entry?.semantic || '',
    entry?.text || '',
    entry?.command || '',
    entry?.path || '',
  ].join('::');
}

function mergeAssistantActivityCollections(targetActivities, sourceActivities) {
  const merged = Array.isArray(targetActivities) ? targetActivities.map((entry) => ({ ...entry })) : [];
  const indexById = new Map(merged.map((entry, index) => [assistantActivityIdentity(entry), index]));
  for (const nextEntry of Array.isArray(sourceActivities) ? sourceActivities : []) {
    const identity = assistantActivityIdentity(nextEntry);
    const existingIndex = indexById.get(identity);
    if (existingIndex == null) {
      indexById.set(identity, merged.length);
      merged.push({ ...nextEntry });
      continue;
    }
    const previous = merged[existingIndex];
    merged[existingIndex] = {
      ...previous,
      ...nextEntry,
      live: Boolean(previous?.live || nextEntry?.live),
      output:
        String(nextEntry?.output || '').length >= String(previous?.output || '').length
          ? nextEntry.output || ''
          : previous.output || '',
      linesAdded: Number(nextEntry?.linesAdded) || Number(previous?.linesAdded) || 0,
      linesDeleted: Number(nextEntry?.linesDeleted) || Number(previous?.linesDeleted) || 0,
    };
  }
  return merged;
}

function pickPrimaryAssistantMessageIndex(messages) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const text = String(messages[index]?.text || '').trim();
    if (text) {
      return index;
    }
  }
  return messages.length - 1;
}

function shouldCollapseAssistantMessageToActivity(text, semantic = classifyActivityLine(text)) {
  const value = String(text || '').trim();
  if (!value) {
    return false;
  }
  if (semantic !== 'generic') {
    return true;
  }
  if (/^(explored|searched|read|opened|edited|updated|created|running|ran|checking)\b/i.test(value)) {
    return true;
  }
  if (/^(worked for|thinking|exploring|using tool)\b/i.test(value)) {
    return true;
  }
  if (isLikelyProgressNarrationText(value)) {
    return true;
  }
  return false;
}

function formatUnknownTurnItem(item, turn = null) {
  const type = item?.type || 'activity';
  const live = isStructuredItemLive(item);
  if (isPlanLikeItem(item)) {
    return {
      text: '',
      semantic: 'plan',
      plan: normalizePlanItem(item),
    };
  }
  if (type === 'contextCompaction') {
    return {
      text: 'Compacted previous context',
      semantic: 'compact',
      live,
    };
  }
  if (type === 'reasoning') {
    return {
      text: summarizeReasoningItem(item),
      semantic: 'thinking',
      live,
    };
  }
  if (type === 'commandExecution') {
    return {
      text: summarizeCommandExecutionItem(item, !live) || 'Run command',
      semantic: 'run',
      live,
      kind: 'command',
      command:
        (Array.isArray(item.commandActions) ? item.commandActions[0]?.command || item.commandActions[0]?.cmd : '') ||
        item.command ||
        '',
      output: item.rawOutput || item.output || '',
      statusLabel: commandStatusLabel(item, !live),
    };
  }
  if (type === 'fileChange') {
    const changes = extractFileChangePatchEntries(item);
    return {
      text: summarizeFileChangeItem(item, !live) || 'Edit files',
      semantic: 'edit',
      live,
      kind: 'edit',
      itemId: item.id || '',
      turnId: turn?.id || '',
      path: item.path || changes[0]?.newPath || changes[0]?.oldPath || '',
      linesAdded: changes.reduce((sum, change) => sum + (Number(change?.linesAdded) || 0), 0),
      linesDeleted: changes.reduce((sum, change) => sum + (Number(change?.linesDeleted) || 0), 0),
      patches: changes,
      patchText: String(item.patchText || ''),
    };
  }
  if (type === 'mcpToolCall') {
    const label = formatToolLabel(item.server, item.tool || item.toolName) || item.tool || item.toolName || 'tool';
    return {
      text: item.title || (live ? `Using ${label}` : `Used ${label}`),
      semantic: 'tool',
      live,
    };
  }
  if (type === 'collabAgentToolCall') {
    return {
      text: summarizeCollabAgentToolCall(item),
      semantic: 'tool',
      live,
      kind: 'collab',
      statusLabel: collabAgentStatusLabel(item, !live),
      output: collabAgentOutput(item),
    };
  }
  if (type === 'planImplementation') {
    return {
      text: item.isCompleted ? 'Plan implementation completed' : 'Plan implementation',
      semantic: 'thinking',
      live,
    };
  }
  if (type === 'toolCall' && item?.title) {
    return {
      text: item.title,
      semantic: 'tool',
      live,
    };
  }
  if (item?.title) {
    return {
      text: String(item.title),
      semantic: classifyActivityLine(item.title),
      live,
    };
  }
  if (item?.text) {
    return {
      text: String(item.text),
      semantic: classifyActivityLine(item.text),
      live,
    };
  }
  return {
    text: type,
    semantic: classifyActivityLine(type),
    live,
  };
}

function isStructuredItemLive(item) {
  if (!item) {
    return false;
  }
  if (typeof item.live === 'boolean') {
    return item.live;
  }
  const status = typeof item.status === 'string' ? item.status : item.status?.type;
  return ['active', 'running', 'pending', 'in_progress', 'streaming'].includes(String(status || '').toLowerCase());
}

function extractUserText(item) {
  const text = (item.content || [])
    .filter((entry) => entry.type === 'text')
    .map((entry) => entry.text)
    .join('\n')
    .trim();
  return stripHiddenPromptScaffold(text);
}

function extractUserAttachments(item) {
  const attachments = [];
  for (const entry of item.content || []) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    if (entry.type === 'image' && entry.url) {
      const remembered = getRememberedAttachmentMetadata('image', entry.url);
      attachments.push({
        id: `${item.id || 'user'}-image-${attachments.length}`,
        kind: 'image',
        name: remembered?.name || defaultAttachmentName('image'),
        previewUrl: String(entry.url),
        type: remembered?.type || guessMimeTypeFromDataUrl(entry.url),
        size: remembered?.size || 0,
      });
      continue;
    }
    if (entry.type === 'localImage' && entry.path) {
      const remembered = getRememberedAttachmentMetadata('localImage', entry.path);
      attachments.push({
        id: `${item.id || 'user'}-image-${attachments.length}`,
        kind: 'image',
        name: remembered?.name || basenamePath(entry.path) || defaultAttachmentName('image'),
        note: normalizePathValue(entry.path),
        type: remembered?.type || '',
        size: remembered?.size || 0,
      });
    }
  }
  return attachments;
}

function guessMimeTypeFromDataUrl(value) {
  const match = String(value || '').match(/^data:([^;,]+)[;,]/i);
  return match?.[1] || '';
}

function renderTranscriptAttachments(item) {
  const attachments = Array.isArray(item?.attachments) ? item.attachments.filter(Boolean) : [];
  if (!attachments.length) {
    return null;
  }

  const shell = document.createElement('div');
  shell.className = 'transcript-attachments';
  for (const attachment of attachments) {
    const card = document.createElement('div');
    card.className = `transcript-attachment-card${attachment.kind === 'image' ? ' image' : ''}`;

    if (attachment.kind === 'image' && attachment.previewUrl) {
      const image = document.createElement('img');
      image.className = 'transcript-attachment-image';
      image.src = attachment.previewUrl;
      image.alt = attachment.name || 'Image attachment';
      image.loading = 'lazy';
      card.appendChild(image);
    }

    const title = document.createElement('div');
    title.className = 'transcript-attachment-title';
    title.textContent = getAttachmentDisplayName(attachment, 34);
    title.title = attachment.name || getAttachmentDisplayName(attachment, 34);
    card.appendChild(title);

    const metaText = buildAttachmentMetaLabel(attachment) || attachment.note || attachment.type || '';
    if (metaText) {
      const meta = document.createElement('div');
      meta.className = 'transcript-attachment-meta';
      meta.textContent = metaText;
      card.appendChild(meta);
    }

    shell.appendChild(card);
  }

  return shell;
}

function stripHiddenPromptScaffold(value) {
  const text = String(value || '').trim();
  if (!text) {
    return '';
  }

  const normalized = text.replace(/\r\n/g, '\n');
  const hasAgentsHeader =
    normalized.startsWith('AGENTS.md instructions for ') ||
    normalized.startsWith('# AGENTS.md instructions for ');
  const hasInstructionEnvelope =
    normalized.includes('<INSTRUCTIONS>') && normalized.includes('<environment_context>');

  if (!hasAgentsHeader && !hasInstructionEnvelope) {
    return text;
  }

  const environmentEndMarkers = ['</environment_context>', '</environment_context'];
  for (const marker of environmentEndMarkers) {
    const markerIndex = normalized.indexOf(marker);
    if (markerIndex < 0) {
      continue;
    }
    const remainder = normalized.slice(markerIndex + marker.length).trim();
    return remainder;
  }

  if (hasAgentsHeader && hasInstructionEnvelope) {
    return '';
  }

  return text;
}

const hiddenCodexDirectiveSummaries = {
  'git-stage': (attrs) => ({
    text: attrs.cwd ? `Staged changes in ${basenamePath(attrs.cwd)}` : 'Staged changes',
    semantic: 'edit',
  }),
  'git-commit': () => ({
    text: 'Created commit',
    semantic: 'edit',
  }),
  'git-create-branch': (attrs) => ({
    text: attrs.branch ? `Switched to branch ${attrs.branch}` : 'Created branch',
    semantic: 'tool',
  }),
  'git-push': (attrs) => ({
    text: attrs.branch ? `Pushed branch ${attrs.branch}` : 'Pushed branch',
    semantic: 'tool',
  }),
};

function parseCodexDirectiveAttributes(source) {
  const attrs = {};
  const pattern = /([a-zA-Z_][a-zA-Z0-9_-]*)=(\"([^\"]*)\"|([^\s}]+))/g;
  for (const match of source.matchAll(pattern)) {
    attrs[match[1]] = match[3] ?? match[4] ?? '';
  }
  return attrs;
}

function summarizeHiddenCodexDirective(line) {
  const match = String(line || '').trim().match(/^::([a-z0-9-]+)\{(.*)\}$/i);
  if (!match) {
    return null;
  }
  const [, directiveName, rawAttrs] = match;
  const summary = hiddenCodexDirectiveSummaries[directiveName];
  if (!summary) {
    return { hidden: true, activity: null };
  }
  return {
    hidden: true,
    activity: summary(parseCodexDirectiveAttributes(rawAttrs)),
  };
}

function splitAssistantDisplayText(text) {
  const normalized = String(text || '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) {
    return { text: '', activities: [] };
  }

  const visibleLines = [];
  const activities = [];
  let inFence = false;
  for (const line of normalized.split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      visibleLines.push(line);
      continue;
    }
    if (!inFence) {
      const directive = summarizeHiddenCodexDirective(line);
      if (directive?.hidden) {
        if (directive.activity?.text) {
          activities.push(directive.activity);
        }
        continue;
      }
    }
    visibleLines.push(line);
  }

  return {
    text: visibleLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    activities,
  };
}

function findLatestAssistantText(transcript) {
  const assistantItems = transcript
    .filter((item) => item.role === 'assistant' && item.text)
    .map((item) => splitAssistantDisplayText(item.text).text)
    .filter(Boolean);
  return assistantItems.length ? assistantItems[assistantItems.length - 1] : '';
}

function buildThreadGroups(threads) {
  const groups = new Map();

  for (const thread of threads) {
    const path = thread.cwd || 'unknown workspace';
    const key = projectIdentityKey(path);
    const sortValue = resolveThreadSortValue(thread);
    const existing = groups.get(key) || {
      key,
      title: basenamePath(path),
      path,
      paths: new Set(),
      hasPinned: false,
      latestPinnedAt: 0,
      latestUpdatedAt: 0,
      threads: [],
    };
    existing.paths.add(path);
    existing.threads.push(thread);
    if (isPinnedThread(thread)) {
      existing.hasPinned = true;
      existing.latestPinnedAt = Math.max(existing.latestPinnedAt, sortValue);
    }
    existing.latestUpdatedAt = Math.max(existing.latestUpdatedAt, sortValue);
    existing.path = pickProjectDisplayPath(Array.from(existing.paths));
    groups.set(key, existing);
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      paths: Array.from(group.paths).sort(),
      threads: sortThreads(group.threads),
    }))
    .sort(
      (a, b) =>
        Number(b.hasPinned) - Number(a.hasPinned) ||
        b.latestPinnedAt - a.latestPinnedAt ||
        b.latestUpdatedAt - a.latestUpdatedAt
    );
}

function resolveActiveProjectPath() {
  return state.selectedThread?.cwd || state.selectedProjectPath || '';
}

function isProjectCollapsed(projectKey, threads) {
  if (Object.prototype.hasOwnProperty.call(state.projectCollapsedByKey, projectKey)) {
    return Boolean(state.projectCollapsedByKey[projectKey]);
  }
  return false;
}

function projectIdentityKey(value) {
  if (!value) {
    return 'workspace';
  }
  return basenamePath(value).toLowerCase();
}

function pickProjectDisplayPath(paths) {
  return paths
    .slice()
    .sort((left, right) => scoreProjectPath(left) - scoreProjectPath(right) || left.length - right.length)[0];
}

function scoreProjectPath(value) {
  if (!value) {
    return Number.MAX_SAFE_INTEGER;
  }
  let score = value.length;
  if (value.includes('/.codex/worktrees/')) {
    score += 10_000;
  }
  if (value.includes('/tmp/')) {
    score += 5_000;
  }
  return score;
}

function isWorktreePath(value) {
  return String(value || '').includes('/.codex/worktrees/');
}

function formatRelativeTime(value) {
  if (!value) {
    return 'now';
  }

  const cacheKey = `relative:${value}:${Math.floor(Date.now() / 30000)}`;
  const cached = readLruCache(state.threadRelativeTimeCache, cacheKey);
  if (typeof cached === 'string') {
    return cached;
  }

  const unixMs = Number(value) * 1000;
  if (!Number.isFinite(unixMs)) {
    return writeLruCache(state.threadRelativeTimeCache, cacheKey, String(value));
  }

  const diff = Math.max(0, Date.now() - unixMs);
  let label = 'now';
  if (diff < 60_000) {
    label = 'now';
  } else if (diff < 3_600_000) {
    label = `${Math.round(diff / 60_000)}m`;
  } else if (diff < 86_400_000) {
    label = `${Math.round(diff / 3_600_000)}h`;
  } else if (diff < 604_800_000) {
    label = `${Math.round(diff / 86_400_000)}d`;
  } else {
    label = new Date(unixMs).toLocaleDateString();
  }
  return writeLruCache(state.threadRelativeTimeCache, cacheKey, label);
}

function basenamePath(value) {
  if (!value) {
    return 'workspace';
  }
  const trimmed = String(value).replace(/\/+$/, '');
  const parts = trimmed.split('/');
  return parts[parts.length - 1] || trimmed;
}

function appendLog(message) {
  const stamp = new Date().toISOString();
  const line = typeof message === 'string' ? message : JSON.stringify(message);
  const next = `[${stamp}] ${line}`;
  state.logLines.unshift(next);
  if (state.logLines.length > maxEventLogLines) {
    state.logLines.length = maxEventLogLines;
  }
  if (els['event-log']) {
    els['event-log'].textContent = state.logLines.join('\n');
  }
  if (els['connection-diagnostic-summary']) {
    renderConnectionDiagnostics();
  }
  maybeSurfaceStatusFromLog(line);
}

function setStatusStrip(message, tone = 'error') {
  const nextMessage = String(message || '').trim();
  if (!nextMessage) {
    clearStatusStrip();
    return;
  }
  state.statusStripMessage = nextMessage;
  state.statusStripTone = tone === 'warn' || tone === 'info' ? tone : 'error';
  syncStatusStripDom();
  render(toolbarComposerRenderDirtyFlags, 'status-strip-set');
}

function clearStatusStrip() {
  if (!state.statusStripMessage) {
    return;
  }
  state.statusStripMessage = '';
  state.statusStripTone = 'error';
  syncStatusStripDom();
  render(toolbarComposerRenderDirtyFlags, 'status-strip-clear');
}

function renderStatusStrip() {
  syncStatusStripDom();
}

function syncStatusStripDom() {
  const container = els['status-strip'];
  const message = els['status-strip-message'];
  if (!container || !message) {
    return;
  }
  const hasMessage = Boolean(state.statusStripMessage);
  container.classList.toggle('hidden', !hasMessage);
  container.dataset.tone = state.statusStripTone || 'error';
  message.textContent = hasMessage ? state.statusStripMessage : '';
}

function maybeSurfaceStatusFromLog(message) {
  const text = String(message || '').trim();
  if (!text) {
    return;
  }
  const normalized = text.replace(/^\[[^\]]+\]\s*/, '');
  const lowered = normalized.toLowerCase();
  if (
    lowered.includes('failed:') ||
    lowered.includes('timed out') ||
    lowered.includes('request_timeout') ||
    lowered.includes('desktop agent is offline') ||
    lowered.includes('remote session expired') ||
    lowered.includes('selected desktop is offline')
  ) {
    setStatusStrip(normalized, lowered.includes('offline') ? 'warn' : 'error');
  }
}

function summarizeEnvelope(envelope) {
  if (!envelope || typeof envelope !== 'object') {
    return 'event: invalid envelope';
  }

  const parts = [`event: ${envelope.type || 'unknown'}`];
  if (envelope.requestMethod) {
    parts.push(`method=${envelope.requestMethod}`);
  } else if (envelope.payload?.method) {
    parts.push(`method=${envelope.payload.method}`);
  }
  if (envelope.requestId) {
    parts.push(`request=${envelope.requestId}`);
  }
  if (envelope.remoteSessionId) {
    parts.push(`session=${envelope.remoteSessionId.slice(0, 8)}`);
  }

  const threadId =
    envelope.payload?.params?.threadId ||
    envelope.payload?.params?.thread?.id ||
    envelope.payload?.params?.conversationId ||
    envelope.payload?.result?.thread?.id;
  if (threadId) {
    parts.push(`thread=${String(threadId).slice(0, 8)}`);
  }

  const error =
    envelope.error ||
    envelope.payload?.error ||
    envelope.payload?.result?.error ||
    null;
  if (error) {
    const message =
      typeof error === 'string'
        ? error
        : error.message || error.code || JSON.stringify(error);
    parts.push(`error=${truncateLogField(message)}`);
  } else if (envelope.type === 'response') {
    parts.push(`status=${envelope.payload?.result ? 'ok' : 'done'}`);
  } else if (envelope.type === 'event' && envelope.payload?.params) {
    const detail = summarizeEnvelopeParams(envelope.payload.params);
    if (detail) {
      parts.push(detail);
    }
  }

  return parts.join(' ');
}

function summarizeEnvelopeParams(params) {
  if (typeof params.delta === 'string' && params.delta.trim()) {
    return `delta=${truncateLogField(params.delta)}`;
  }
  if (params.status?.type) {
    return `status=${params.status.type}`;
  }
  if (params.item?.type) {
    return `item=${params.item.type}`;
  }
  if (params.msg?.type) {
    return `msg=${params.msg.type}`;
  }
  if (params.toModel) {
    return `model=${params.toModel}`;
  }
  if (params.model) {
    return `model=${params.model}`;
  }
  return '';
}

function truncateLogField(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxEventLogFieldLength) {
    return text;
  }
  return `${text.slice(0, maxEventLogFieldLength - 1)}...`;
}

function applyPreviewState() {
  state.mobileToken = 'preview-mobile-token';
  state.currentUser = {
    userId: 'preview-user',
    displayName: 'Preview account',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    deviceCount: previewDevices.length,
  };
  state.currentClient = {
    clientName: state.clientName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  state.devices = previewDevices.slice();
  state.selectedDeviceId = previewDevices[0].deviceId;
  state.remoteSessionId = 'preview-session';
  state.activeSessions = [
    {
      remoteSessionId: 'preview-session',
      deviceId: previewDevices[0].deviceId,
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      pendingRequests: 0,
      isCurrentMobileClient: true,
    },
  ];
  state.allThreads = previewThreads.map((thread) => structuredClone(thread));
  state.archivedThreads = previewArchivedThreads.map((thread) => structuredClone(thread));
  state.threadSeenUpdatedAtById = {};
  state.threadUnreadById = {
    'preview-thread-4': true,
  };
  reconcileThreadTracking();
  syncVisibleThreads();

  const selected =
    state.allThreads.find((thread) => thread.id === state.selectedThreadId) ||
    state.allThreads.find((thread) => thread.id === 'preview-thread-3') ||
    state.visibleThreads[0] ||
    state.allThreads[0];

  state.selectedThreadId = selected?.id || '';
  state.selectedThread = selected || null;
  state.selectedProjectPath = selected?.cwd || '';
  syncVisibleThreads();
  state.transcriptAutoStick = true;
  state.forceTranscriptScroll = true;
  state.transcriptScrollMode = 'follow-bottom';
  state.transcriptScrollAnchor = null;
  state.transcript = selected ? buildTranscript(selected) : [];
  state.selectedThreadHistoryMode = selected ? 'full' : 'empty';
  state.selectedThreadHistoryLoading = false;
  state.threadStatus = selected?.status?.type || 'preview';
  state.assistantText = findLatestAssistantText(state.transcript);
  if (selected) {
    markThreadSeen(selected, { persist: false });
  }
}

function exposeDebugState() {
  window.__codexRemoteWebClient = {
    state,
    get perf() {
      return state.perf;
    },
    render,
    renderNow,
    applyPreviewState,
    loadThread,
    loadThreads,
    loadArchivedThreads,
    archiveThread,
    restoreArchivedThread,
    handleEnvelope,
    resetSessionState,
    getPerfSnapshot,
    resetPerfMetrics,
  };
}

function setThreadFilterMode(mode) {
  const nextMode = mode === 'all' ? 'all' : 'relevant';
  if (state.threadFilterMode === nextMode) {
    closeThreadOptionsMenu();
    return;
  }
  state.threadFilterMode = nextMode;
  syncVisibleThreads();
  persistState();
  render(threadStructureRenderDirtyFlags, 'thread-filter-mode');
  closeThreadOptionsMenu();
}

function setThreadGroupMode(mode) {
  const nextMode = mode === 'chronological' ? 'chronological' : 'project';
  if (state.threadGroupMode === nextMode) {
    closeThreadOptionsMenu();
    return;
  }
  state.threadGroupMode = nextMode;
  persistState();
  render(threadStructureRenderDirtyFlags, 'thread-group-mode');
  closeThreadOptionsMenu();
}

function setThreadSortMode(mode) {
  const nextMode = mode === 'created' ? 'created' : 'updated';
  if (state.threadSortMode === nextMode) {
    closeThreadOptionsMenu();
    return;
  }
  state.threadSortMode = nextMode;
  syncVisibleThreads();
  persistState();
  render(threadStructureRenderDirtyFlags, 'thread-sort-mode');
  closeThreadOptionsMenu();
}

function toggleThreadOptionsMenu(forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !state.threadOptionsOpen;
  if (state.threadOptionsOpen === nextOpen) {
    return;
  }
  state.threadOptionsOpen = nextOpen;
  renderThreadOptionsMenu();
}

function closeThreadOptionsMenu() {
  if (!state.threadOptionsOpen) {
    return;
  }
  state.threadOptionsOpen = false;
  renderThreadOptionsMenu();
}

function renderThreadOptionsMenu() {
  if (els['thread-options-toggle']) {
    els['thread-options-toggle'].setAttribute('aria-expanded', String(state.threadOptionsOpen));
  }
  if (els['thread-options-popover']) {
    els['thread-options-popover'].hidden = !state.threadOptionsOpen;
  }

  for (const option of els['thread-options-popover']?.querySelectorAll('.thread-options-item') || []) {
    const checked =
      (option.dataset.threadGroupMode && option.dataset.threadGroupMode === state.threadGroupMode) ||
      (option.dataset.threadSortMode && option.dataset.threadSortMode === state.threadSortMode) ||
      (option.dataset.threadFilterMode && option.dataset.threadFilterMode === state.threadFilterMode);
    option.classList.toggle('active', Boolean(checked));
    option.setAttribute('aria-checked', String(Boolean(checked)));
  }
}

function toggleThreadActionsMenu(forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !state.threadActionsOpen;
  state.threadActionsOpen = nextOpen;
  renderThreadActionsMenu();
}

function closeThreadActionsMenu() {
  if (!state.threadActionsOpen) {
    return;
  }
  state.threadActionsOpen = false;
  renderThreadActionsMenu();
}

function renderThreadActionsMenu() {
  const thread = getSelectedThreadForChangeSummary();
  const changeSummary = getThreadAggregateChangeSummary(thread);
  const hasThread = Boolean(state.remoteSessionId && state.selectedThreadId);
  const context = getSelectedGitContext();
  const hasGit = Boolean(hasThread && context && !context.error && context.repoRoot);
  const diffButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="thread-diff"]'
  );
  const branchButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="branch-switch"]'
  );
  const commitButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="commit"]'
  );
  const forkWorktreeButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="fork-worktree"]'
  );
  const forkLocalButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="fork-local"]'
  );
  const handoffButton = els['thread-actions-popover']?.querySelector(
    '[data-thread-action="handoff"]'
  );

  if (els['thread-actions-toggle']) {
    els['thread-actions-toggle'].setAttribute('aria-expanded', String(state.threadActionsOpen));
  }
  if (els['thread-actions-popover']) {
    els['thread-actions-popover'].hidden = !state.threadActionsOpen;
  }
  if (els['thread-action-pin-button']) {
    const pinned = isPinnedThread(state.selectedThreadId);
    els['thread-action-pin-button'].disabled = !state.selectedThreadId;
    els['thread-action-pin-button'].setAttribute('aria-checked', String(pinned));
    els['thread-action-pin-button'].classList.toggle('active', pinned);
  }
  if (els['thread-action-pin-label']) {
    els['thread-action-pin-label'].textContent = isPinnedThread(state.selectedThreadId) ? 'Unpin thread' : 'Pin thread';
  }
  if (branchButton) {
    branchButton.disabled = !hasGit;
  }
  if (commitButton) {
    commitButton.disabled = !hasGit;
  }
  if (forkWorktreeButton) {
    forkWorktreeButton.disabled = !hasGit;
  }
  if (forkLocalButton) {
    forkLocalButton.disabled = !hasGit;
  }
  if (handoffButton) {
    handoffButton.disabled = !hasGit;
  }
  if (els['thread-action-diff-label']) {
    els['thread-action-diff-label'].textContent = 'Diff';
  }
  if (diffButton) {
    diffButton.disabled = !thread?.id || !changeSummary;
    diffButton.classList.toggle('has-stats', Boolean(changeSummary));
  }
  if (els['thread-action-diff-stats']) {
    if (changeSummary) {
      els['thread-action-diff-stats'].innerHTML = `
        <span class="thread-change-added">+${formatDiffCount(changeSummary.linesAdded)}</span>
        <span class="thread-change-deleted">-${formatDiffCount(changeSummary.linesDeleted)}</span>
      `;
      els['thread-action-diff-stats'].classList.remove('hidden');
    } else {
      els['thread-action-diff-stats'].textContent = '';
      els['thread-action-diff-stats'].classList.add('hidden');
    }
  }
}

function getCurrentWorktreeRecord(context) {
  if (!context?.worktrees?.length) {
    return null;
  }
  return context.worktrees.find((entry) => entry.isCurrent) || context.worktrees[0] || null;
}

function formatGitStatusLabel(context) {
  const status = context?.status || null;
  if (!status || status.clean || !status.totalCount) {
    return 'Clean';
  }
  const parts = [];
  if (status.stagedCount) {
    parts.push(`${status.stagedCount} staged`);
  }
  if (status.unstagedCount) {
    parts.push(`${status.unstagedCount} modified`);
  }
  if (status.untrackedCount) {
    parts.push(`${status.untrackedCount} untracked`);
  }
  return parts.join(' · ') || `${status.totalCount} changes`;
}

function renderToolbarGitState() {
  const hasThread = Boolean(state.remoteSessionId && state.selectedThreadId);
  const context = getSelectedGitContext();
  const currentWorktree = getCurrentWorktreeRecord(context);
  const hasGit = Boolean(hasThread && context && !context.error && context.repoRoot);
  const branchLabel = hasGit ? context.currentBranch || 'Detached HEAD' : 'Branch';
  const worktreeLabel = hasGit
    ? currentWorktree?.isMain
      ? 'Local checkout'
      : currentWorktree?.label || 'Worktree'
    : 'Worktree';
  const commitCount = Number(context?.status?.totalCount || 0);

  if (els['toolbar-branch-button']) {
    els['toolbar-branch-button'].classList.toggle('hidden', !hasThread);
    els['toolbar-branch-button'].disabled = !hasGit;
    els['toolbar-branch-button'].innerHTML = `
      <span class="ui-icon-shell">${renderUiIcon('branch')}</span>
      <span>${escapeHtml(branchLabel)}</span>
    `;
    els['toolbar-branch-button'].title = hasGit ? `Switch branch from ${branchLabel}` : 'Git branch is unavailable for this thread';
  }

  if (els['toolbar-worktree-button']) {
    els['toolbar-worktree-button'].classList.toggle('hidden', !hasThread);
    els['toolbar-worktree-button'].disabled = !hasGit;
    els['toolbar-worktree-button'].innerHTML = `
      <span class="ui-icon-shell">${renderUiIcon('worktree')}</span>
      <span>${escapeHtml(worktreeLabel)}</span>
    `;
    els['toolbar-worktree-button'].title = hasGit ? `View worktrees for ${context.repoRoot}` : 'Git worktrees are unavailable for this thread';
  }

  if (els['toolbar-commit-button']) {
    els['toolbar-commit-button'].classList.toggle('hidden', !hasThread);
    els['toolbar-commit-button'].disabled = !hasGit;
    els['toolbar-commit-button'].innerHTML = `
      <span class="ui-icon-shell">${renderUiIcon('commit')}</span>
      <span>${escapeHtml(commitCount ? `Commit ${commitCount}` : 'Commit')}</span>
    `;
    els['toolbar-commit-button'].title = hasGit ? formatGitStatusLabel(context) : 'Commit is unavailable for this thread';
  }

  if (els['thread-actions-toggle']) {
    els['thread-actions-toggle'].classList.toggle('hidden', !hasThread);
    els['thread-actions-toggle'].disabled = !hasThread;
  }

  if (els['mobile-branch-button']) {
    els['mobile-branch-button'].disabled = !hasGit;
  }
  if (els['mobile-fork-worktree-button']) {
    els['mobile-fork-worktree-button'].disabled = !hasGit;
  }
  if (els['mobile-handoff-button']) {
    els['mobile-handoff-button'].disabled = !hasGit;
  }
  if (els['mobile-commit-button']) {
    els['mobile-commit-button'].disabled = !hasGit;
  }
}

function closeGitModal() {
  if (!state.gitModalOpen) {
    return;
  }
  state.gitModalOpen = false;
  state.gitModalMode = '';
  state.gitModalBusy = false;
  state.gitModalError = '';
  state.gitBranchQuery = '';
  state.gitWorktreeQuery = '';
  renderGitModal();
}

async function openGitModal(mode) {
  if (!state.selectedThreadId) {
    throw new Error('select a thread first');
  }
  state.gitModalMode = String(mode || 'switch');
  state.gitModalOpen = true;
  state.gitModalBusy = false;
  state.gitModalError = '';
  state.gitBranchQuery = '';
  state.gitWorktreeQuery = '';
  if (state.gitModalMode === 'commit') {
    state.gitCommitMessage = '';
    state.gitCommitNextStep = 'commit';
  }
  renderGitModal();
  const context = await ensureSelectedGitContextLoaded({ force: true });
  if (context?.repoRoot) {
    if (state.gitModalMode === 'handoff') {
      if (!normalizeBranchInput(state.gitHandoffExistingBranch)) {
        state.gitHandoffExistingBranch =
          normalizeBranchInput(context.currentBranch) || normalizeBranchInput(context.branches?.[0]?.name);
      }
      if (state.gitHandoffMode === 'new' && !normalizeBranchInput(state.gitHandoffBranchName)) {
        state.gitHandoffBranchName = defaultHandoffBranchName(context);
      }
    }
    if (state.gitModalMode === 'fork-worktree' && !normalizeBranchInput(state.gitHandoffBranchName)) {
      state.gitHandoffBranchName = defaultForkWorktreeBranchName(context);
    }
  }
  renderGitModal();
}

function renderGitModal() {
  if (!els['git-modal-overlay']) {
    return;
  }
  els['git-modal-overlay'].classList.toggle('hidden', !state.gitModalOpen);
  if (!state.gitModalOpen) {
    return;
  }

  const context = getSelectedGitContext();
  const currentWorktree = getCurrentWorktreeRecord(context);
  const hasGit = Boolean(context && !context.error && context.repoRoot);
  const titleMap = {
    switch: 'Branch and worktree',
    commit: 'Commit your changes',
    handoff: 'Hand off to a local branch',
    'fork-worktree': 'Fork into new worktree',
  };
  const subtitleMap = {
    switch: hasGit
      ? `Current branch ${context.currentBranch || 'detached'} · ${currentWorktree?.label || 'worktree'}`
      : 'This thread is not running inside a git workspace.',
    commit: hasGit
      ? `Commit changes in ${context.currentBranch || 'detached'} from ${context.cwd}`
      : 'This thread is not running inside a git workspace.',
    handoff: hasGit
      ? 'Test and edit worktree changes locally, then continue in a forked thread.'
      : 'This thread is not running inside a git workspace.',
    'fork-worktree': hasGit
      ? 'Create a fresh worktree and move this conversation there.'
      : 'This thread is not running inside a git workspace.',
  };
  const primaryLabelMap = {
    switch: 'Close',
    commit: state.gitCommitNextStep === 'commit-and-push' ? 'Commit and push' : 'Commit',
    handoff: 'Hand off',
    'fork-worktree': 'Create worktree',
  };

  if (els['git-modal-kicker']) {
    els['git-modal-kicker'].textContent = 'Git';
  }
  if (els['git-modal-title']) {
    els['git-modal-title'].textContent = titleMap[state.gitModalMode] || 'Git actions';
  }
  if (els['git-modal-subtitle']) {
    els['git-modal-subtitle'].textContent = subtitleMap[state.gitModalMode] || '';
  }
  if (els['git-modal-error']) {
    const hasError = Boolean(state.gitModalError);
    els['git-modal-error'].classList.toggle('hidden', !hasError);
    els['git-modal-error'].textContent = state.gitModalError;
  }
  if (els['git-modal-primary-button']) {
    els['git-modal-primary-button'].textContent = primaryLabelMap[state.gitModalMode] || 'Apply';
    els['git-modal-primary-button'].disabled =
      state.gitModalBusy || (!hasGit && state.gitModalMode !== 'switch') || state.gitModalMode === 'switch';
  }
  if (els['git-modal-secondary-button']) {
    els['git-modal-secondary-button'].textContent = state.gitModalMode === 'switch' ? 'Done' : 'Cancel';
    els['git-modal-secondary-button'].disabled = state.gitModalBusy;
  }

  renderGitModalBody(context);
}

function renderGitModalBody(context) {
  const container = els['git-modal-body'];
  if (!container) {
    return;
  }
  if (!context) {
    container.innerHTML = '<div class="git-empty-state">Loading git state…</div>';
    return;
  }
  if (context.error || !context.repoRoot) {
    container.innerHTML = `<div class="git-empty-state">${escapeHtml(context.error || 'No git repository found for this thread.')}</div>`;
    return;
  }

  if (state.gitModalMode === 'commit') {
    renderCommitModalBody(container, context);
    return;
  }
  if (state.gitModalMode === 'handoff') {
    renderHandoffModalBody(container, context);
    return;
  }
  if (state.gitModalMode === 'fork-worktree') {
    renderForkWorktreeModalBody(container, context);
    return;
  }
  renderSwitchModalBody(container, context);
}

function renderSwitchModalBody(container, context) {
  const branchQuery = state.gitBranchQuery.trim().toLowerCase();
  const worktreeQuery = state.gitWorktreeQuery.trim().toLowerCase();
  const branches = context.branches.filter((entry) =>
    !branchQuery || entry.name.toLowerCase().includes(branchQuery)
  );
  const worktrees = context.worktrees.filter((entry) =>
    !worktreeQuery || entry.path.toLowerCase().includes(worktreeQuery) || entry.label.toLowerCase().includes(worktreeQuery)
  );

  container.innerHTML = `
    <div class="git-modal-section">
      <div class="git-summary-grid">
        <div class="git-summary-card">
          <span class="field-label">Repository</span>
          <code>${escapeHtml(context.repoRoot)}</code>
        </div>
        <div class="git-summary-card">
          <span class="field-label">Status</span>
          <span>${escapeHtml(formatGitStatusLabel(context))}</span>
        </div>
      </div>
    </div>
    <div class="git-modal-grid">
      <section class="git-modal-section">
        <div class="git-modal-section-header">
          <h3>Branches</h3>
          <div class="git-modal-caption">Switch the current worktree checkout or create a new branch.</div>
        </div>
        <input id="git-branch-query-input" class="text-input" placeholder="Search branches" value="${escapeHtml(state.gitBranchQuery)}" />
        <div class="git-list">
          ${branches
            .map(
              (entry) => `
                <button class="git-list-item${entry.current ? ' active' : ''}" type="button" data-git-branch="${escapeHtml(entry.name)}">
                  <span class="git-list-copy">
                    <span class="git-list-title">${escapeHtml(entry.name)}</span>
                    <span class="git-list-meta">${escapeHtml(entry.current ? 'Checked out here' : entry.upstream || 'Local branch')}</span>
                  </span>
                  ${entry.current ? '<span class="git-list-badge">Current</span>' : ''}
                </button>
              `
            )
            .join('')}
          <button class="git-list-item create" type="button" data-git-create-branch="1">
            <span class="git-list-copy">
              <span class="git-list-title">${escapeHtml(state.gitBranchQuery.trim() || 'Create a new branch')}</span>
              <span class="git-list-meta">Create and check out a new branch in this worktree</span>
            </span>
          </button>
        </div>
      </section>
      <section class="git-modal-section">
        <div class="git-modal-section-header">
          <h3>Worktrees</h3>
          <div class="git-modal-caption">Open this conversation in another worktree.</div>
        </div>
        <input id="git-worktree-query-input" class="text-input" placeholder="Search worktrees" value="${escapeHtml(state.gitWorktreeQuery)}" />
        <div class="git-list">
          ${worktrees
            .map(
              (entry) => `
                <button class="git-list-item${entry.isCurrent ? ' active' : ''}" type="button" data-git-open-worktree="${escapeHtml(entry.path)}">
                  <span class="git-list-copy">
                    <span class="git-list-title">${escapeHtml(entry.isMain ? 'Local checkout' : entry.label)}</span>
                    <span class="git-list-meta">${escapeHtml(entry.branch || entry.path)}</span>
                  </span>
                  ${entry.isCurrent ? '<span class="git-list-badge">Current</span>' : ''}
                </button>
              `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;

  container.querySelector('#git-branch-query-input')?.addEventListener('input', (event) => {
    state.gitBranchQuery = event.target.value;
    renderGitModalBody(context);
  });
  container.querySelector('#git-worktree-query-input')?.addEventListener('input', (event) => {
    state.gitWorktreeQuery = event.target.value;
    renderGitModalBody(context);
  });
  for (const button of container.querySelectorAll('[data-git-branch]')) {
    button.addEventListener('click', () => {
      switchThreadBranch(button.dataset.gitBranch).catch((error) => {
        state.gitModalError = error.message;
        renderGitModal();
      });
    });
  }
  container.querySelector('[data-git-create-branch]')?.addEventListener('click', () => {
    createAndSwitchThreadBranch(state.gitBranchQuery.trim()).catch((error) => {
      state.gitModalError = error.message;
      renderGitModal();
    });
  });
  for (const button of container.querySelectorAll('[data-git-open-worktree]')) {
    button.addEventListener('click', () => {
      forkSelectedThreadToWorktree(button.dataset.gitOpenWorktree).catch((error) => {
        state.gitModalError = error.message;
        renderGitModal();
      });
    });
  }
}

function renderCommitModalBody(container, context) {
  const currentBranch = context.currentBranch || 'detached';
  const nextStep = state.gitCommitNextStep;
  container.innerHTML = `
    <div class="git-summary-grid">
      <div class="git-summary-card">
        <span class="field-label">Branch</span>
        <code>${escapeHtml(currentBranch)}</code>
      </div>
      <div class="git-summary-card">
        <span class="field-label">Changes</span>
        <span>${escapeHtml(formatGitStatusLabel(context))}</span>
      </div>
      <div class="git-summary-card">
        <span class="field-label">Working directory</span>
        <code>${escapeHtml(context.cwd)}</code>
      </div>
    </div>
    <div class="git-modal-section">
      <label class="field">
        <span class="field-label">Commit message</span>
        <textarea id="git-commit-message" class="text-input git-textarea" rows="3" placeholder="Leave blank to use a simple default">${escapeHtml(state.gitCommitMessage)}</textarea>
      </label>
    </div>
    <div class="git-modal-section">
      <div class="field-label">Next steps</div>
      <div class="git-choice-list">
        <button class="git-choice-item${nextStep === 'commit' ? ' active' : ''}" type="button" data-git-commit-step="commit">
          <span class="git-choice-title">Commit</span>
          <span class="git-choice-description">Create a local commit only.</span>
        </button>
        <button class="git-choice-item${nextStep === 'commit-and-push' ? ' active' : ''}" type="button" data-git-commit-step="commit-and-push">
          <span class="git-choice-title">Commit and push</span>
          <span class="git-choice-description">Create the commit, then push the checked out branch.</span>
        </button>
      </div>
    </div>
  `;
  container.querySelector('#git-commit-message')?.addEventListener('input', (event) => {
    state.gitCommitMessage = event.target.value;
  });
  for (const button of container.querySelectorAll('[data-git-commit-step]')) {
    button.addEventListener('click', () => {
      state.gitCommitNextStep = button.dataset.gitCommitStep || 'commit';
      renderGitModal();
    });
  }
}

function renderHandoffModalBody(container, context) {
  const localTarget = context.worktrees.find((entry) => entry.isMain) || null;
  const selectedExistingBranch =
    normalizeBranchInput(state.gitHandoffExistingBranch) ||
    normalizeBranchInput(context.currentBranch) ||
    normalizeBranchInput(context.branches?.[0]?.name);
  const suggestedBranchName = normalizeBranchInput(state.gitHandoffBranchName) || defaultHandoffBranchName(context);
  container.innerHTML = `
    <div class="git-summary-grid">
      <div class="git-summary-card">
        <span class="field-label">Source worktree</span>
        <code>${escapeHtml(context.cwd)}</code>
      </div>
      <div class="git-summary-card">
        <span class="field-label">Local target</span>
        <code>${escapeHtml(localTarget?.path || 'No local checkout found')}</code>
      </div>
    </div>
    <div class="git-modal-section">
      <div class="field-label">Branch mode</div>
      <div class="git-choice-list two-up">
        <button class="git-choice-item${state.gitHandoffMode === 'new' ? ' active' : ''}" type="button" data-git-handoff-mode="new">
          <span class="git-choice-title">New branch</span>
          <span class="git-choice-description">Create a fresh local branch before handing off.</span>
        </button>
        <button class="git-choice-item${state.gitHandoffMode === 'existing' ? ' active' : ''}" type="button" data-git-handoff-mode="existing">
          <span class="git-choice-title">Existing branch</span>
          <span class="git-choice-description">Use an existing local branch as the target.</span>
        </button>
      </div>
    </div>
    <div class="git-modal-section">
      ${
        state.gitHandoffMode === 'new'
          ? `<label class="field"><span class="field-label">Branch name</span><input id="git-handoff-branch-input" class="text-input" value="${escapeHtml(
              suggestedBranchName
            )}" placeholder="feature/your-branch" /></label>`
          : `<label class="field"><span class="field-label">Existing branch</span><select id="git-handoff-branch-select" class="text-input">${context.branches
              .map(
                (entry) =>
                  `<option value="${escapeHtml(entry.name)}"${entry.name === selectedExistingBranch ? ' selected' : ''}>${escapeHtml(entry.name)}</option>`
              )
              .join('')}</select></label>`
      }
    </div>
  `;
  for (const button of container.querySelectorAll('[data-git-handoff-mode]')) {
    button.addEventListener('click', () => {
      state.gitHandoffMode = button.dataset.gitHandoffMode || 'new';
      renderGitModal();
    });
  }
  container.querySelector('#git-handoff-branch-input')?.addEventListener('input', (event) => {
    state.gitHandoffBranchName = event.target.value;
  });
  container.querySelector('#git-handoff-branch-select')?.addEventListener('change', (event) => {
    state.gitHandoffExistingBranch = event.target.value;
  });
}

function renderForkWorktreeModalBody(container, context) {
  const suggestion = getEffectiveForkWorktreeBranchName(context);
  container.innerHTML = `
    <div class="git-summary-grid">
      <div class="git-summary-card">
        <span class="field-label">Repository</span>
        <code>${escapeHtml(context.repoRoot)}</code>
      </div>
      <div class="git-summary-card">
        <span class="field-label">Current thread</span>
        <code>${escapeHtml(context.cwd)}</code>
      </div>
    </div>
    <div class="git-modal-section">
      <label class="field">
        <span class="field-label">Branch name</span>
        <input id="git-fork-worktree-branch-input" class="text-input" value="${escapeHtml(suggestion)}" placeholder="feature/hand-off" />
      </label>
    </div>
  `;
  container.querySelector('#git-fork-worktree-branch-input')?.addEventListener('input', (event) => {
    state.gitHandoffBranchName = event.target.value;
  });
}

function normalizeBranchInput(value) {
  return String(value || '').trim();
}

function slugifyPathSegment(value, fallback = 'worktree') {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || fallback;
}

function buildDefaultWorktreePath(repoRoot, branchName) {
  const repoName = basenamePath(repoRoot) || 'repo';
  const token = Math.random().toString(36).slice(2, 8);
  const branchToken = slugifyPathSegment(branchName, 'branch');
  return `/workspace/.codex/worktrees/${repoName}-${branchToken}-${token}`;
}

function defaultForkWorktreeBranchName(context) {
  const source = context?.currentBranch || basenamePath(context?.cwd || '') || 'work';
  const branchBase = String(source || 'work')
    .replace(/[^\w/-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${branchBase || 'work'}-fork`;
}

function defaultHandoffBranchName(context) {
  const source = context?.currentBranch || basenamePath(context?.cwd || '') || 'work';
  const branchBase = String(source || 'work')
    .replace(/[^\w/-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${branchBase || 'work'}-handoff`;
}

function getEffectiveForkWorktreeBranchName(context) {
  return normalizeBranchInput(state.gitHandoffBranchName) || defaultForkWorktreeBranchName(context);
}

function getEffectiveHandoffBranchName(context) {
  if (state.gitHandoffMode === 'existing') {
    return (
      normalizeBranchInput(state.gitHandoffExistingBranch) ||
      normalizeBranchInput(context?.currentBranch) ||
      normalizeBranchInput(context?.branches?.[0]?.name)
    );
  }
  return normalizeBranchInput(state.gitHandoffBranchName) || defaultHandoffBranchName(context);
}

async function copyTextToClipboard(text) {
  const value = String(text || '');
  if (!value) {
    throw new Error('nothing to copy');
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  try {
    const input = document.createElement('textarea');
    input.value = value;
    input.setAttribute('readonly', 'readonly');
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.style.top = '0';
    document.body.appendChild(input);
    input.focus();
    input.select();
    input.setSelectionRange(0, input.value.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(input);
    if (copied) {
      return;
    }
  } catch {
    // Fall through to manual prompt fallback.
  }
  window.prompt('Copy to clipboard', value);
}

async function handleThreadAction(action) {
  closeThreadActionsMenu();
  switch (action) {
    case 'toggle-pin':
      await togglePinnedThread();
      return;
    case 'rename':
      await openThreadRenamePrompt();
      return;
    case 'archive':
      await archiveThread(state.selectedThreadId);
      return;
    case 'copy-cwd':
      await copyTextToClipboard(getSelectedThreadCwd());
      appendLog('copied working directory');
      return;
    case 'copy-session-id':
      await copyTextToClipboard(state.selectedThreadId);
      appendLog('copied session id');
      return;
    case 'fork-local':
      await forkSelectedThreadIntoLocalCheckout();
      return;
    case 'fork-worktree':
      await openGitModal('fork-worktree');
      return;
    case 'handoff':
      await openGitModal('handoff');
      return;
    case 'commit':
      await openGitModal('commit');
      return;
    case 'branch-switch':
      await openGitModal('switch');
      return;
    case 'thread-diff':
      openThreadDiffPanel({ scope: 'thread' });
      return;
    default:
      return;
  }
}

async function switchThreadBranch(branchName) {
  const context = await ensureSelectedGitContextLoaded();
  const nextBranch = normalizeBranchInput(branchName);
  if (!context?.repoRoot) {
    throw new Error('git repository not available');
  }
  if (!nextBranch || nextBranch === context.currentBranch) {
    return;
  }
  state.gitModalBusy = true;
  state.gitModalError = '';
  renderGitModal();
  try {
    await runGitCommandForContext(context.cwd, ['switch', nextBranch], { timeoutMs: 60000 });
    appendLog(`checked out branch ${nextBranch}`);
    await ensureSelectedGitContextLoaded({ force: true });
    closeGitModal();
  } finally {
    state.gitModalBusy = false;
    renderGitModal();
  }
}

async function createAndSwitchThreadBranch(branchName) {
  const context = await ensureSelectedGitContextLoaded();
  const nextBranch = normalizeBranchInput(branchName);
  if (!context?.repoRoot) {
    throw new Error('git repository not available');
  }
  if (!nextBranch) {
    throw new Error('branch name is required');
  }
  state.gitModalBusy = true;
  state.gitModalError = '';
  renderGitModal();
  try {
    await runGitCommandForContext(context.cwd, ['switch', '-c', nextBranch], { timeoutMs: 60000 });
    appendLog(`created branch ${nextBranch}`);
    await ensureSelectedGitContextLoaded({ force: true });
    closeGitModal();
  } finally {
    state.gitModalBusy = false;
    renderGitModal();
  }
}

async function forkSelectedThreadToWorktree(targetCwd) {
  const nextCwd = normalizePathValue(targetCwd);
  if (!state.selectedThreadId || !nextCwd) {
    throw new Error('target worktree is required');
  }
  const response = await sendRequest('thread/fork', {
    threadId: state.selectedThreadId,
    cwd: nextCwd,
    approvalPolicy: state.approvalPolicy,
    sandbox: state.sandboxPolicy,
    persistExtendedHistory: true,
  });
  const thread = response?.payload?.result?.thread || null;
  if (!thread?.id) {
    throw new Error('thread/fork did not return a thread');
  }
  state.allThreads = upsertThreadRecord(state.allThreads, thread);
  syncVisibleThreads();
  await loadThread(thread.id);
  appendLog(`forked thread into ${nextCwd}`);
  closeGitModal();
}

async function forkSelectedThreadIntoLocalCheckout() {
  const context = await ensureSelectedGitContextLoaded();
  const sourcePath = context?.cwd || '';
  const localCheckout = context?.worktrees?.find((entry) => entry.isMain) || null;
  if (!localCheckout?.path) {
    throw new Error('no local checkout found for this repository');
  }
  if (!sourcePath) {
    throw new Error('thread workspace is missing');
  }
  await ensureCleanWorktree(localCheckout.path, { allowCurrent: false });
  await syncWorktreeContents(sourcePath, localCheckout.path);
  await forkSelectedThreadToWorktree(localCheckout.path);
}

async function ensureCleanWorktree(path, { allowCurrent = false } = {}) {
  const normalizedPath = normalizePathValue(path);
  if (!normalizedPath) {
    throw new Error('target path is missing');
  }
  if (allowCurrent && normalizedPath === getSelectedThreadCwd()) {
    return;
  }
  const status = await runGitCommandForContext(normalizedPath, ['status', '--porcelain=v1']);
  if (status.trim()) {
    throw new Error('target checkout has uncommitted changes');
  }
}

async function syncWorktreeContents(sourcePath, targetPath) {
  const script = `
import os
import shutil
import sys
from pathlib import Path

src = Path(sys.argv[1])
dst = Path(sys.argv[2])

def inside_git(path):
    return ".git" in path.parts

for root, dirs, files in os.walk(dst, topdown=False):
    root_path = Path(root)
    rel = root_path.relative_to(dst)
    if inside_git(rel):
        continue
    src_root = src / rel
    for file_name in files:
        if file_name == '.git':
            continue
        dst_file = root_path / file_name
        src_file = src_root / file_name
        if not src_file.exists():
            dst_file.unlink()
    for dir_name in dirs:
        if dir_name == '.git':
            continue
        dst_dir = root_path / dir_name
        src_dir = src_root / dir_name
        if not src_dir.exists():
            shutil.rmtree(dst_dir)

for root, dirs, files in os.walk(src):
    root_path = Path(root)
    rel = root_path.relative_to(src)
    if inside_git(rel):
        dirs[:] = []
        continue
    dst_root = dst / rel
    dst_root.mkdir(parents=True, exist_ok=True)
    for dir_name in list(dirs):
        if dir_name == '.git':
            dirs.remove(dir_name)
            continue
        (dst_root / dir_name).mkdir(parents=True, exist_ok=True)
    for file_name in files:
        if file_name == '.git':
            continue
        src_file = root_path / file_name
        dst_file = dst_root / file_name
        if src_file.is_symlink():
            if dst_file.is_dir():
                shutil.rmtree(dst_file)
            elif dst_file.exists() or dst_file.is_symlink():
                dst_file.unlink()
            target = os.readlink(src_file)
            os.symlink(target, dst_file)
        else:
            shutil.copy2(src_file, dst_file)
`;
  await runStandaloneCommand(['/usr/bin/python3', '-c', script, sourcePath, targetPath], {
    cwd: sourcePath,
    timeoutMs: 180000,
  });
}

async function handoffSelectedThread() {
  const context = await ensureSelectedGitContextLoaded();
  const sourcePath = context?.cwd || '';
  const localCheckout = context?.worktrees?.find((entry) => entry.isMain) || null;
  if (!sourcePath || !localCheckout?.path) {
    throw new Error('local checkout is unavailable for handoff');
  }
  const targetPath = localCheckout.path;
  if (normalizePathValue(sourcePath) === normalizePathValue(targetPath)) {
    throw new Error('this thread is already running in the local checkout');
  }
  const branchName = getEffectiveHandoffBranchName(context);
  if (!branchName) {
    throw new Error('branch name is required');
  }

  state.gitModalBusy = true;
  state.gitModalError = '';
  renderGitModal();
  try {
    await ensureCleanWorktree(targetPath, { allowCurrent: false });
    if (state.gitHandoffMode === 'new') {
      await runGitCommandForContext(targetPath, ['switch', '-c', branchName], { timeoutMs: 60000 });
    } else {
      await runGitCommandForContext(targetPath, ['switch', branchName], { timeoutMs: 60000 });
    }
    await ensureCleanWorktree(targetPath, { allowCurrent: true });
    await syncWorktreeContents(sourcePath, targetPath);
    await forkSelectedThreadToWorktree(targetPath);
    appendLog(`handed off thread to ${targetPath} (${branchName})`);
  } finally {
    state.gitModalBusy = false;
    renderGitModal();
  }
}

async function forkSelectedThreadIntoNewWorktree() {
  const context = await ensureSelectedGitContextLoaded();
  const sourcePath = context?.cwd || '';
  const branchName = getEffectiveForkWorktreeBranchName(context);
  const startPoint = normalizeBranchInput(context?.currentBranch) || 'HEAD';
  if (!context?.repoRoot) {
    throw new Error('git repository not available');
  }
  if (!sourcePath) {
    throw new Error('thread workspace is missing');
  }
  if (!branchName) {
    throw new Error('branch name is required');
  }
  const targetPath = buildDefaultWorktreePath(context.repoRoot, branchName);
  state.gitModalBusy = true;
  state.gitModalError = '';
  renderGitModal();
  try {
    await runGitCommandForContext(context.repoRoot, ['worktree', 'add', '-b', branchName, targetPath, startPoint], {
      timeoutMs: 180000,
    });
    await syncWorktreeContents(sourcePath, targetPath);
    await forkSelectedThreadToWorktree(targetPath);
    appendLog(`created worktree ${targetPath}`);
  } finally {
    state.gitModalBusy = false;
    renderGitModal();
  }
}

async function commitSelectedThreadChanges() {
  const context = await ensureSelectedGitContextLoaded();
  if (!context?.repoRoot) {
    throw new Error('git repository not available');
  }
  if (context.status?.clean) {
    throw new Error('no local changes to commit');
  }
  const message = normalizeBranchInput(state.gitCommitMessage) || 'Update working tree';
  state.gitModalBusy = true;
  state.gitModalError = '';
  renderGitModal();
  try {
    await runGitCommandForContext(context.cwd, ['add', '-A'], { timeoutMs: 60000 });
    await runGitCommandForContext(context.cwd, ['commit', '-m', message], { timeoutMs: 180000 });
    if (state.gitCommitNextStep === 'commit-and-push') {
      const branch = context.currentBranch || (await runGitCommandForContext(context.cwd, ['branch', '--show-current']));
      await runGitCommandForContext(context.cwd, ['push', '--set-upstream', 'origin', branch], {
        timeoutMs: 180000,
      });
    }
    appendLog(`committed changes in ${context.cwd}`);
    await ensureSelectedGitContextLoaded({ force: true });
    closeGitModal();
  } finally {
    state.gitModalBusy = false;
    renderGitModal();
  }
}

async function submitGitModal() {
  switch (state.gitModalMode) {
    case 'commit':
      await commitSelectedThreadChanges();
      return;
    case 'handoff':
      await handoffSelectedThread();
      return;
    case 'fork-worktree':
      await forkSelectedThreadIntoNewWorktree();
      return;
    default:
      closeGitModal();
  }
}

function isSameThreadDiffTarget({ scope = 'thread', turnId = '', itemId = '' } = {}) {
  return (
    state.threadDiffPanelScope === scope &&
    String(state.threadDiffPanelTurnId || '') === String(turnId || '') &&
    String(state.threadDiffPanelItemId || '') === String(itemId || '')
  );
}

function toggleThreadDiffPanel({ scope = 'thread', turnId = '', itemId = '' } = {}) {
  if (state.threadDiffPanelOpen && isSameThreadDiffTarget({ scope, turnId, itemId })) {
    closeThreadDiffPanel();
    return;
  }
  openThreadDiffPanel({ scope, turnId, itemId });
}

function openThreadDiffPanel({ scope = 'thread', turnId = '', itemId = '' } = {}) {
  state.threadDiffPanelOpen = true;
  state.threadDiffPanelScope = scope;
  state.threadDiffPanelTurnId = turnId || '';
  state.threadDiffPanelItemId = itemId || '';
  closeMobileSidebar();
  closeMobileSettingsMenu();
  renderThreadChangeSummary();
  renderThreadDiffPanel();
  if (scope === 'thread') {
    const selectedThread = getSelectedThreadForChangeSummary();
    if (shouldPrefetchThreadGitDiff(selectedThread)) {
      maybePrefetchThreadGitDiff(selectedThread, { renderOnStart: true });
    } else if (canLoadThreadGitDiff(selectedThread)) {
      loadGitDiffForContext(selectedThread.cwd)
        .then(() => {
          renderThreadChangeSummary();
          renderThreadDiffPanel();
        })
        .catch((error) => {
          appendLog(`git diff failed: ${error.message}`);
          renderThreadChangeSummary();
          renderThreadDiffPanel();
        });
    }
  }
}

function closeThreadDiffPanel() {
  if (!state.threadDiffPanelOpen) {
    return;
  }
  state.threadDiffPanelOpen = false;
  state.threadDiffPanelScope = 'thread';
  state.threadDiffPanelTurnId = '';
  state.threadDiffPanelItemId = '';
  renderThreadChangeSummary();
  renderThreadDiffPanel();
}

function renderMobileSettingsMenuState() {
  document.body.dataset.mobileSettingsMenu = state.mobileSettingsMenuOpen ? 'open' : 'closed';
  const planModeEnabled = getCurrentPlanModeEnabled();
  const pinned = isPinnedThread(state.selectedThreadId);
  if (els['mobile-fab-menu']) {
    els['mobile-fab-menu'].setAttribute('aria-expanded', String(state.mobileSettingsMenuOpen));
    els['mobile-fab-menu'].dataset.planMode = planModeEnabled ? 'on' : 'off';
    els['mobile-fab-menu'].setAttribute(
      'aria-label',
      planModeEnabled ? 'Open thread actions, plan mode is on' : 'Open thread actions'
    );
    els['mobile-fab-menu'].title = planModeEnabled ? 'Thread actions (plan mode on)' : 'Thread actions';
  }
  if (els['mobile-settings-menu']) {
    els['mobile-settings-menu'].classList.toggle('hidden', !state.mobileSettingsMenuOpen);
  }
  if (els['mobile-pin-thread-button']) {
    els['mobile-pin-thread-button'].disabled = !state.selectedThreadId;
    els['mobile-pin-thread-button'].classList.toggle('active', pinned);
    els['mobile-pin-thread-button'].setAttribute('aria-pressed', String(pinned));
    setMobileActionLabel(els['mobile-pin-thread-button'], pinned ? 'Unpin thread' : 'Pin thread');
  }
  if (els['mobile-archive-thread-button']) {
    els['mobile-archive-thread-button'].disabled = !state.selectedThreadId;
  }
}

function toggleMobileSettingsMenu(forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !state.mobileSettingsMenuOpen;
  if (state.mobileSettingsMenuOpen === nextOpen) {
    return;
  }
  state.mobileSettingsMenuOpen = nextOpen;
  if (nextOpen) {
    closeMobileSidebar();
  }
  renderMobileSettingsMenuState();
}

function closeMobileSettingsMenu() {
  if (!state.mobileSettingsMenuOpen) {
    return;
  }
  state.mobileSettingsMenuOpen = false;
  renderMobileSettingsMenuState();
}

function isTranscriptNearBottom() {
  const container = els['transcript-scroll'];
  if (!container) {
    return true;
  }
  const remaining = container.scrollHeight - container.scrollTop - container.clientHeight;
  return remaining <= 48;
}

function shouldStickTranscriptOnRender() {
  if (state.forceTranscriptScroll) {
    state.transcriptScrollMode = 'follow-bottom';
    state.transcriptScrollAnchor = null;
    return true;
  }
  return Boolean(state.transcriptAutoStick || state.transcriptScrollMode === 'follow-bottom');
}

function captureCurrentTranscriptAnchor() {
  const container = els['transcript-scroll'];
  if (!container || shouldUseVirtualizedTranscript()) {
    return null;
  }
  const scrollTop = Math.max(0, Number(container.scrollTop) || 0);
  for (const key of state.transcriptRenderedOrder) {
    const node = state.transcriptDomById.get(key);
    if (!node || node.dataset.entryKind === 'spacer') {
      continue;
    }
    const nodeTop = Number(node.offsetTop) || 0;
    const nodeBottom = nodeTop + (Number(node.offsetHeight) || 0);
    if (nodeBottom >= scrollTop) {
      return {
        key,
        topOffset: Math.max(0, scrollTop - nodeTop),
      };
    }
  }
  return null;
}

function restoreTranscriptAnchor(anchor, fallbackScrollTop = 0) {
  const container = els['transcript-scroll'];
  if (!container) {
    return;
  }
  const normalizedFallback = Math.max(0, Number(fallbackScrollTop) || 0);
  const apply = () => {
    const targetNode =
      (anchor?.key && state.transcriptDomById.get(anchor.key)) ||
      (anchor?.key && container.querySelector(`[data-entry-key="${CSS.escape(anchor.key)}"]`)) ||
      null;
    if (targetNode) {
      const nextScrollTop = Math.max(0, (Number(targetNode.offsetTop) || 0) - Number(anchor.topOffset || 0));
      container.scrollTop = nextScrollTop;
      return;
    }
    const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
    container.scrollTop = Math.min(normalizedFallback, maxScrollTop);
  };
  apply();
  window.requestAnimationFrame(apply);
}

function captureTranscriptViewportForRender(shouldStick) {
  const container = els['transcript-scroll'];
  if (!container || shouldStick) {
    return () => {};
  }

  const preservedScrollTop = Math.max(0, Number(container.scrollTop) || 0);
  return () => {
    const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
    const nextScrollTop = Math.min(preservedScrollTop, maxScrollTop);
    container.scrollTop = nextScrollTop;
    window.requestAnimationFrame(() => {
      const refreshedMaxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
      container.scrollTop = Math.min(nextScrollTop, refreshedMaxScrollTop);
    });
  };
}

function syncTranscriptScroll(shouldStick) {
  const container = els['transcript-scroll'];
  if (!container || !shouldStick) {
    return;
  }
  state.transcriptAutoStick = true;
  state.transcriptScrollMode = 'follow-bottom';
  state.transcriptScrollAnchor = null;
  window.requestAnimationFrame(() => {
    container.scrollTop = container.scrollHeight;
  });
}

function syncVisibleThreads() {
  state.visibleThreads = applyThreadVisibilityFilter({
    allThreads: state.allThreads,
    selectedThreadId: state.selectedThreadId,
    selectedProjectPath: state.selectedProjectPath,
    threadFilterMode: state.threadFilterMode,
  });
}

function applyThreadVisibilityFilter({ allThreads, selectedThreadId, selectedProjectPath, threadFilterMode }) {
  const sorted = sortThreads(allThreads);
  if (threadFilterMode === 'all') {
    return sorted;
  }

  const selectedThread = sorted.find((thread) => thread.id === selectedThreadId) || null;
  const fallbackProjectPath = selectedThread?.cwd || sorted[0]?.cwd || threadStartParams.cwd || '';
  const preferredProjectPath = selectedProjectPath || fallbackProjectPath;
  const preferredProjectKey = projectIdentityKey(preferredProjectPath);
  const hasPreferredProjectThreads = sorted.some(
    (thread) => projectIdentityKey(thread.cwd || '') === preferredProjectKey
  );
  const activeProjectKey = hasPreferredProjectThreads
    ? preferredProjectKey
    : projectIdentityKey(fallbackProjectPath);
  const keep = [];
  const seen = new Set();

  const pushThread = (thread) => {
    if (!thread?.id || seen.has(thread.id)) {
      return;
    }
    keep.push(thread);
    seen.add(thread.id);
  };

  pushThread(selectedThread);

  for (const thread of sorted) {
    if (isPinnedThread(thread)) {
      pushThread(thread);
    }
  }

  for (const thread of sorted) {
    if (isRunningThread(thread)) {
      pushThread(thread);
    }
  }

  let activeProjectCount = 0;
  for (const thread of sorted) {
    if (projectIdentityKey(thread.cwd || '') !== activeProjectKey) {
      continue;
    }
    if (isSubagentThread(thread) && thread.id !== selectedThreadId && !isRunningThread(thread)) {
      continue;
    }
    pushThread(thread);
    activeProjectCount += 1;
    if (activeProjectCount >= relevantFilterActiveProjectLimit) {
      break;
    }
  }

  const projectHeads = new Set();
  for (const thread of sorted) {
    if (
      keep.length >= relevantFilterRecentLimit ||
      seen.has(thread.id) ||
      isSubagentThread(thread) ||
      !isRecentThread(thread, 14)
    ) {
      continue;
    }
    const key = projectIdentityKey(thread.cwd || '');
    if (!key || key === activeProjectKey || projectHeads.has(key)) {
      continue;
    }
    projectHeads.add(key);
    pushThread(thread);
  }

  for (const thread of sorted) {
    if (keep.length >= relevantFilterRecentLimit) {
      break;
    }
    if (seen.has(thread.id) || isSubagentThread(thread)) {
      continue;
    }
    if (isRecentThread(thread, 21)) {
      pushThread(thread);
    }
  }

  const minVisible = Math.min(sorted.length, relevantFilterMinVisible);
  if (keep.length < minVisible) {
    for (const thread of sorted) {
      if (keep.length >= minVisible) {
        break;
      }
      if (seen.has(thread.id) || isSubagentThread(thread)) {
        continue;
      }
      pushThread(thread);
    }
  }

  if (!keep.length && sorted[0]) {
    pushThread(sorted[0]);
  }

  return sortThreads(keep);
}

function formatThreadSummary() {
  return '';
}

function sortThreads(threads) {
  return threads
    .slice()
    .sort(
      (left, right) =>
        Number(isPinnedThread(right)) - Number(isPinnedThread(left)) ||
        resolveThreadSortValue(right) - resolveThreadSortValue(left)
    );
}

function parseApplyPatchFiles(patchText) {
  const lines = String(patchText || '').split('\n');
  const files = [];
  let current = null;

  const flushCurrent = () => {
    if (!current) {
      return;
    }
    files.push({
      changeType: current.changeType,
      path: current.path,
      oldPath: current.oldPath,
      newPath: current.newPath,
      linesAdded: current.linesAdded,
      linesDeleted: current.linesDeleted,
      patchText: current.patchLines.join('\n').trimEnd(),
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

function normalizePatchEntry(entry) {
  if (!entry) {
    return null;
  }
  const path = String(entry.newPath || entry.oldPath || entry.path || '').trim();
  const normalized = {
    changeType: String(entry.changeType || '').trim(),
    path,
    oldPath: String(entry.oldPath || path),
    newPath: String(entry.newPath || path),
    linesAdded: Number(entry.linesAdded) || 0,
    linesDeleted: Number(entry.linesDeleted) || 0,
    patchText: String(entry.patchText || '').trim(),
  };
  if (!normalized.path && !normalized.patchText && !normalized.linesAdded && !normalized.linesDeleted) {
    return null;
  }
  return normalized;
}

function extractFileChangePatchEntries(item) {
  const providedPatches = Array.isArray(item?.patches) ? item.patches.map(normalizePatchEntry).filter(Boolean) : [];
  if (providedPatches.length) {
    return providedPatches;
  }

  const parsedPatches = item?.patchText ? parseApplyPatchFiles(item.patchText).map(normalizePatchEntry).filter(Boolean) : [];
  if (parsedPatches.length) {
    return parsedPatches;
  }

  const changes = Array.isArray(item?.changes) ? item.changes : [];
  if (changes.length) {
    return changes
      .map((change) =>
        normalizePatchEntry({
          oldPath: change?.oldPath,
          newPath: change?.newPath,
          path: item?.path,
          linesAdded: change?.linesAdded,
          linesDeleted: change?.linesDeleted,
        })
      )
      .filter(Boolean);
  }

  const fallbackPath = String(item?.path || '').trim();
  return fallbackPath ? [normalizePatchEntry({ path: fallbackPath })] : [];
}

function summarizeDiffEntries(entries) {
  const filesByPath = new Map();
  let linesAdded = 0;
  let linesDeleted = 0;

  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry?.path && !entry?.linesAdded && !entry?.linesDeleted) {
      continue;
    }
    const path = entry.path || 'unknown file';
    const added = Number(entry.linesAdded) || 0;
    const deleted = Number(entry.linesDeleted) || 0;
    const existing = filesByPath.get(path) || { path, linesAdded: 0, linesDeleted: 0 };
    existing.linesAdded += added;
    existing.linesDeleted += deleted;
    filesByPath.set(path, existing);
    linesAdded += added;
    linesDeleted += deleted;
  }

  if (!filesByPath.size && !linesAdded && !linesDeleted) {
    return null;
  }

  return {
    linesAdded,
    linesDeleted,
    fileCount: filesByPath.size,
    files: Array.from(filesByPath.values()).sort(
      (left, right) =>
        right.linesAdded + right.linesDeleted - (left.linesAdded + left.linesDeleted) ||
        left.path.localeCompare(right.path)
    ),
  };
}

function formatTurnDiffContextLabel(turn, { selectedItem = false } = {}) {
  const turnWhen = Number(turn?.completedAt) || Number(turn?.startedAt) || 0;
  const base = selectedItem ? 'Selected change' : normalizeTurnRuntimeStatus(turn?.status) === 'active' ? 'Active turn' : 'Turn';
  if (!turnWhen) {
    return base;
  }
  return `${base} · ${formatRelativeTime(turnWhen)}`;
}

function collectTurnDiffEntries(turn, { itemId = '' } = {}) {
  const entries = [];
  for (const item of Array.isArray(turn?.items) ? turn.items : []) {
    if (String(item?.type || '') !== 'fileChange') {
      continue;
    }
    if (itemId && String(item?.id || '') !== String(itemId)) {
      continue;
    }
    for (const patch of extractFileChangePatchEntries(item)) {
      entries.push({
        ...patch,
        turnId: turn?.id || '',
        itemId: item?.id || '',
        contextLabel: formatTurnDiffContextLabel(turn, { selectedItem: Boolean(itemId) }),
      });
    }
  }
  return entries;
}

function threadHasTranscriptDiffEntries(thread) {
  return Boolean(
    thread && getSortedThreadTurns(thread).some((turn) => collectTurnDiffEntries(turn).length)
  );
}

function shouldPrefetchThreadGitDiff(thread) {
  if (!thread?.cwd || previewMode || !state.remoteSessionId) {
    return false;
  }
  if (threadHasTranscriptDiffEntries(thread)) {
    return false;
  }
  return Boolean(getThreadAggregateChangeSummary(thread));
}

function maybePrefetchThreadGitDiff(thread, { renderOnStart = false } = {}) {
  if (!shouldPrefetchThreadGitDiff(thread)) {
    return null;
  }
  const cwd = thread.cwd || '';
  const request = loadGitDiffForContext(cwd)
    .then((result) => {
      if (state.selectedThread?.id === thread.id || (state.threadDiffPanelOpen && state.threadDiffPanelScope === 'thread')) {
        renderThreadChangeSummary();
        renderThreadDiffPanel();
      }
      return result;
    })
    .catch((error) => {
      appendLog(`git diff failed: ${error.message}`);
      return null;
    });

  if (renderOnStart) {
    renderThreadChangeSummary();
    renderThreadDiffPanel();
  }
  return request;
}

function getThreadDiffPanelModel(thread, { scope = 'thread', turnId = '', itemId = '' } = {}) {
  if (!thread?.id) {
    return null;
  }

  const title = thread.name || thread.preview || 'Selected thread';
  const turns = getSortedThreadTurns(thread);
  const latestTurnWithChanges = getLatestCompletedTurnWithChanges(thread);

  if (scope === 'thread') {
    const entries = [];
    for (const turn of turns.slice().reverse()) {
      entries.push(...collectTurnDiffEntries(turn));
    }
    const transcriptSummary = getThreadAggregateChangeSummary(thread) || summarizeDiffEntries(entries);
    const gitDiff = getCachedGitDiffForThread(thread);
    const summary = transcriptSummary || gitDiff?.summary || (canLoadThreadGitDiff(thread) ? createEmptyDiffSummary() : null);
    if (!summary && !gitDiff?.entries?.length && !isGitDiffLoadingForThread(thread)) {
      return null;
    }
    if (!entries.length) {
      if (gitDiff?.entries?.length) {
        return {
          kicker: 'Git diff',
          title,
          meta:
            gitDiff.summary?.fileCount > 0
              ? `${gitDiff.branch || 'working tree'} · ${gitDiff.summary.fileCount} changed file${gitDiff.summary.fileCount === 1 ? '' : 's'}${gitDiff.patchPending ? ' · loading patch' : ''}`
              : gitDiff.branch || 'Working tree changes',
          summary: gitDiff.summary || summary,
          entries: gitDiff.entries,
          patchPending: Boolean(gitDiff.patchPending),
          emptyMessage: 'Patch code is not available for this git diff yet.',
        };
      }
      if (isGitDiffLoadingForThread(thread) || canLoadThreadGitDiff(thread)) {
        return {
          kicker: 'Git diff',
          title,
          meta: 'Loading working tree changes…',
          summary: summary || createEmptyDiffSummary(),
          entries: [],
          emptyMessage: 'Loading git diff…',
        };
      }
    }
    return {
      kicker: 'Thread diff',
      title,
      meta:
        summary.fileCount > 0
          ? `${summary.fileCount} changed file${summary.fileCount === 1 ? '' : 's'} across this thread`
          : 'Overall thread changes',
      summary,
      entries,
      emptyMessage: 'Patch code is not available for this thread yet.',
    };
  }

  const requestedTurn = turnId
    ? turns.find((turn) => String(turn?.id || '') === String(turnId || '')) || null
    : null;
  const targetTurn = requestedTurn || (!turnId ? latestTurnWithChanges?.turn || null : null);
  if (!targetTurn) {
    return null;
  }

  const targetItems = itemId
    ? (Array.isArray(targetTurn.items) ? targetTurn.items.filter((item) => String(item?.id || '') === String(itemId)) : [])
    : Array.isArray(targetTurn.items)
      ? targetTurn.items
      : [];
  if (itemId && !targetItems.length) {
    return null;
  }
  const scopedTurns = [{ ...targetTurn, items: targetItems }];
  const entries = collectTurnDiffEntries(targetTurn, { itemId });
  const summary = summarizeFileChanges(scopedTurns) || summarizeDiffEntries(entries);
  if (!summary) {
    return null;
  }

  const turnLabel = formatTurnDiffContextLabel(targetTurn, { selectedItem: Boolean(itemId) });
  return {
    kicker: itemId ? 'Change diff' : 'Turn diff',
    title,
    meta:
      summary.fileCount > 0
        ? `${turnLabel} · ${summary.fileCount} changed file${summary.fileCount === 1 ? '' : 's'}`
        : turnLabel,
    summary,
    entries,
    emptyMessage: 'Patch code is not available for this change yet.',
  };
}

function summarizeFileChanges(turnsOrThread) {
  const turns = Array.isArray(turnsOrThread)
    ? turnsOrThread
    : Array.isArray(turnsOrThread?.turns)
      ? turnsOrThread.turns
      : [];
  const filesByPath = new Map();
  let linesAdded = 0;
  let linesDeleted = 0;

  for (const turn of turns) {
    for (const item of Array.isArray(turn?.items) ? turn.items : []) {
      if (String(item?.type || '') !== 'fileChange') {
        continue;
      }
      for (const change of extractFileChangePatchEntries(item)) {
        const path = String(change?.newPath || change?.oldPath || change?.path || item?.path || '').trim() || 'unknown file';
        const added = Number(change?.linesAdded) || 0;
        const deleted = Number(change?.linesDeleted) || 0;
        const existing = filesByPath.get(path) || { path, linesAdded: 0, linesDeleted: 0 };
        existing.linesAdded += added;
        existing.linesDeleted += deleted;
        filesByPath.set(path, existing);
        linesAdded += added;
        linesDeleted += deleted;
      }
    }
  }

  if (!linesAdded && !linesDeleted) {
    return null;
  }

  return {
    linesAdded,
    linesDeleted,
    fileCount: filesByPath.size,
    files: Array.from(filesByPath.values()).sort(
      (left, right) =>
        right.linesAdded + right.linesDeleted - (left.linesAdded + left.linesDeleted) ||
        left.path.localeCompare(right.path)
    ),
  };
}

function getThreadAggregateChangeSummary(thread) {
  if (!thread) {
    return null;
  }

  const summarized = summarizeFileChanges(thread);
  const workspaceAdded = Number(thread.workspaceChangeStats?.linesAdded) || 0;
  const workspaceDeleted = Number(thread.workspaceChangeStats?.linesDeleted) || 0;
  const directAdded = Number(thread.changeStats?.linesAdded) || 0;
  const directDeleted = Number(thread.changeStats?.linesDeleted) || 0;
  const fallbackAdded = workspaceAdded || directAdded;
  const fallbackDeleted = workspaceDeleted || directDeleted;

  if (summarized) {
    if ((fallbackAdded || fallbackDeleted) && summarized.linesAdded === 0 && summarized.linesDeleted === 0) {
      return {
        ...summarized,
        linesAdded: fallbackAdded,
        linesDeleted: fallbackDeleted,
      };
    }
    return summarized;
  }

  if (!fallbackAdded && !fallbackDeleted) {
    return null;
  }

  return {
    linesAdded: fallbackAdded,
    linesDeleted: fallbackDeleted,
    fileCount: 0,
    files: [],
  };
}

function getLatestCompletedTurnWithChanges(thread) {
  for (const turn of getSortedThreadTurns(thread).slice().reverse()) {
    if (normalizeTurnRuntimeStatus(turn?.status) === 'active') {
      continue;
    }
    const summary = summarizeFileChanges([turn]);
    if (summary) {
      return {
        turn,
        ...summary,
      };
    }
  }
  return null;
}

function getThreadConversationChangeSummary(thread) {
  if (!thread) {
    return null;
  }
  return getLatestCompletedTurnWithChanges(thread);
}

function mergeThreadPayload(previousThread, nextThread) {
  if (!previousThread?.id) {
    return applyPinnedThreadState(nextThread);
  }
  if (!nextThread?.id) {
    return applyPinnedThreadState(previousThread);
  }

  const merged = {
    ...previousThread,
    ...nextThread,
  };
  merged.updatedAt = Math.max(Number(previousThread.updatedAt) || 0, Number(nextThread.updatedAt) || 0) || merged.updatedAt;
  merged.turns = mergeThreadTurns(previousThread.turns, nextThread.turns);
  if (!merged.workspaceChangeStats && previousThread.workspaceChangeStats) {
    merged.workspaceChangeStats = previousThread.workspaceChangeStats;
  }
  if (!merged.changeStats && previousThread.changeStats) {
    merged.changeStats = previousThread.changeStats;
  }
  return applyPinnedThreadState(merged);
}

function mergeThreadTurns(previousTurns, nextTurns) {
  const previous = Array.isArray(previousTurns) ? previousTurns : [];
  const incoming = Array.isArray(nextTurns) ? nextTurns : [];
  if (!previous.length) {
    return incoming.slice();
  }
  if (!incoming.length) {
    return previous.slice();
  }

  const previousById = new Map(previous.map((turn) => [String(turn?.id || ''), turn]).filter(([id]) => id));
  const merged = incoming.map((turn) => {
    const previousTurn = previousById.get(String(turn?.id || ''));
    if (!previousTurn) {
      return turn;
    }
    return {
      ...previousTurn,
      ...turn,
      items: mergeThreadItems(previousTurn.items, turn.items),
    };
  });

  for (const turn of previous) {
    const turnId = String(turn?.id || '');
    if (!turnId || merged.some((entry) => String(entry?.id || '') === turnId)) {
      continue;
    }
    merged.push(turn);
  }

  return getSortedThreadTurns({ turns: merged });
}

function mergeThreadItems(previousItems, nextItems) {
  const previous = Array.isArray(previousItems) ? previousItems : [];
  const incoming = Array.isArray(nextItems) ? nextItems : [];
  if (!previous.length) {
    return incoming.slice();
  }
  if (!incoming.length) {
    return previous.slice();
  }

  const previousById = new Map(previous.map((item) => [String(item?.id || ''), item]).filter(([id]) => id));
  const merged = incoming.map((item) => {
    const previousItem = previousById.get(String(item?.id || ''));
    if (!previousItem) {
      return item;
    }
    return mergeThreadItem(previousItem, item);
  });

  for (const item of previous) {
    const itemId = String(item?.id || '');
    if (!itemId || merged.some((entry) => String(entry?.id || '') === itemId)) {
      continue;
    }
    merged.push(item);
  }

  return merged;
}

function mergeThreadItem(previousItem, nextItem) {
  const merged = {
    ...previousItem,
    ...nextItem,
  };
  for (const field of ['text', 'rawOutput', 'output', 'aggregatedOutput', 'planContent', 'implementation', 'implementationText', 'details']) {
    if (String(previousItem?.[field] || '').length > String(nextItem?.[field] || '').length) {
      merged[field] = previousItem[field];
    }
  }
  if ((!Array.isArray(nextItem?.summary) || !nextItem.summary.length) && Array.isArray(previousItem?.summary)) {
    merged.summary = previousItem.summary;
  }
  if ((!Array.isArray(nextItem?.content) || !nextItem.content.length) && Array.isArray(previousItem?.content)) {
    merged.content = previousItem.content;
  }
  return merged;
}

function mergeThreadListRecord(thread, previousThread, cachedThread) {
  if (!thread?.id) {
    return thread;
  }

  const fallback = cachedThread?.id === thread.id ? cachedThread : previousThread?.id === thread.id ? previousThread : null;
  if (!fallback) {
    return applyPinnedThreadState(thread);
  }

  return mergeThreadPayload(fallback, thread);
}

function isPinnedThread(threadOrId) {
  const threadId = typeof threadOrId === 'string' ? threadOrId : threadOrId?.id;
  if (threadId && Object.prototype.hasOwnProperty.call(state.pinnedThreadIdsById, threadId)) {
    return Boolean(state.pinnedThreadIdsById[threadId]);
  }
  return Boolean(typeof threadOrId === 'object' && threadOrId?.pinned);
}

function applyPinnedThreadState(thread) {
  if (!thread?.id) {
    return thread;
  }
  const pinned = isPinnedThread(thread);
  if (Boolean(thread.pinned) === pinned) {
    return thread;
  }
  return {
    ...thread,
    pinned,
  };
}

function patchPinnedThreadCollections(threadId, pinned) {
  const applyRecord = (thread) => {
    if (!thread?.id || thread.id !== threadId) {
      return thread;
    }
    return {
      ...thread,
      pinned,
    };
  };

  state.allThreads = sortThreads(state.allThreads.map(applyRecord));
  state.archivedThreads = sortThreads(state.archivedThreads.map(applyRecord));

  if (state.selectedThread?.id === threadId) {
    state.selectedThread = applyRecord(state.selectedThread);
  }

  const cachedThread = getCachedThread(threadId);
  if (cachedThread) {
    cacheThread(applyRecord(cachedThread), { historyMode: getCachedThreadMode(threadId) });
  }

  syncVisibleThreads();
}

function setThreadPinned(threadId, pinned, options = {}) {
  const { persist = true } = options;
  if (!threadId) {
    return;
  }

  const nextPinned = Boolean(pinned);
  if (nextPinned) {
    state.pinnedThreadIdsById = {
      ...state.pinnedThreadIdsById,
      [threadId]: true,
    };
  } else if (Object.prototype.hasOwnProperty.call(state.pinnedThreadIdsById, threadId)) {
    const nextPinnedIds = { ...state.pinnedThreadIdsById };
    delete nextPinnedIds[threadId];
    state.pinnedThreadIdsById = nextPinnedIds;
  }

  patchPinnedThreadCollections(threadId, nextPinned);

  if (persist) {
    persistState();
  }
}

async function togglePinnedThread(threadId = state.selectedThreadId) {
  if (!threadId) {
    appendLog('select a thread first');
    return;
  }

  const nextPinned = !isPinnedThread(threadId);
  setThreadPinned(threadId, nextPinned);
  render();
  appendLog(`${nextPinned ? 'pinned' : 'unpinned'} thread ${threadId}`);
}

function resolveThreadSortValue(thread) {
  if (!thread) {
    return 0;
  }
  if (state.threadSortMode === 'created') {
    return Number(thread.createdAt) || Number(thread.startedAt) || Number(thread.updatedAt) || 0;
  }
  return Number(thread.updatedAt) || Number(thread.createdAt) || Number(thread.startedAt) || 0;
}

function getThreadVisualState(thread) {
  if (!thread) {
    return 'idle';
  }

  const runtime = getThreadRuntimeStatus(thread);
  if (isRecoverableStaleThread(thread)) {
    return 'stale';
  }
  if (isRunningThread(runtime)) {
    return 'running';
  }
  if (getLatestApprovalRequest(thread.id)) {
    return 'awaiting_approval';
  }
  if (isAwaitingResponseThread(runtime)) {
    return 'awaiting_response';
  }
  if (isThreadUnread(thread)) {
    return 'unread';
  }
  return 'idle';
}

function formatThreadVisualStateLabel(stateName) {
  switch (stateName) {
    case 'stale':
      return 'Recover needed';
    case 'running':
      return 'Working';
    case 'unread':
      return 'New update';
    case 'awaiting_response':
      return 'Waiting on your reply';
    case 'awaiting_approval':
      return 'Waiting on approval';
    default:
      return 'Idle';
  }
}

function getThreadRuntimeStatus(thread) {
  if (!thread) {
    return null;
  }
  const runtime = getRawThreadRuntimeStatus(thread);
  return reconcileThreadRuntime(thread, runtime);
}

function getRawThreadRuntimeStatus(thread) {
  if (!thread) {
    return null;
  }
  if (thread.id && thread.id === state.selectedThreadId && state.threadStatus) {
    return { ...(thread.status || {}), type: state.threadStatus };
  }
  return thread.status || null;
}

function updateThreadRuntimeStatus(threadId, status, options = {}) {
  if (!threadId || !status?.type) {
    return;
  }

  const { markUnreadOnCompletion = true } = options;
  const existingThread = state.allThreads.find((thread) => thread.id === threadId) || null;
  const previousStatus = getThreadRuntimeStatus(existingThread);
  const normalizedStatus = reconcileThreadRuntime(
    mergeThreadPayload(existingThread, { id: threadId, status }),
    status
  );
  if (isRunningThread(normalizedStatus) || isAwaitingApprovalThread(normalizedStatus) || isAwaitingResponseThread(normalizedStatus)) {
    markThreadOptimisticallyRunning(threadId);
  } else {
    clearThreadOptimisticRunning(threadId);
  }
  const nextUpdatedAt = unixSecondsNow();
  state.allThreads = state.allThreads.map((thread) =>
    thread.id === threadId ? { ...thread, status: normalizedStatus, updatedAt: nextUpdatedAt } : thread
  );

  if (state.selectedThread?.id === threadId) {
    state.selectedThread = {
      ...state.selectedThread,
      status: normalizedStatus,
      updatedAt: nextUpdatedAt,
    };
  }

  prunePendingRemoteRequests(threadId, {
    thread:
      (state.selectedThread?.id === threadId
        ? state.selectedThread
        : state.allThreads.find((thread) => thread.id === threadId)) || null,
    runtime: normalizedStatus,
  });

  if (threadId === state.selectedThreadId) {
    const selectedThread = state.selectedThread || state.allThreads.find((thread) => thread.id === threadId) || null;
    if (selectedThread) {
      markThreadSeen(selectedThread, { persist: false });
    }
  } else if (isRunningThread(normalizedStatus)) {
    delete state.threadUnreadById[threadId];
  } else if (
    markUnreadOnCompletion &&
    isRunningThread(previousStatus) &&
    !isRunningThread(normalizedStatus) &&
    !isAwaitingApprovalThread(normalizedStatus) &&
    !isAwaitingResponseThread(normalizedStatus)
  ) {
    markThreadUnread(threadId, { persist: false });
  }

  syncVisibleThreads();
}

function isRunningThread(thread) {
  const runtime = looksLikeThreadRecord(thread) ? getThreadRuntimeStatus(thread) : thread?.status ? thread.status : thread;
  const status = String(runtime?.type || '').toLowerCase();
  const activeFlags = getNormalizedActiveFlags(runtime);

  if (status === 'active') {
    if (activeFlags.includes('waitingonuserinput') || activeFlags.includes('waitingonapproval')) {
      return false;
    }
    return true;
  }

  return ['waiting', 'pending', 'thinking', 'in_progress', 'inprogress', 'running', 'resuming', 'streaming'].includes(status);
}

function isAwaitingResponseThread(thread) {
  const runtime = looksLikeThreadRecord(thread) ? getThreadRuntimeStatus(thread) : thread?.status ? thread.status : thread;
  return getNormalizedActiveFlags(runtime).includes('waitingonuserinput');
}

function isAwaitingUserInputThread(thread) {
  const runtime = looksLikeThreadRecord(thread) ? getThreadRuntimeStatus(thread) : thread?.status ? thread.status : thread;
  return getNormalizedActiveFlags(runtime).includes('waitingonuserinput');
}

function isAwaitingApprovalThread(thread) {
  const runtime = looksLikeThreadRecord(thread) ? getThreadRuntimeStatus(thread) : thread?.status ? thread.status : thread;
  return getNormalizedActiveFlags(runtime).includes('waitingonapproval');
}

function looksLikeThreadRecord(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      (value.id || value.turns || value.cwd || value.path || value.workspaceChangeStats || value.changeStats)
  );
}

function getNormalizedActiveFlags(runtime) {
  return Array.isArray(runtime?.activeFlags)
    ? runtime.activeFlags.map((flag) => String(flag || '').toLowerCase())
    : [];
}

function getSortedThreadTurns(thread) {
  const turns = Array.isArray(thread?.turns) ? thread.turns.slice() : [];
  turns.sort((left, right) => compareThreadTurns(left, right));
  return turns;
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

function latestTurnForThread(thread) {
  const turns = getSortedThreadTurns(thread);
  return turns.length ? turns[turns.length - 1] : null;
}

function findActiveTurnIdFromThread(thread, runtime = getThreadRuntimeStatus(thread)) {
  if (!thread?.id) {
    return '';
  }

  const latestRequest = getLatestPendingRemoteRequest(thread.id);
  if (latestRequest?.turnId) {
    return String(latestRequest.turnId);
  }

  const turns = getSortedThreadTurns(thread);
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index];
    if (turn?.id && normalizeTurnRuntimeStatus(turn.status) === 'active') {
      return String(turn.id);
    }
  }

  if (state.selectedThreadId === thread.id && state.activeTurnId) {
    const activeTurnId = String(state.activeTurnId);
    if (!turns.length || turns.some((turn) => String(turn?.id || '') === activeTurnId)) {
      return activeTurnId;
    }
  }

  if (
    (isRunningThread(runtime) || isAwaitingApprovalThread(runtime) || isAwaitingResponseThread(runtime)) &&
    turns.length
  ) {
    return String(turns[turns.length - 1]?.id || '');
  }

  return '';
}

function normalizeTurnRuntimeStatus(turnStatus) {
  const raw =
    turnStatus && typeof turnStatus === 'object'
      ? String(turnStatus.type || turnStatus.status || '')
      : String(turnStatus || '');
  const value = raw.toLowerCase();
  if (['active', 'inprogress', 'in_progress', 'running', 'waiting', 'pending', 'thinking', 'streaming'].includes(value)) {
    return 'active';
  }
  if (['completed', 'done', 'interrupted', 'failed', 'cancelled', 'canceled', 'errored', 'error', 'idle'].includes(value)) {
    return 'idle';
  }
  return '';
}

function reconcileThreadRuntime(thread, runtime) {
  const nextRuntime = runtime ? { ...runtime } : {};
  const pendingRequests = thread?.id ? state.pendingRemoteRequestsByThread.get(thread.id) || [] : [];
  let activeFlags = getNormalizedActiveFlags(nextRuntime);
  const latestTurn = latestTurnForThread(thread);
  const latestTurnId = latestTurn?.id ? String(latestTurn.id) : '';
  const runtimeType = String(nextRuntime.type || '').toLowerCase();
  const hasApprovalRequest = pendingRequests.some(
    (request) =>
      isApprovalRequestMethod(request?.method) &&
      (!latestTurnId || !request?.turnId || String(request.turnId) === latestTurnId)
  );
  const hasInputRequest = pendingRequests.some(
    (request) =>
      (request?.method === 'item/tool/requestUserInput' ||
        request?.method === 'mcpServer/elicitation/request') &&
      (!latestTurnId || !request?.turnId || String(request.turnId) === latestTurnId)
  );
  const hasOptimisticRunning =
    Boolean(thread?.id && hasOptimisticRunningTurn(thread.id)) ||
    Boolean(thread?.id === state.selectedThreadId && hasPendingAssistantTurn());

  if (!hasApprovalRequest) {
    activeFlags = activeFlags.filter((flag) => flag !== 'waitingonapproval');
  }
  if (!hasInputRequest) {
    activeFlags = activeFlags.filter((flag) => flag !== 'waitingonuserinput');
  }

  const latestTurnRuntime = normalizeTurnRuntimeStatus(latestTurn?.status);
  if (hasApprovalRequest && !activeFlags.includes('waitingonapproval')) {
    activeFlags.push('waitingonapproval');
  }
  if (hasInputRequest && !activeFlags.includes('waitingonuserinput')) {
    activeFlags.push('waitingonuserinput');
  }

  if (latestTurnRuntime === 'active' || hasOptimisticRunning) {
    nextRuntime.type = 'active';
  } else if (activeFlags.length) {
    nextRuntime.type = 'active';
  } else if (['waiting', 'pending', 'thinking', 'in_progress', 'inprogress', 'running', 'resuming', 'streaming'].includes(runtimeType)) {
    nextRuntime.type = 'active';
  } else if (latestTurnRuntime === 'idle' && !activeFlags.length) {
    nextRuntime.type = 'idle';
  }

  if (activeFlags.length) {
    nextRuntime.activeFlags = activeFlags;
  } else {
    delete nextRuntime.activeFlags;
  }

  return nextRuntime;
}

function isRemoteInteractiveRequest(method) {
  return [
    'item/commandExecution/requestApproval',
    'item/fileChange/requestApproval',
    'item/permissions/requestApproval',
    'item/tool/requestUserInput',
    'item/tool/call',
    'mcpServer/elicitation/request',
  ].includes(String(method || ''));
}

function isApprovalRequestMethod(method) {
  return [
    'item/commandExecution/requestApproval',
    'item/fileChange/requestApproval',
    'item/permissions/requestApproval',
  ].includes(String(method || ''));
}

function requestActiveFlagForMethod(method) {
  switch (String(method || '')) {
    case 'item/commandExecution/requestApproval':
    case 'item/fileChange/requestApproval':
    case 'item/permissions/requestApproval':
      return 'waitingOnApproval';
    case 'item/tool/requestUserInput':
    case 'mcpServer/elicitation/request':
      return 'waitingOnUserInput';
    default:
      return '';
  }
}

function getInteractiveRequestParams(payloadOrRequest) {
  if (payloadOrRequest?.params && typeof payloadOrRequest.params === 'object') {
    return payloadOrRequest.params;
  }
  return payloadOrRequest?.requestParams && typeof payloadOrRequest.requestParams === 'object'
    ? payloadOrRequest.requestParams
    : {};
}

function isPermissionApprovalRequestMethod(method) {
  return String(method || '') === 'item/permissions/requestApproval';
}

function getApprovalRequestKind(request) {
  if (String(request?.method || '') === 'item/fileChange/requestApproval') {
    return 'patch';
  }
  if (isPermissionApprovalRequestMethod(request?.method)) {
    return 'permissions';
  }
  return 'exec';
}

function normalizeCommandPreview(value) {
  if (Array.isArray(value)) {
    const parts = value.map((entry) => String(entry || '').trim()).filter(Boolean);
    return parts.length ? parts.join(' ') : '';
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}

function getApprovalRequestReason(request) {
  const params = getInteractiveRequestParams(request);
  return (
    String(params.approvalReason || params.reason || request?.reason || '').trim() ||
    ''
  );
}

function summarizeApprovalChangeSet(changes) {
  if (!changes || typeof changes !== 'object') {
    return { count: 0, paths: [] };
  }
  const paths = Object.keys(changes)
    .map((path) => String(path || '').trim())
    .filter(Boolean);
  return {
    count: paths.length,
    paths: paths.slice(0, 3),
  };
}

function getApprovalDecisionLabel(decision, request) {
  const kind = getApprovalRequestKind(request);
  const params = getInteractiveRequestParams(request);
  const networkHost = String(params.networkApprovalContext?.host || '').trim();
  const hasNetworkContext = Boolean(networkHost);
  const commandPreview = normalizeCommandPreview(params.command || params.commandPreview || params.argv);

  switch (String(decision || '')) {
    case 'accept':
      if (hasNetworkContext) {
        return 'Allow once';
      }
      return kind === 'patch' ? 'Allow once' : 'Run once';
    case 'acceptForSession':
      if (hasNetworkContext) {
        return 'Allow this chat';
      }
      return kind === 'patch' ? 'Allow this session' : 'Allow this session';
    case 'applyNetworkPolicyAmendment':
      return 'Always allow host';
    case 'acceptWithExecpolicyAmendment':
      return commandPreview ? 'Allow similar commands' : 'Always allow';
    case 'decline':
      return 'Deny';
    default:
      return String(decision || '')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim() || 'Confirm';
  }
}

function normalizeApprovalDecisionEntry(entry) {
  if (typeof entry === 'string') {
    const id = entry.trim();
    return id ? { id, label: '', description: '' } : null;
  }

  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const id = String(entry.id || entry.decision || entry.value || '').trim();
  if (!id) {
    return null;
  }

  const label = String(entry.label || entry.title || entry.value || '').trim();
  const description = String(entry.description || entry.detail || '').trim();
  return { id, label, description };
}

function getApprovalDecisionDescription(decision, request) {
  const kind = getApprovalRequestKind(request);
  const params = getInteractiveRequestParams(request);
  const networkHost = String(params.networkApprovalContext?.host || '').trim();
  const commandPreview = normalizeCommandPreview(params.command || params.commandPreview || params.argv);

  switch (String(decision || '')) {
    case 'accept':
      return networkHost
        ? `Grant access to ${networkHost} for this attempt only.`
        : kind === 'patch'
          ? 'Apply this patch once.'
          : 'Run this command once.';
    case 'acceptForSession':
      return networkHost
        ? `Keep ${networkHost} allowed for this conversation.`
        : 'Stop asking again during this session.';
    case 'applyNetworkPolicyAmendment':
      return networkHost
        ? `Persist an allow rule for ${networkHost}.`
        : 'Save this network allow rule for future runs.';
    case 'acceptWithExecpolicyAmendment':
      return commandPreview
        ? `Allow future commands that start with: ${commandPreview}`
        : 'Persist this command approval rule.';
    default:
      return '';
  }
}

function getApprovalDecisionOptions(request) {
  const available = Array.isArray(request?.availableDecisions)
    ? request.availableDecisions.map((entry) => normalizeApprovalDecisionEntry(entry)).filter(Boolean)
    : [];
  const unique = [];
  const seen = new Set();
  for (const entry of available) {
    if (!entry?.id || seen.has(entry.id)) {
      continue;
    }
    seen.add(entry.id);
    unique.push(entry);
  }
  const acceptanceDecisions = unique.filter((decision) => decision.id !== 'decline');
  const fallback = acceptanceDecisions.length ? acceptanceDecisions : ['accept'];
  return fallback.map((decision, index) => ({
    id: typeof decision === 'string' ? decision : decision.id,
    label:
      (typeof decision === 'string' ? '' : decision.label) ||
      getApprovalDecisionLabel(typeof decision === 'string' ? decision : decision.id, request),
    description:
      (typeof decision === 'string' ? '' : decision.description) ||
      getApprovalDecisionDescription(typeof decision === 'string' ? decision : decision.id, request),
    primary: index === 0,
  }));
}

function getApprovalRequestSummary(request) {
  const params = getInteractiveRequestParams(request);
  const pendingCount = request?.threadId ? getPendingRemoteRequests(request.threadId).length : 0;
  const summary = [];
  const kind = getApprovalRequestKind(request);
  const reason = getApprovalRequestReason(request);
  const networkHost = String(params.networkApprovalContext?.host || '').trim();
  const commandPreview = normalizeCommandPreview(params.command || params.commandPreview || params.argv);
  const cwd = String(params.cwd || '').trim();
  const changeSet = summarizeApprovalChangeSet(params.changes);
  const permissionSummary = summarizePermissionProfile(params.permissions);

  if (reason) {
    summary.push({
      kind: 'text',
      label: 'Reason',
      value: reason,
    });
  } else if (kind === 'permissions') {
    summary.push({
      kind: 'text',
      label: 'Request',
      value: 'Approve additional workspace permissions.',
    });
  } else if (networkHost) {
    summary.push({
      kind: 'text',
      label: 'Request',
      value: `Approve network access to ${networkHost}.`,
    });
  } else if (kind === 'patch') {
    summary.push({
      kind: 'text',
      label: 'Request',
      value: 'Approve these file changes.',
    });
  } else {
    summary.push({
      kind: 'text',
      label: 'Request',
      value: 'Approve this command execution.',
    });
  }

  if (commandPreview) {
    summary.push({
      kind: 'code',
      label: 'Command',
      value: commandPreview,
    });
  }

  if (cwd) {
    summary.push({
      kind: 'path',
      label: 'Path',
      value: cwd,
    });
  }

  if (changeSet.count) {
    summary.push({
      kind: 'list',
      label: changeSet.count === 1 ? 'File' : 'Files',
      value:
        changeSet.paths.join(', ') +
        (changeSet.count > changeSet.paths.length ? ` +${changeSet.count - changeSet.paths.length} more` : ''),
    });
  }

  if (kind === 'permissions' && permissionSummary.length) {
    summary.push(...permissionSummary);
  }

  if (pendingCount > 1) {
    summary.push({
      kind: 'text',
      label: 'Queue',
      value: `${pendingCount} pending approval requests`,
    });
  }

  return summary;
}

function clearApprovalRuntimeState(threadId) {
  if (!threadId) {
    return;
  }

  const thread =
    (state.selectedThread?.id === threadId
      ? state.selectedThread
      : state.allThreads.find((entry) => entry.id === threadId)) || null;
  const runtime = getThreadRuntimeStatus(thread);
  const activeFlags = getNormalizedActiveFlags(runtime).filter((flag) => flag !== 'waitingonapproval');
  const nextStatus = {
    ...(runtime || {}),
    type: activeFlags.length ? 'active' : normalizeTurnRuntimeStatus(latestTurnForThread(thread)?.status) === 'idle' ? 'idle' : 'active',
  };
  if (activeFlags.length) {
    nextStatus.activeFlags = activeFlags;
  } else {
    delete nextStatus.activeFlags;
  }

  updateThreadRuntimeStatus(threadId, nextStatus, { markUnreadOnCompletion: false });
}

function scheduleApprovalRefresh(threadId) {
  if (!threadId || threadId !== state.selectedThreadId) {
    return;
  }

  const refresh = () =>
    refreshCurrentThreadFromServer().catch((error) => appendLog(`refresh after approval failed: ${error.message}`));

  refresh();
  window.setTimeout(refresh, 900);
}

function rememberRemoteInteractiveRequest(payload) {
  const params = payload?.params || {};
  const threadId = params.threadId || params.conversationId || null;
  const requestId = payload?.id;
  const requestKey = requestId == null ? null : String(requestId);
  if (!threadId || !requestKey || !isRemoteInteractiveRequest(payload?.method)) {
    return null;
  }

  const existing = state.pendingRemoteRequestsByThread.get(threadId) || [];
  const nextRequest = {
    id: requestKey,
    rawId: requestId,
    method: payload.method,
    threadId,
    turnId: params.turnId || '',
    itemId: params.itemId || '',
    reason: typeof params.reason === 'string' ? params.reason : '',
    availableDecisions: Array.isArray(params.availableDecisions) ? params.availableDecisions.slice() : [],
    questions: Array.isArray(params.questions) ? params.questions.slice() : [],
    requestParams: params,
    receivedAt: Date.now(),
  };

  const nextRequests = existing.filter((entry) => entry.id !== requestKey);
  nextRequests.push(nextRequest);
  state.pendingRemoteRequestsByThread.set(threadId, nextRequests);
  return nextRequest;
}

function getPendingRemoteRequests(threadId = state.selectedThreadId) {
  if (!threadId) {
    return [];
  }
  prunePendingRemoteRequests(threadId);
  return state.pendingRemoteRequestsByThread.get(threadId) || [];
}

function getLatestPendingRemoteRequest(threadId = state.selectedThreadId) {
  const requests = getPendingRemoteRequests(threadId);
  return requests.length ? requests[requests.length - 1] : null;
}

function getLatestApprovalRequest(threadId = state.selectedThreadId) {
  const requests = getPendingRemoteRequests(threadId);
  for (let index = requests.length - 1; index >= 0; index -= 1) {
    if (isApprovalRequestMethod(requests[index]?.method)) {
      return requests[index];
    }
  }
  return null;
}

function getLatestUserInputRequest(threadId = state.selectedThreadId) {
  const requests = getPendingRemoteRequests(threadId);
  for (let index = requests.length - 1; index >= 0; index -= 1) {
    if (requests[index]?.method === 'item/tool/requestUserInput') {
      return requests[index];
    }
  }
  return null;
}

function getLatestElicitationRequest(threadId = state.selectedThreadId) {
  const requests = getPendingRemoteRequests(threadId);
  for (let index = requests.length - 1; index >= 0; index -= 1) {
    if (requests[index]?.method === 'mcpServer/elicitation/request') {
      return requests[index];
    }
  }
  return null;
}

function isStaleApprovalThread(thread, runtime = getThreadRuntimeStatus(thread)) {
  if (!thread?.id) {
    return false;
  }
  return isAwaitingApprovalThread(runtime) && !getLatestApprovalRequest(thread.id);
}

function removePendingRemoteRequest(threadId, requestId) {
  if (!threadId || !requestId) {
    return;
  }
  const existing = state.pendingRemoteRequestsByThread.get(threadId) || [];
  const nextRequests = existing.filter((entry) => entry.id !== String(requestId));
  if (nextRequests.length) {
    state.pendingRemoteRequestsByThread.set(threadId, nextRequests);
  } else {
    state.pendingRemoteRequestsByThread.delete(threadId);
  }
  clearPendingRequestDrafts(requestId);
}

function clearPendingRemoteRequests(threadId) {
  if (!threadId) {
    return;
  }
  const requests = state.pendingRemoteRequestsByThread.get(threadId) || [];
  if (requests.length) {
    for (const request of requests) {
      clearPendingRequestDrafts(request?.id);
    }
  }
  state.pendingRemoteRequestsByThread.delete(threadId);
}

function prunePendingRemoteRequests(threadId, options = {}) {
  if (!threadId) {
    return [];
  }

  const existing = state.pendingRemoteRequestsByThread.get(threadId) || [];
  if (!existing.length) {
    return [];
  }

  const thread =
    options.thread ||
    (state.selectedThread?.id === threadId
      ? state.selectedThread
      : state.allThreads.find((entry) => entry.id === threadId)) ||
    null;
  const runtime = options.runtime || getThreadRuntimeStatus(thread);
  const latestTurnId = latestTurnIdForThread(thread);
  const keepApproval = isAwaitingApprovalThread(runtime);
  const keepInput = isAwaitingResponseThread(runtime);
  const keepToolCall = normalizeTurnRuntimeStatus(latestTurnForThread(thread)?.status) === 'active';

  const nextRequests = existing.filter((request) => {
    if (!request || !request.id) {
      return false;
    }

    if (isApprovalRequestMethod(request.method) && !keepApproval) {
      return false;
    }

    if (
      (request.method === 'item/tool/requestUserInput' || request.method === 'mcpServer/elicitation/request') &&
      !keepInput
    ) {
      return false;
    }

    if (request.method === 'item/tool/call' && !keepToolCall) {
      return false;
    }

    if (request.turnId && latestTurnId && request.turnId !== latestTurnId) {
      return false;
    }

    return true;
  });

  if (nextRequests.length) {
    state.pendingRemoteRequestsByThread.set(threadId, nextRequests);
  } else {
    state.pendingRemoteRequestsByThread.delete(threadId);
  }

  return nextRequests;
}

function clearPendingRequestDrafts(requestId) {
  if (!requestId) {
    return;
  }
  if (Object.prototype.hasOwnProperty.call(state.userInputDraftsByRequestId, requestId)) {
    const nextDrafts = { ...state.userInputDraftsByRequestId };
    delete nextDrafts[requestId];
    state.userInputDraftsByRequestId = nextDrafts;
  }
  if (Object.prototype.hasOwnProperty.call(state.elicitationDraftsByRequestId, requestId)) {
    const nextDrafts = { ...state.elicitationDraftsByRequestId };
    delete nextDrafts[requestId];
    state.elicitationDraftsByRequestId = nextDrafts;
  }
}

function latestTurnIdForThread(thread) {
  return latestTurnForThread(thread)?.id || '';
}

function latestTurnStartedAtMs(thread) {
  const latestTurn = latestTurnForThread(thread);
  if (!latestTurn) {
    return 0;
  }

  const startedAt = Number(latestTurn.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0) {
    return startedAt > 10_000_000_000 ? startedAt : startedAt * 1000;
  }

  return threadTurnIdSortKey(latestTurn.id);
}

function getRecoverableStaleTurnId(thread = state.selectedThread) {
  if (!thread?.id) {
    return '';
  }

  const latestTurn = latestTurnForThread(thread);
  if (!latestTurn?.id) {
    return '';
  }

  const runtime = getThreadRuntimeStatus(thread);
  const latestTurnRuntime = normalizeTurnRuntimeStatus(latestTurn.status);
  const hasLiveRequest = Boolean(getLatestPendingRemoteRequest(thread.id));
  const hasActiveTurnId = Boolean(state.activeTurnId && state.selectedThreadId === thread.id);
  const startedAtMs = latestTurnStartedAtMs(thread);
  const ageMs = startedAtMs > 0 ? Date.now() - startedAtMs : Number.POSITIVE_INFINITY;

  if (latestTurnRuntime !== 'active') {
    return '';
  }
  if (hasLiveRequest || hasActiveTurnId) {
    return '';
  }
  if (isAwaitingApprovalThread(runtime) || isAwaitingResponseThread(runtime)) {
    return '';
  }
  if (ageMs < 30_000) {
    return '';
  }

  return String(latestTurn.id);
}

function isRecoverableStaleThread(thread = state.selectedThread) {
  return Boolean(getRecoverableStaleTurnId(thread));
}

async function recoverSelectedThreadForSend() {
  const staleTurnId = getRecoverableStaleTurnId(state.selectedThread);
  if (!staleTurnId || !state.selectedThreadId) {
    return false;
  }

  appendLog(`settling stale turn ${staleTurnId} before sending`);
  await sendRequest('turn/interrupt', {
    threadId: state.selectedThreadId,
    turnId: staleTurnId,
  });
  await refreshCurrentThreadFromServer();
  return true;
}

async function recoverSelectedThreadState() {
  if (!state.selectedThreadId) {
    appendLog('select a thread first');
    return false;
  }

  const staleTurnId = getRecoverableStaleTurnId(state.selectedThread);
  if (!staleTurnId) {
    appendLog('thread state already looks healthy');
    return false;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'recover-thread-start');
  try {
    appendLog(`recovering stale turn ${staleTurnId}`);
    await sendRequest('turn/interrupt', {
      threadId: state.selectedThreadId,
      turnId: staleTurnId,
    });
    await refreshCurrentThreadFromServer();
    appendLog(`recovered thread state (${staleTurnId})`);
    return true;
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'recover-thread-finish');
  }
}

function getInterruptTurnId() {
  const latestRequest = getLatestPendingRemoteRequest();
  if (latestRequest?.turnId) {
    return latestRequest.turnId;
  }
  if (state.activeTurnId) {
    return state.activeTurnId;
  }
  const turns = Array.isArray(state.selectedThread?.turns) ? state.selectedThread.turns : [];
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index];
    if (String(turn?.status || '').toLowerCase() === 'inprogress' && turn?.id) {
      return turn.id;
    }
  }
  return latestTurnIdForThread(state.selectedThread);
}

function shouldIgnoreInterruptError(error) {
  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('no active turn') ||
    message.includes('already ended') ||
    message.includes('turninactive') ||
    message.includes('cannot interrupt') ||
    message.includes('waiting on approval')
  );
}

async function respondToRemoteRequest(request, result) {
  if (!request?.id || !state.remoteSessionId) {
    throw new Error('missing pending remote request');
  }

  const response = {
    requestId: request.rawId ?? request.id,
    result,
  };
  await postToCurrentRemoteSession('/response', response, {
    recoveryReason: `remote session expired while replying to ${request.method}`,
    threadId: request.threadId,
  });
  removePendingRemoteRequest(request.threadId, request.id);
}

async function handleApprovalDecision(decision) {
  const request = getLatestApprovalRequest();
  if (!request) {
    appendLog('no pending approval request for this thread');
    return;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'approval-decision-start');
  try {
    await respondToRemoteRequest(request, { decision });
    appendLog(`sent ${decision} for ${request.method} (${request.id})`);
    clearApprovalRuntimeState(request.threadId);
    refreshCurrentThreadPreviewFromServer().catch((error) =>
      appendLog(`preview refresh after approval failed: ${error.message}`)
    );
    scheduleApprovalRefresh(request.threadId);
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'approval-decision-finish');
  }
}

function cloneValue(value) {
  if (value == null || typeof value !== 'object') {
    return value;
  }
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
}

function getRequestedPermissionProfile(request) {
  const params = getInteractiveRequestParams(request);
  if (!isPlainObject(params.permissions)) {
    return {};
  }
  const profile = cloneValue(params.permissions);
  if (!profile.fileSystem && profile.file_system) {
    profile.fileSystem = profile.file_system;
    delete profile.file_system;
  }
  return profile;
}

function normalizePermissionPathList(paths) {
  return Array.isArray(paths)
    ? paths.map((entry) => String(entry || '').trim()).filter(Boolean)
    : [];
}

function summarizePermissionProfile(profile) {
  if (!isPlainObject(profile)) {
    return [];
  }

  const summary = [];
  const fileSystem = isPlainObject(profile.fileSystem) ? profile.fileSystem : profile.file_system;
  const network = isPlainObject(profile.network) ? profile.network : null;
  const macos = isPlainObject(profile.macos) ? profile.macos : null;
  const networkEnabled = network?.enabled;
  if (networkEnabled === true) {
    summary.push({
      kind: 'text',
      label: 'Network',
      value: 'Additional network access',
    });
  }

  const readPaths = normalizePermissionPathList(fileSystem?.read);
  if (readPaths.length) {
    summary.push({
      kind: 'path',
      label: 'Read',
      value: `${readPaths[0]}${readPaths.length > 1 ? ` +${readPaths.length - 1} more` : ''}`,
    });
  }

  const writePaths = normalizePermissionPathList(fileSystem?.write);
  if (writePaths.length) {
    summary.push({
      kind: 'path',
      label: 'Write',
      value: `${writePaths[0]}${writePaths.length > 1 ? ` +${writePaths.length - 1} more` : ''}`,
    });
  }

  if (isPlainObject(macos)) {
    const macosParts = [];
    if (macos.accessibility) {
      macosParts.push('Accessibility');
    }
    if (macos.calendar) {
      macosParts.push('Calendar');
    }
    if (macos.preferences && macos.preferences !== 'none') {
      macosParts.push(`Preferences (${String(macos.preferences).replace(/_/g, ' ')})`);
    }
    if (macos.automations) {
      macosParts.push('Automation');
    }
    if (macosParts.length) {
      summary.push({
        kind: 'text',
        label: 'macOS',
        value: macosParts.join(', '),
      });
    }
  }

  return summary;
}

async function handlePermissionApproval(scope = 'turn') {
  const request = getLatestApprovalRequest();
  if (!request || !isPermissionApprovalRequestMethod(request.method)) {
    appendLog('no pending permission request for this thread');
    return;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'permission-approval-start');
  try {
    await respondToRemoteRequest(request, {
      permissions: getRequestedPermissionProfile(request),
      scope,
    });
    appendLog(`granted permissions for ${scope} (${request.id})`);
    clearApprovalRuntimeState(request.threadId);
    refreshCurrentThreadPreviewFromServer().catch((error) =>
      appendLog(`preview refresh after permission approval failed: ${error.message}`)
    );
    scheduleApprovalRefresh(request.threadId);
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'permission-approval-finish');
  }
}

async function handlePermissionDeny() {
  const request = getLatestApprovalRequest();
  if (!request || !isPermissionApprovalRequestMethod(request.method)) {
    appendLog('no pending permission request for this thread');
    return;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'permission-deny-start');
  try {
    await respondToRemoteRequest(request, {
      permissions: {},
      scope: 'turn',
    });
    appendLog(`denied permission request (${request.id})`);
    clearApprovalRuntimeState(request.threadId);
    refreshCurrentThreadPreviewFromServer().catch((error) =>
      appendLog(`preview refresh after permission denial failed: ${error.message}`)
    );
    scheduleApprovalRefresh(request.threadId);
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'permission-deny-finish');
  }
}

function normalizeUserInputAnswers(answers) {
  if (!Array.isArray(answers)) {
    return [];
  }
  const unique = [];
  const seen = new Set();
  for (const value of answers) {
    const normalized = String(value || '').trim();
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    unique.push(normalized);
  }
  return unique;
}

function getUserInputDraft(requestId) {
  if (!requestId) {
    return {};
  }
  return isPlainObject(state.userInputDraftsByRequestId[requestId])
    ? state.userInputDraftsByRequestId[requestId]
    : {};
}

function getUserInputDraftAnswers(request, question) {
  const draft = getUserInputDraft(request?.id);
  return normalizeUserInputAnswers(draft[question?.id]);
}

function setUserInputDraftAnswers(requestId, questionId, answers) {
  if (!requestId || !questionId) {
    return;
  }
  const nextDrafts = { ...state.userInputDraftsByRequestId };
  const requestDraft = isPlainObject(nextDrafts[requestId]) ? { ...nextDrafts[requestId] } : {};
  requestDraft[questionId] = normalizeUserInputAnswers(answers);
  nextDrafts[requestId] = requestDraft;
  state.userInputDraftsByRequestId = nextDrafts;
}

function optionLabelsForQuestion(question) {
  return Array.isArray(question?.options)
    ? question.options.map((option) => String(option?.label || '').trim()).filter(Boolean)
    : [];
}

function selectedOptionLabel(question, answers) {
  const labels = optionLabelsForQuestion(question);
  return normalizeUserInputAnswers(answers).find((value) => labels.includes(value)) || '';
}

function selectedOtherAnswer(question, answers) {
  const labels = new Set(optionLabelsForQuestion(question));
  return normalizeUserInputAnswers(answers).find((value) => !labels.has(value)) || '';
}

function isUserInputQuestionAnswered(question, answers) {
  return normalizeUserInputAnswers(answers).length > 0;
}

function isUserInputRequestComplete(request) {
  if (!request?.questions?.length) {
    return false;
  }
  return request.questions.every((question) => isUserInputQuestionAnswered(question, getUserInputDraftAnswers(request, question)));
}

function buildUserInputResponsePayload(request) {
  const answers = {};
  for (const question of request?.questions || []) {
    const responseAnswers = getUserInputDraftAnswers(request, question);
    if (!responseAnswers.length) {
      continue;
    }
    answers[question.id] = { answers: responseAnswers };
  }
  return { answers };
}

function clearUserInputDraft(requestId) {
  if (!requestId || !Object.prototype.hasOwnProperty.call(state.userInputDraftsByRequestId, requestId)) {
    return;
  }
  const nextDrafts = { ...state.userInputDraftsByRequestId };
  delete nextDrafts[requestId];
  state.userInputDraftsByRequestId = nextDrafts;
}

function getElicitationPayload(request) {
  const params = getInteractiveRequestParams(request);
  return isPlainObject(params.request) ? params.request : params;
}

function getElicitationRequestSchema(request) {
  const payload = getElicitationPayload(request);
  const schema = payload.requestedSchema || payload.requested_schema || null;
  return isPlainObject(schema) ? schema : null;
}

function getElicitationRequestMode(request) {
  const payload = getElicitationPayload(request);
  const explicitMode = String(payload?.mode || '').toLowerCase();
  if (explicitMode) {
    return explicitMode;
  }
  if (typeof payload?.url === 'string' && payload.url.trim()) {
    return 'url';
  }
  if (getElicitationRequestSchema(request)) {
    return 'form';
  }
  return '';
}

function getElicitationDraft(requestId) {
  if (!requestId) {
    return {};
  }
  return isPlainObject(state.elicitationDraftsByRequestId[requestId])
    ? state.elicitationDraftsByRequestId[requestId]
    : {};
}

function setElicitationDraftValue(requestId, fieldName, value) {
  if (!requestId || !fieldName) {
    return;
  }
  const nextDrafts = { ...state.elicitationDraftsByRequestId };
  const requestDraft = isPlainObject(nextDrafts[requestId]) ? { ...nextDrafts[requestId] } : {};
  requestDraft[fieldName] = value;
  nextDrafts[requestId] = requestDraft;
  state.elicitationDraftsByRequestId = nextDrafts;
}

function clearElicitationDraft(requestId) {
  if (!requestId || !Object.prototype.hasOwnProperty.call(state.elicitationDraftsByRequestId, requestId)) {
    return;
  }
  const nextDrafts = { ...state.elicitationDraftsByRequestId };
  delete nextDrafts[requestId];
  state.elicitationDraftsByRequestId = nextDrafts;
}

function getElicitationFieldDefinitions(schema) {
  const properties = isPlainObject(schema?.properties) ? schema.properties : {};
  const required = new Set(Array.isArray(schema?.required) ? schema.required.map((entry) => String(entry || '')) : []);
  return Object.entries(properties)
    .map(([name, definition]) => normalizeElicitationFieldDefinition(name, definition, required.has(name)))
    .filter(Boolean);
}

function normalizeElicitationFieldDefinition(name, schema, required) {
  if (!name || !isPlainObject(schema)) {
    return null;
  }

  const title = String(schema.title || name).trim() || name;
  const description = String(schema.description || '').trim();
  const type = String(schema.type || '').toLowerCase();

  if (Array.isArray(schema.enum) && schema.enum.length) {
    return {
      name,
      title,
      description,
      required,
      kind: 'select',
      options: schema.enum.map((entry) => String(entry || '')).filter(Boolean),
      defaultValue: schema.default == null ? '' : String(schema.default),
    };
  }

  if (type === 'array' && Array.isArray(schema.items?.enum) && schema.items.enum.length) {
    return {
      name,
      title,
      description,
      required,
      kind: 'multiselect',
      options: schema.items.enum.map((entry) => String(entry || '')).filter(Boolean),
      defaultValue: Array.isArray(schema.default) ? schema.default.map((entry) => String(entry || '')) : [],
    };
  }

  if (type === 'boolean') {
    return {
      name,
      title,
      description,
      required,
      kind: 'boolean',
      defaultValue: Boolean(schema.default),
    };
  }

  if (type === 'number' || type === 'integer') {
    return {
      name,
      title,
      description,
      required,
      kind: 'number',
      integer: type === 'integer',
      minimum: Number.isFinite(Number(schema.minimum)) ? Number(schema.minimum) : null,
      maximum: Number.isFinite(Number(schema.maximum)) ? Number(schema.maximum) : null,
      defaultValue:
        schema.default == null || Number.isNaN(Number(schema.default)) ? '' : String(schema.default),
    };
  }

  if (type === 'string') {
    return {
      name,
      title,
      description,
      required,
      kind: 'text',
      format: String(schema.format || '').toLowerCase(),
      defaultValue: schema.default == null ? '' : String(schema.default),
    };
  }

  return {
    name,
    title,
    description,
    required,
    kind: 'json',
    defaultValue: schema.default == null ? '' : JSON.stringify(schema.default, null, 2),
  };
}

function getElicitationDraftValue(request, field) {
  const draft = getElicitationDraft(request?.id);
  if (Object.prototype.hasOwnProperty.call(draft, field.name)) {
    return draft[field.name];
  }
  return field.defaultValue;
}

function buildElicitationFormContent(request) {
  const schema = getElicitationRequestSchema(request);
  const fields = getElicitationFieldDefinitions(schema);
  if (!fields.length) {
    return null;
  }

  const content = {};
  for (const field of fields) {
    const value = getElicitationDraftValue(request, field);
    switch (field.kind) {
      case 'multiselect':
        {
          const selected = Array.isArray(value) ? value.map((entry) => String(entry || '')).filter(Boolean) : [];
          if (selected.length || field.required) {
            content[field.name] = selected;
          }
        }
        break;
      case 'boolean':
        content[field.name] = Boolean(value);
        break;
      case 'number':
        if (String(value || '').trim() || field.required) {
          const numericValue = Number(value);
          content[field.name] = field.integer ? Math.trunc(numericValue) : numericValue;
        }
        break;
      case 'json':
        if (String(value || '').trim()) {
          content[field.name] = JSON.parse(String(value || ''));
        } else if (field.required) {
          content[field.name] = null;
        }
        break;
      default:
        if (String(value || '').trim() || field.required) {
          content[field.name] = String(value || '').trim();
        }
        break;
    }
  }
  return content;
}

function validateElicitationFieldValue(field, value) {
  switch (field.kind) {
    case 'multiselect':
      return !field.required || (Array.isArray(value) && value.some((entry) => String(entry || '').trim()));
    case 'boolean':
      return true;
    case 'number':
      if (!field.required && String(value || '').trim() === '') {
        return true;
      }
      if (String(value || '').trim() === '') {
        return false;
      }
      return Number.isFinite(Number(value));
    case 'json':
      if (!field.required && String(value || '').trim() === '') {
        return true;
      }
      try {
        JSON.parse(String(value || ''));
        return true;
      } catch {
        return false;
      }
    default:
      return !field.required || Boolean(String(value || '').trim());
  }
}

function isElicitationRequestComplete(request) {
  if (getElicitationRequestMode(request) !== 'form') {
    return true;
  }
  const schema = getElicitationRequestSchema(request);
  const fields = getElicitationFieldDefinitions(schema);
  return fields.every((field) => validateElicitationFieldValue(field, getElicitationDraftValue(request, field)));
}

function buildElicitationResponsePayload(request, action = 'accept') {
  const payload = {
    action,
    content: null,
    _meta: null,
  };
  if (action !== 'accept') {
    return payload;
  }
  if (getElicitationRequestMode(request) === 'form') {
    payload.content = buildElicitationFormContent(request);
  }
  return payload;
}

function elicitationActionLabel(action) {
  switch (String(action || '')) {
    case 'accept':
      return 'accepted';
    case 'decline':
      return 'declined';
    case 'cancel':
      return 'cancelled';
    default:
      return String(action || 'updated');
  }
}

async function handleElicitationResponse(action = 'accept') {
  const request = getLatestElicitationRequest();
  if (!request) {
    appendLog('no pending elicitation request for this thread');
    return;
  }
  if (action === 'accept' && !isElicitationRequestComplete(request)) {
    appendLog('finish the required elicitation fields before submitting');
    return;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'elicitation-submit-start');
  try {
    await respondToRemoteRequest(request, buildElicitationResponsePayload(request, action));
    appendLog(`${elicitationActionLabel(action)} elicitation request (${request.id})`);
    clearElicitationDraft(request.id);
    clearUserInputRuntimeState(request.threadId);
    refreshCurrentThreadPreviewFromServer().catch((error) =>
      appendLog(`preview refresh after elicitation failed: ${error.message}`)
    );
    scheduleSelectedThreadRefresh({ delay: 80 });
    scheduleSelectedThreadRefresh({ delay: 420 });
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'elicitation-submit-finish');
  }
}

function clearUserInputRuntimeState(threadId) {
  if (!threadId) {
    return;
  }
  const thread =
    (state.selectedThread?.id === threadId
      ? state.selectedThread
      : state.allThreads.find((entry) => entry.id === threadId)) || null;
  const runtime = getThreadRuntimeStatus(thread);
  const activeFlags = getNormalizedActiveFlags(runtime).filter((flag) => flag !== 'waitingonuserinput');
  const latestTurnRuntime = normalizeTurnRuntimeStatus(latestTurnForThread(thread)?.status);
  const nextStatus = {
    ...(runtime || {}),
    type: activeFlags.length ? 'active' : latestTurnRuntime === 'idle' ? 'idle' : 'active',
  };
  if (activeFlags.length) {
    nextStatus.activeFlags = activeFlags;
  } else {
    delete nextStatus.activeFlags;
  }
  updateThreadRuntimeStatus(threadId, nextStatus, { markUnreadOnCompletion: false });
}

async function handleUserInputSubmit() {
  const request = getLatestUserInputRequest();
  if (!request) {
    appendLog('no pending input request for this thread');
    return;
  }
  if (!isUserInputRequestComplete(request)) {
    appendLog('answer all required prompts before submitting');
    return;
  }

  state.threadActionBusy = true;
  render(threadAndTranscriptRenderDirtyFlags, 'user-input-submit-start');
  try {
    await respondToRemoteRequest(request, buildUserInputResponsePayload(request));
    appendLog(`submitted input for ${request.method} (${request.id})`);
    clearUserInputDraft(request.id);
    clearUserInputRuntimeState(request.threadId);
    refreshCurrentThreadPreviewFromServer().catch((error) =>
      appendLog(`preview refresh after input failed: ${error.message}`)
    );
    scheduleSelectedThreadRefresh({ delay: 80 });
    scheduleSelectedThreadRefresh({ delay: 420 });
  } finally {
    state.threadActionBusy = false;
    render(threadAndTranscriptRenderDirtyFlags, 'user-input-submit-finish');
  }
}

function getThreadRecordById(threadId) {
  if (!threadId) {
    return null;
  }
  if (state.selectedThread?.id === threadId) {
    return state.selectedThread;
  }
  return (
    state.threadCache.get(threadId) ||
    state.allThreads.find((thread) => thread.id === threadId) ||
    null
  );
}

function getLatestCommandExecutionItem(thread) {
  const turns = getSortedThreadTurns(thread).slice().reverse();
  for (const turn of turns) {
    const items = Array.isArray(turn?.items) ? turn.items.slice().reverse() : [];
    for (const item of items) {
      if (String(item?.type || '') !== 'commandExecution') {
        continue;
      }
      const output =
        String(item.rawOutput || item.aggregatedOutput || item.output || '').trim();
      const command =
        (Array.isArray(item.commandActions) ? item.commandActions[0]?.command || item.commandActions[0]?.cmd : '') ||
        item.command ||
        '';
      if (command || output) {
        return {
          command: String(command || '').trim(),
          output,
          cwd: String(item.cwd || thread?.cwd || thread?.path || '').trim(),
        };
      }
    }
  }
  return null;
}

function buildDynamicToolCallTextResult(text, success = true) {
  return {
    success,
    contentItems: [
      {
        type: 'inputText',
        text: String(text || '').trim(),
      },
    ],
  };
}

function buildThreadTerminalToolResult(request) {
  const thread = getThreadRecordById(request?.threadId);
  if (!thread) {
    return buildDynamicToolCallTextResult('The requested thread is not loaded in remote web right now.', false);
  }

  const latestCommand = getLatestCommandExecutionItem(thread);
  if (!latestCommand) {
    return buildDynamicToolCallTextResult('No recent terminal output is available for this thread in remote web.', true);
  }

  const lines = [];
  if (thread.name) {
    lines.push(`Thread: ${thread.name}`);
  }
  if (latestCommand.cwd) {
    lines.push(`Working directory: ${latestCommand.cwd}`);
  }
  if (latestCommand.command) {
    lines.push(`Latest command: ${latestCommand.command}`);
  }
  if (latestCommand.output) {
    lines.push('', 'Recent terminal output:', tailActivityOutput(latestCommand.output, { maxChars: 4000, maxLines: 18 }));
  }
  return buildDynamicToolCallTextResult(lines.join('\n').trim(), true);
}

function getDynamicToolCallArgumentError(tool, args) {
  if (tool !== 'read_thread_terminal') {
    return null;
  }
  if (args == null) {
    return null;
  }
  if (Array.isArray(args) && args.length === 0) {
    return null;
  }
  if (isPlainObject(args) && Object.keys(args).length === 0) {
    return null;
  }
  return 'read_thread_terminal takes no arguments.';
}

async function handleDynamicToolCallRequest(request) {
  if (!request || request.method !== 'item/tool/call') {
    return false;
  }

  const params = getInteractiveRequestParams(request);
  const tool = String(params.tool || '').trim();
  const argumentError = getDynamicToolCallArgumentError(tool, params.arguments);
  let result;
  if (argumentError) {
    result = buildDynamicToolCallTextResult(argumentError, false);
  } else if (tool === 'read_thread_terminal') {
    result = buildThreadTerminalToolResult(request);
  } else {
    result = buildDynamicToolCallTextResult(`Unsupported dynamic tool: ${tool || 'unknown tool'}`, false);
  }

  await respondToRemoteRequest(request, result);
  appendLog(`handled dynamic tool call ${tool || 'unknown tool'} (${request.id})`);
  render();
  return true;
}

async function interruptSelectedThread() {
  if (!state.selectedThreadId) {
    appendLog('select a thread first');
    return;
  }

  state.threadActionBusy = true;
  render();

  try {
    const pendingRequests = getPendingRemoteRequests(state.selectedThreadId);
    for (const request of pendingRequests) {
      if (isApprovalRequestMethod(request.method)) {
        if (isPermissionApprovalRequestMethod(request.method)) {
          await respondToRemoteRequest(request, { permissions: {}, scope: 'turn' });
          appendLog(`denied pending permission request ${request.id} before interrupt`);
        } else {
          await respondToRemoteRequest(request, { decision: 'decline' });
          appendLog(`declined pending approval ${request.id} before interrupt`);
        }
        continue;
      }
      if (request.method === 'mcpServer/elicitation/request') {
        await respondToRemoteRequest(request, { action: 'cancel', content: null, _meta: null });
        appendLog(`cancelled pending elicitation ${request.id} before interrupt`);
        continue;
      }
      if (request.method === 'item/tool/call') {
        await respondToRemoteRequest(
          request,
          buildDynamicToolCallTextResult('Dynamic tool call cancelled because the turn was interrupted.', false)
        );
        appendLog(`cancelled pending tool call ${request.id} before interrupt`);
      }
    }

    const turnId = getInterruptTurnId();
    if (!turnId) {
      appendLog('interrupt skipped: no active turn id');
      return;
    }

    try {
      await sendRequest('turn/interrupt', {
        threadId: state.selectedThreadId,
        turnId,
      });
      appendLog(`sent turn/interrupt (${turnId})`);
      updateThreadRuntimeStatus(
        state.selectedThreadId,
        {
          type: 'idle',
        },
        { markUnreadOnCompletion: false }
      );
      clearPendingRemoteRequests(state.selectedThreadId);
      refreshCurrentThreadPreviewFromServer().catch((error) =>
        appendLog(`preview refresh after interrupt failed: ${error.message}`)
      );
    } catch (error) {
      if (!shouldIgnoreInterruptError(error)) {
        throw error;
      }
      appendLog(`interrupt settled without live turn: ${error.message}`);
    }

    refreshCurrentThreadFromServer().catch((error) => appendLog(`refresh after interrupt failed: ${error.message}`));
  } finally {
    state.threadActionBusy = false;
    render();
  }
}

function renderThreadActionBar() {
  const container = els['thread-action-bar'];
  if (!container) {
    return;
  }

  container.innerHTML = '';
  container.className = 'thread-action-bar hidden';
  container.removeAttribute('data-tone');

  if (!state.remoteSessionId || !state.selectedThreadId) {
    return;
  }

  const runtime = getThreadRuntimeStatus(state.selectedThread);
  const approvalRequest = getLatestApprovalRequest();
  const userInputRequest = getLatestUserInputRequest();
  const elicitationRequest = getLatestElicitationRequest();
  const staleApproval = isStaleApprovalThread(state.selectedThread, runtime);
  const staleTurn = isRecoverableStaleThread(state.selectedThread);
  const staleTurnId = staleTurn ? getRecoverableStaleTurnId(state.selectedThread) : '';
  const awaitingApproval = Boolean(approvalRequest);
  const awaitingUserInput = Boolean(userInputRequest);
  const awaitingElicitation = Boolean(elicitationRequest);
  const awaitingResponse = isAwaitingResponseThread(runtime);
  const latestRequest =
    awaitingApproval || awaitingUserInput || awaitingElicitation || awaitingResponse || isRunningThread(runtime)
      ? getLatestPendingRemoteRequest()
      : null;
  const showInterrupt = Boolean(
    latestRequest || isRunningThread(runtime) || awaitingApproval || awaitingUserInput || awaitingElicitation || awaitingResponse
  );
  const showComposerActionBar = Boolean(
    awaitingApproval || awaitingUserInput || awaitingElicitation || awaitingResponse || staleApproval || staleTurn
  );

  if (!showComposerActionBar) {
    return;
  }

  const copy = document.createElement('div');
  copy.className = 'thread-action-copy';

  const title = document.createElement('div');
  title.className = 'thread-action-title';

  const subtitle = document.createElement('div');
  subtitle.className = 'thread-action-subtitle';

  if (awaitingApproval) {
    container.dataset.tone = 'approval';
    title.textContent = 'Approval required';
    if (approvalRequest) {
      const summary = getApprovalRequestSummary(approvalRequest);
      subtitle.textContent =
        summary[0]?.value || 'The desktop thread is waiting for approval.';
      copy.appendChild(title);
      copy.appendChild(subtitle);
      if (summary.length > 1) {
        const detailList = document.createElement('div');
        detailList.className = 'thread-action-details';
        for (const entry of summary.slice(1)) {
          const row = document.createElement('div');
          row.className = 'thread-action-detail';

          const label = document.createElement('span');
          label.className = 'thread-action-detail-label';
          label.textContent = entry.label;

          const value = document.createElement('span');
          value.className = `thread-action-detail-value${entry.kind === 'code' ? ' is-code' : ''}${
            entry.kind === 'path' ? ' is-path' : ''
          }`;
          value.textContent = entry.value;

          row.appendChild(label);
          row.appendChild(value);
          detailList.appendChild(row);
        }
        copy.appendChild(detailList);
      }
    }
  } else if (awaitingUserInput) {
    container.dataset.tone = 'running';
    title.textContent = 'Input required';
    subtitle.textContent = 'Answer these prompts to let the current turn continue.';
    copy.appendChild(title);
    copy.appendChild(subtitle);
  } else if (awaitingElicitation) {
    const payload = getElicitationPayload(elicitationRequest);
    container.dataset.tone = 'running';
    title.textContent = 'MCP input required';
    subtitle.textContent =
      String(payload.message || '').trim() || 'Provide the requested MCP input to continue the current turn.';
    copy.appendChild(title);
    copy.appendChild(subtitle);
  } else if (staleApproval) {
    container.dataset.tone = 'approval';
    title.textContent = 'Approval state is stale';
    subtitle.textContent =
      'This thread still looks blocked, but there is no live approval request to answer. Refresh or clear the stale state instead of interrupting.';
    copy.appendChild(title);
    copy.appendChild(subtitle);
  } else if (staleTurn) {
    container.dataset.tone = 'stale';
    title.textContent = 'Thread state needs recovery';
    subtitle.textContent = staleTurnId
      ? `Latest turn ${staleTurnId.slice(0, 8)} still looks active even though no live work is attached. Recover it before sending more messages.`
      : 'This thread still looks active even though no live work is attached. Recover it before sending more messages.';
    copy.appendChild(title);
    copy.appendChild(subtitle);
  } else {
    container.dataset.tone = 'running';
    title.textContent = awaitingResponse ? 'Waiting for input' : 'Thread in progress';
    subtitle.textContent = awaitingResponse
      ? 'This turn is paused on a desktop-side input request. You can interrupt it here.'
      : 'Interrupt the current turn here.';
    copy.appendChild(title);
    copy.appendChild(subtitle);
  }

  container.appendChild(copy);

  if (userInputRequest) {
    const requestForm = renderUserInputRequestForm(userInputRequest);
    if (requestForm) {
      container.appendChild(requestForm);
    }
  }

  if (elicitationRequest) {
    const requestForm = renderElicitationRequestForm(elicitationRequest);
    if (requestForm) {
      container.appendChild(requestForm);
    }
  }

  const actions = document.createElement('div');
  actions.className = 'thread-action-buttons';

  if (approvalRequest) {
    if (isPermissionApprovalRequestMethod(approvalRequest.method)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thread-action-button primary';
      button.textContent = 'Allow this turn';
      button.disabled = state.threadActionBusy;
      button.addEventListener('click', () => {
        handlePermissionApproval('turn').catch((error) =>
          appendLog(`permission approval failed: ${error.message}`)
        );
      });
      actions.appendChild(button);

      const sessionButton = document.createElement('button');
      sessionButton.type = 'button';
      sessionButton.className = 'thread-action-button';
      sessionButton.textContent = 'Allow this session';
      sessionButton.disabled = state.threadActionBusy;
      sessionButton.addEventListener('click', () => {
        handlePermissionApproval('session').catch((error) =>
          appendLog(`permission session approval failed: ${error.message}`)
        );
      });
      actions.appendChild(sessionButton);

      const rejectButton = document.createElement('button');
      rejectButton.type = 'button';
      rejectButton.className = 'thread-action-button';
      rejectButton.textContent = 'Deny';
      rejectButton.disabled = state.threadActionBusy;
      rejectButton.addEventListener('click', () => {
        handlePermissionDeny().catch((error) => appendLog(`permission denial failed: ${error.message}`));
      });
      actions.appendChild(rejectButton);
    } else {
      const decisionOptions = getApprovalDecisionOptions(approvalRequest);
      for (const option of decisionOptions) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `thread-action-button${option.primary ? ' primary' : ''}`;
        button.textContent = option.label;
        button.disabled = state.threadActionBusy;
        if (option.description) {
          button.title = option.description;
        }
        button.addEventListener('click', () => {
          handleApprovalDecision(option.id).catch((error) =>
            appendLog(`${option.id} failed: ${error.message}`)
          );
        });
        actions.appendChild(button);
      }

      const rejectButton = document.createElement('button');
      rejectButton.type = 'button';
      rejectButton.className = 'thread-action-button';
      rejectButton.textContent = 'Deny';
      rejectButton.disabled = state.threadActionBusy;
      rejectButton.addEventListener('click', () => {
        handleApprovalDecision('decline').catch((error) => appendLog(`reject failed: ${error.message}`));
      });
      actions.appendChild(rejectButton);
    }
  }

  if (userInputRequest) {
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'thread-action-button';
    clearButton.textContent = 'Clear answers';
    clearButton.disabled = state.threadActionBusy;
    clearButton.addEventListener('click', () => {
      clearUserInputDraft(userInputRequest.id);
      render();
    });
    actions.appendChild(clearButton);

    const submitButton = document.createElement('button');
    submitButton.type = 'button';
    submitButton.className = 'thread-action-button primary';
    submitButton.textContent = 'Submit answers';
    submitButton.disabled = state.threadActionBusy;
    submitButton.addEventListener('click', () => {
      handleUserInputSubmit().catch((error) => appendLog(`submit input failed: ${error.message}`));
    });
    actions.appendChild(submitButton);
  }

  if (elicitationRequest) {
    const payload = getElicitationPayload(elicitationRequest);

    if (getElicitationRequestMode(elicitationRequest) === 'url' && typeof payload.url === 'string' && payload.url.trim()) {
      const openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'thread-action-button';
      openButton.textContent = 'Open link';
      openButton.disabled = state.threadActionBusy;
      openButton.addEventListener('click', () => {
        window.open(payload.url.trim(), '_blank', 'noopener,noreferrer');
      });
      actions.appendChild(openButton);
    }

    const declineButton = document.createElement('button');
    declineButton.type = 'button';
    declineButton.className = 'thread-action-button';
    declineButton.textContent = 'Decline';
    declineButton.disabled = state.threadActionBusy;
    declineButton.addEventListener('click', () => {
      handleElicitationResponse('decline').catch((error) =>
        appendLog(`elicitation decline failed: ${error.message}`)
      );
    });
    actions.appendChild(declineButton);

    const submitButton = document.createElement('button');
    submitButton.type = 'button';
    submitButton.className = 'thread-action-button primary';
    submitButton.textContent = getElicitationRequestMode(elicitationRequest) === 'url' ? 'Done' : 'Submit response';
    submitButton.disabled = state.threadActionBusy;
    submitButton.addEventListener('click', () => {
      handleElicitationResponse('accept').catch((error) =>
        appendLog(`elicitation submit failed: ${error.message}`)
      );
    });
    actions.appendChild(submitButton);
  }

  if (staleApproval) {
    const refreshButton = document.createElement('button');
    refreshButton.type = 'button';
    refreshButton.className = 'thread-action-button primary';
    refreshButton.textContent = 'Refresh';
    refreshButton.disabled = state.threadActionBusy;
    refreshButton.addEventListener('click', () => {
      state.threadActionBusy = true;
      render();
      refreshCurrentThreadPreviewFromServer()
        .then(() => refreshCurrentThreadFromServer())
        .catch((error) => appendLog(`stale approval refresh failed: ${error.message}`))
        .finally(() => {
          state.threadActionBusy = false;
          render();
        });
    });
    actions.appendChild(refreshButton);

    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'thread-action-button';
    clearButton.textContent = 'Clear stale state';
    clearButton.disabled = state.threadActionBusy;
    clearButton.addEventListener('click', () => {
      clearStaleApprovalState(state.selectedThreadId);
      refreshCurrentThreadPreviewFromServer().catch((error) =>
        appendLog(`clear stale approval failed: ${error.message}`)
      );
      render();
    });
    actions.appendChild(clearButton);
  }

  if (staleTurn) {
    const refreshButton = document.createElement('button');
    refreshButton.type = 'button';
    refreshButton.className = 'thread-action-button';
    refreshButton.textContent = 'Refresh';
    refreshButton.disabled = state.threadActionBusy;
    refreshButton.addEventListener('click', () => {
      state.threadActionBusy = true;
      render();
      refreshCurrentThreadFromServer()
        .catch((error) => appendLog(`stale turn refresh failed: ${error.message}`))
        .finally(() => {
          state.threadActionBusy = false;
          render();
        });
    });
    actions.appendChild(refreshButton);

    const recoverButton = document.createElement('button');
    recoverButton.type = 'button';
    recoverButton.className = 'thread-action-button primary';
    recoverButton.textContent = 'Recover thread';
    recoverButton.disabled = state.threadActionBusy;
    recoverButton.addEventListener('click', () => {
      recoverSelectedThreadState().catch((error) => appendLog(`recover thread failed: ${error.message}`));
    });
    actions.appendChild(recoverButton);
  }

  if (showInterrupt && !staleApproval && !staleTurn) {
    const interruptButton = document.createElement('button');
    interruptButton.type = 'button';
    interruptButton.className = 'thread-action-button warn';
    interruptButton.textContent = 'Interrupt';
    interruptButton.disabled = state.threadActionBusy;
    interruptButton.addEventListener('click', () => {
      interruptSelectedThread().catch((error) => appendLog(`interrupt failed: ${error.message}`));
    });
    actions.appendChild(interruptButton);
  }

  if (!actions.childElementCount) {
    return;
  }

  container.className = 'thread-action-bar';
  container.appendChild(actions);
}

function renderUserInputRequestForm(request) {
  if (!request?.questions?.length) {
    return null;
  }

  const form = document.createElement('div');
  form.className = 'thread-input-request';

  for (const question of request.questions) {
    const card = document.createElement('section');
    card.className = 'thread-input-question';

    const head = document.createElement('div');
    head.className = 'thread-input-question-head';
    head.innerHTML = `
      <div class="thread-input-question-header">${escapeHtml(question.header || 'Question')}</div>
      <div class="thread-input-question-copy">${escapeHtml(question.question || '')}</div>
    `;
    card.appendChild(head);

    const answers = getUserInputDraftAnswers(request, question);
    const optionLabels = optionLabelsForQuestion(question);
    if (optionLabels.length) {
      const options = document.createElement('div');
      options.className = 'thread-input-options';
      const selected = selectedOptionLabel(question, answers);
      for (const option of question.options || []) {
        const label = String(option?.label || '').trim();
        if (!label) {
          continue;
        }
        const optionNode = document.createElement('label');
        optionNode.className = 'thread-input-option';

        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `user-input-${request.id}-${question.id}`;
        input.value = label;
        input.checked = selected === label;
        input.disabled = state.threadActionBusy;
        input.addEventListener('change', () => {
          const other = selectedOtherAnswer(question, getUserInputDraftAnswers(request, question));
          const nextAnswers = [label];
          if (other) {
            nextAnswers.push(other);
          }
          setUserInputDraftAnswers(request.id, question.id, nextAnswers);
        });

        const copy = document.createElement('div');
        copy.className = 'thread-input-option-copy';
        copy.innerHTML = `
          <span class="thread-input-option-label">${escapeHtml(label)}</span>
          ${option?.description ? `<span class="thread-input-option-description">${escapeHtml(option.description)}</span>` : ''}
        `;

        optionNode.appendChild(input);
        optionNode.appendChild(copy);
        options.appendChild(optionNode);
      }
      card.appendChild(options);
    }

    if (question.isOther || !optionLabels.length) {
      const field = document.createElement(question.isSecret ? 'input' : 'textarea');
      field.className = 'thread-input-freeform';
      if (question.isSecret) {
        field.type = 'password';
      } else {
        field.rows = 3;
      }
      field.placeholder = question.isSecret ? 'Enter secret value' : 'Type your answer';
      field.disabled = state.threadActionBusy;
      field.value = selectedOtherAnswer(question, answers) || (!optionLabels.length ? answers[0] || '' : '');
      field.addEventListener('input', () => {
        const value = String(field.value || '').trim();
        const selected = selectedOptionLabel(question, getUserInputDraftAnswers(request, question));
        const nextAnswers = [];
        if (selected) {
          nextAnswers.push(selected);
        }
        if (value) {
          nextAnswers.push(value);
        }
        setUserInputDraftAnswers(request.id, question.id, nextAnswers);
      });
      card.appendChild(field);
    }

    form.appendChild(card);
  }

  return form;
}

function renderElicitationRequestForm(request) {
  const payload = getElicitationPayload(request);
  const form = document.createElement('div');
  form.className = 'thread-elicitation-request';

  if (getElicitationRequestMode(request) === 'url') {
    const card = document.createElement('section');
    card.className = 'thread-elicitation-card';
    card.innerHTML = `
      <div class="thread-elicitation-title">Open the requested MCP flow</div>
      <div class="thread-elicitation-copy">${escapeHtml(String(payload.message || '').trim() || 'Complete the linked flow, then continue here.')}</div>
      <div class="thread-elicitation-link">${escapeHtml(String(payload.url || '').trim())}</div>
    `;
    form.appendChild(card);
    return form;
  }

  const schema = getElicitationRequestSchema(request);
  const fields = getElicitationFieldDefinitions(schema);
  if (!fields.length) {
    return null;
  }

  for (const field of fields) {
    const card = document.createElement('section');
    card.className = 'thread-elicitation-card';

    const label = document.createElement('label');
    label.className = 'thread-elicitation-label';
    label.textContent = field.title;
    card.appendChild(label);

    if (field.description) {
      const help = document.createElement('div');
      help.className = 'thread-elicitation-help';
      help.textContent = field.description;
      card.appendChild(help);
    }

    const value = getElicitationDraftValue(request, field);
    if (field.kind === 'select') {
      const select = document.createElement('select');
      select.className = 'thread-elicitation-select';
      select.disabled = state.threadActionBusy;
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = field.required ? 'Choose an option' : 'Optional';
      select.appendChild(placeholder);
      for (const option of field.options) {
        const optionNode = document.createElement('option');
        optionNode.value = option;
        optionNode.textContent = option;
        select.appendChild(optionNode);
      }
      select.value = String(value || '');
      select.addEventListener('change', () => {
        setElicitationDraftValue(request.id, field.name, select.value);
      });
      card.appendChild(select);
    } else if (field.kind === 'multiselect') {
      const options = document.createElement('div');
      options.className = 'thread-input-options';
      const selected = new Set(Array.isArray(value) ? value.map((entry) => String(entry || '')) : []);
      for (const option of field.options) {
        const optionNode = document.createElement('label');
        optionNode.className = 'thread-input-option';

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = selected.has(option);
        input.disabled = state.threadActionBusy;
        input.addEventListener('change', () => {
          const nextSelected = new Set(
            Array.isArray(getElicitationDraftValue(request, field))
              ? getElicitationDraftValue(request, field).map((entry) => String(entry || ''))
              : []
          );
          if (input.checked) {
            nextSelected.add(option);
          } else {
            nextSelected.delete(option);
          }
          setElicitationDraftValue(request.id, field.name, Array.from(nextSelected));
        });

        const copy = document.createElement('div');
        copy.className = 'thread-input-option-copy';
        copy.innerHTML = `<span class="thread-input-option-label">${escapeHtml(option)}</span>`;

        optionNode.appendChild(input);
        optionNode.appendChild(copy);
        options.appendChild(optionNode);
      }
      card.appendChild(options);
    } else if (field.kind === 'boolean') {
      const optionNode = document.createElement('label');
      optionNode.className = 'thread-elicitation-checkbox';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(value);
      input.disabled = state.threadActionBusy;
      input.addEventListener('change', () => {
        setElicitationDraftValue(request.id, field.name, input.checked);
      });

      const copy = document.createElement('span');
      copy.textContent = field.required ? 'Required' : 'Optional';

      optionNode.appendChild(input);
      optionNode.appendChild(copy);
      card.appendChild(optionNode);
    } else {
      const isTextArea = field.kind === 'json' || (field.kind === 'text' && !field.format);
      const input = document.createElement(isTextArea ? 'textarea' : 'input');
      input.className = 'thread-input-freeform';
      input.disabled = state.threadActionBusy;
      if (input instanceof HTMLInputElement) {
        input.type =
          field.kind === 'number'
            ? 'number'
            : field.format === 'email'
              ? 'email'
              : field.format === 'uri'
                ? 'url'
                : 'text';
        if (field.kind === 'number') {
          if (field.minimum != null) {
            input.min = String(field.minimum);
          }
          if (field.maximum != null) {
            input.max = String(field.maximum);
          }
          if (field.integer) {
            input.step = '1';
          }
        }
      } else {
        input.rows = field.kind === 'json' ? 6 : 3;
      }
      input.value = value == null ? '' : String(value);
      input.placeholder =
        field.kind === 'json' ? 'Enter JSON' : field.kind === 'number' ? 'Enter a number' : 'Type your response';
      input.addEventListener('input', () => {
        setElicitationDraftValue(request.id, field.name, input.value);
      });
      card.appendChild(input);
    }

    form.appendChild(card);
  }

  return form;
}

function isThreadUnread(thread) {
  if (!thread?.id || thread.id === state.selectedThreadId) {
    return false;
  }

  if (state.threadUnreadById[thread.id]) {
    return true;
  }

  const seenUpdatedAt = Number(state.threadSeenUpdatedAtById[thread.id]) || 0;
  const threadUpdatedAt = normalizeThreadUpdatedAt(thread.updatedAt);
  return Boolean(seenUpdatedAt && threadUpdatedAt && threadUpdatedAt > seenUpdatedAt);
}

function reconcileThreadTracking() {
  const nextSeen = {};
  const nextUnread = {};
  const knownIds = new Set();

  for (const thread of state.allThreads) {
    if (!thread?.id) {
      continue;
    }
    knownIds.add(thread.id);
    const existingSeen = Number(state.threadSeenUpdatedAtById[thread.id]) || 0;
    const updatedAt = normalizeThreadUpdatedAt(thread.updatedAt);
    nextSeen[thread.id] = existingSeen || updatedAt;
    if (state.threadUnreadById[thread.id]) {
      nextUnread[thread.id] = true;
    }
  }

  state.threadSeenUpdatedAtById = nextSeen;
  state.threadUnreadById = nextUnread;

  if (state.selectedThreadId && knownIds.has(state.selectedThreadId)) {
    markThreadSeen(state.selectedThreadId, { persist: false });
  }
}

function markThreadSeen(threadOrId, options = {}) {
  const { persist = true } = options;
  const threadId = typeof threadOrId === 'string' ? threadOrId : threadOrId?.id;
  if (!threadId) {
    return;
  }

  const thread =
    typeof threadOrId === 'string'
      ? state.allThreads.find((entry) => entry.id === threadOrId) || (state.selectedThread?.id === threadOrId ? state.selectedThread : null)
      : threadOrId;
  const updatedAt = normalizeThreadUpdatedAt(thread?.updatedAt);
  if (updatedAt) {
    state.threadSeenUpdatedAtById[threadId] = updatedAt;
  } else if (!state.threadSeenUpdatedAtById[threadId]) {
    state.threadSeenUpdatedAtById[threadId] = unixSecondsNow();
  }
  delete state.threadUnreadById[threadId];

  if (persist) {
    persistState();
  }
}

function markThreadUnread(threadId, options = {}) {
  const { persist = true } = options;
  if (!threadId || threadId === state.selectedThreadId) {
    return;
  }
  state.threadUnreadById[threadId] = true;
  if (persist) {
    persistState();
  }
}

function normalizeThreadUpdatedAt(value) {
  return Number(value) || 0;
}

function unixSecondsNow() {
  return Math.floor(Date.now() / 1000);
}

function upsertThreadRecord(threads, nextThread) {
  if (!nextThread?.id) {
    return threads;
  }

  const existingIndex = threads.findIndex((thread) => thread.id === nextThread.id);
  if (existingIndex === -1) {
    return sortThreads([...threads, nextThread]);
  }

  const nextThreads = threads.slice();
  nextThreads[existingIndex] = mergeThreadPayload(nextThreads[existingIndex], nextThread);
  return sortThreads(nextThreads);
}

function handleOffscreenThreadEvent(method, params, threadId) {
  if (!threadId) {
    return;
  }

  if (isRemoteInteractiveRequest(method)) {
    const activeFlag = requestActiveFlagForMethod(method);
    if (activeFlag) {
      updateThreadRuntimeStatus(threadId, { type: 'active', activeFlags: [activeFlag] }, { markUnreadOnCompletion: false });
      persistState();
      render();
    }
    return;
  }

  if (method === 'thread/status/changed' && params.status?.type) {
    if (!isAwaitingApprovalThread(params.status) && !isAwaitingResponseThread(params.status)) {
      clearPendingRemoteRequests(threadId);
    }
    updateThreadRuntimeStatus(threadId, params.status);
    persistState();
    render();
    return;
  }

  if (method === 'turn/started') {
    markThreadOptimisticallyRunning(threadId);
    updateThreadRuntimeStatus(threadId, { type: 'active' }, { markUnreadOnCompletion: false });
    persistState();
    render();
    return;
  }

  if (method === 'turn/completed') {
    clearThreadOptimisticRunning(threadId);
    clearPendingRemoteRequests(threadId);
    updateThreadRuntimeStatus(threadId, { type: 'idle' });
    markThreadUnread(threadId, { persist: false });
    persistState();
    render();
    return;
  }

  if (isTerminalTurnEvent(method)) {
    clearThreadOptimisticRunning(threadId);
    clearPendingRemoteRequests(threadId);
    updateThreadRuntimeStatus(threadId, { type: 'idle' });
    markThreadUnread(threadId, { persist: false });
    persistState();
    render();
  }
}

function isTerminalTurnEvent(method) {
  return [
    'turn/failed',
    'turn/cancelled',
    'turn/interrupted',
    'turn/errored',
    'thread/interrupted',
  ].includes(method);
}

function isSubagentThread(thread) {
  return Boolean(
    thread?.isSubagent ||
      thread?.parentThreadId ||
      thread?.source?.parentThreadId ||
      (Number.isFinite(thread?.depth) && thread.depth > 0)
  );
}

function isRecentThread(thread, days) {
  const updatedAt = Number(thread?.updatedAt) || 0;
  if (!updatedAt) {
    return false;
  }
  const ageMs = Date.now() - updatedAt * 1000;
  return ageMs <= days * 24 * 60 * 60 * 1000;
}

function unixSecondsFromNow(deltaMs) {
  return Math.floor((Date.now() + deltaMs) / 1000);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
