#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEMPLATE_DIR="$REPO_ROOT/assets/codex-ui-eval-template"
DEFAULT_HOST="http://127.0.0.1:9312/"
DEFAULT_PUBLIC_HOST="${CODEX_REMOTE_PUBLIC_WEB_URL:-http://127.0.0.1:9312/}"
DEFAULT_WORKSPACE="/tmp/codex-ui-eval"
DEFAULT_OUTPUT_DIR="$REPO_ROOT/output/remote-web-ui-eval"
CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
PWCLI_DEFAULT="$CODEX_HOME/skills/playwright/scripts/playwright_cli.sh"

suite="activity-tasks"
host="$DEFAULT_HOST"
workspace="$DEFAULT_WORKSPACE"
output_dir="$DEFAULT_OUTPUT_DIR"
open_browser="false"
prepare_only="false"
reset_workspace="false"
session_name=""
target_label="local-real"

usage() {
  cat <<USAGE
Usage: $(basename "$0") [options]

Prepare a deterministic workspace and emit prompt/checklist artifacts for standalone remote web UI eval runs.

Options:
  --suite NAME          activity-tasks | command-folding | edit-diff | mixed
  --host URL            target web host to open
  --public              use the public web host ($DEFAULT_PUBLIC_HOST)
  --preview             use local preview host ($DEFAULT_HOST?preview=1)
  --workspace DIR       eval workspace path (default: $DEFAULT_WORKSPACE)
  --output-dir DIR      artifact directory (default: $DEFAULT_OUTPUT_DIR)
  --reset-workspace     recreate the workspace only if it already uses the eval template marker
  --open                open the target host with the Playwright CLI wrapper
  --session NAME        explicit Playwright CLI session name for --open
  --prepare-only        only prepare files and print instructions
  --help                show this help text
USAGE
}

prompt_for_suite() {
  case "$suite" in
    activity-tasks)
      cat <<'PROMPT'
Please do a short repo diagnostic:
1. First create a 3-step plan.
2. List files under src.
3. Search for TODO.
4. Run a simple shell command such as pwd.
5. Summarize what you found without modifying files.
PROMPT
      ;;
    command-folding)
      cat <<'PROMPT'
Run exactly these shell commands in order and then summarize the results:
1. pwd
2. ls
3. find . -maxdepth 2 -type f | head -20
Do not modify files.
PROMPT
      ;;
    edit-diff)
      cat <<'PROMPT'
Make a tiny safe change in this repo:
1. Create a short 2-step plan.
2. Add one obvious test line or comment marker in a temporary file.
3. Summarize the change.
PROMPT
      ;;
    mixed)
      cat <<'PROMPT'
Do a slightly longer diagnostic:
1. Create a 4-step plan.
2. Inspect multiple files in src.
3. Search for TODO and FIXME.
4. Run several shell commands and explain the results.
Do not modify files.
PROMPT
      ;;
    *)
      echo "Unknown suite: $suite" >&2
      exit 1
      ;;
  esac
}

checklist_for_suite() {
  cat <<EOF_CHECKLIST
Eval target: $target_label
Prompt suite: $suite
Workspace: $workspace
Fresh thread required: yes

Checklist:
- transcript items stay in chronological order
- latest assistant turn appends at the bottom
- live activity panel stays open while work is running
- completed activity panel collapses by default
- command rows expand independently and reveal command plus output
- task rows show in_progress and completed states when the model emits a plan
- mobile spot check at 390x844 if the touched UI affects narrow layouts

Suggested state hook:
- window.__codexRemoteWebClient.state
EOF_CHECKLIST
}

assertions_js() {
  cat <<'EOF_ASSERT'
(() => {
  const client = window.__codexRemoteWebClient || {};
  const state = client.state || {};
  const transcript = Array.isArray(state.transcript) ? state.transcript : [];
  const items = [...document.querySelectorAll('.transcript-item,[data-transcript-item]')];
  const panels = [...document.querySelectorAll('.assistant-meta-panel')];
  const commandRows = [...document.querySelectorAll('.assistant-command-row')];
  const planItems = [...document.querySelectorAll('.assistant-plan-item')];

  return {
    selectedThreadId: state.selectedThreadId || null,
    transcriptCount: transcript.length,
    domTranscriptCount: items.length,
    livePanelCount: document.querySelectorAll('.assistant-meta-panel.live').length,
    panelSummaries: panels.map((panel) => ({
      live: panel.classList.contains('live'),
      open: panel.hasAttribute('open'),
      label: panel.querySelector('.assistant-meta-panel-copy')?.textContent?.trim() || '',
    })),
    commandRows: commandRows.map((row) => ({
      open: row.hasAttribute('open'),
      hasCommand: Boolean(row.querySelector('.assistant-step-command')),
      hasOutput: Boolean(row.querySelector('.assistant-step-output')),
    })),
    planItems: planItems.map((item) => ({
      text: item.textContent.trim(),
      inProgress: item.classList.contains('in_progress'),
      completed: item.classList.contains('completed'),
    })),
  };
})();
EOF_ASSERT
}

ensure_workspace() {
  local marker="$workspace/.codex-ui-eval-template"

  if [[ -d "$workspace" && "$reset_workspace" == "true" ]]; then
    if [[ ! -f "$marker" ]]; then
      echo "Refusing to reset unmanaged workspace: $workspace" >&2
      exit 1
    fi
    rm -rf "$workspace"
  fi

  if [[ ! -d "$workspace" ]]; then
    mkdir -p "$workspace"
    cp -R "$TEMPLATE_DIR"/. "$workspace"/
    return
  fi

  if [[ -f "$marker" ]]; then
    return
  fi

  if [[ -z "$(find "$workspace" -mindepth 1 -maxdepth 1 -print -quit 2>/dev/null)" ]]; then
    cp -R "$TEMPLATE_DIR"/. "$workspace"/
  fi
}

open_with_playwright() {
  local pwcli="${PWCLI:-$PWCLI_DEFAULT}"

  if [[ ! -x "$pwcli" ]]; then
    echo "Playwright wrapper not found at $pwcli" >&2
    echo "Set PWCLI to a valid wrapper path or install the Playwright skill under $CODEX_HOME." >&2
    exit 1
  fi

  if ! command -v npx >/dev/null 2>&1; then
    echo "npx is required for --open but was not found on PATH." >&2
    exit 1
  fi

  if [[ -z "$session_name" ]]; then
    session_name="remote-web-ui-eval-${suite}"
  fi

  echo "Opening $host with Playwright CLI session: $session_name"
  PLAYWRIGHT_CLI_SESSION="$session_name" "$pwcli" open "$host" --headed
  echo
  echo "Suggested follow-up commands:"
  echo "  PLAYWRIGHT_CLI_SESSION=$session_name \"$pwcli\" snapshot"
  echo "  cat \"$run_dir/assertions.js\""
  echo "  # paste assertions.js into browser devtools or your MCP page-eval tool"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --suite)
      suite="${2:-}"
      shift 2
      ;;
    --host)
      host="${2:-}"
      target_label="custom"
      shift 2
      ;;
    --public)
      host="$DEFAULT_PUBLIC_HOST"
      target_label="public"
      shift
      ;;
    --preview)
      host="${DEFAULT_HOST}?preview=1"
      target_label="preview"
      shift
      ;;
    --workspace)
      workspace="${2:-}"
      shift 2
      ;;
    --output-dir)
      output_dir="${2:-}"
      shift 2
      ;;
    --reset-workspace)
      reset_workspace="true"
      shift
      ;;
    --open)
      open_browser="true"
      shift
      ;;
    --session)
      session_name="${2:-}"
      shift 2
      ;;
    --prepare-only)
      prepare_only="true"
      shift
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

case "$suite" in
  activity-tasks|command-folding|edit-diff|mixed) ;;
  *)
    echo "Invalid suite: $suite" >&2
    usage >&2
    exit 1
    ;;
esac

ensure_workspace

mkdir -p "$output_dir"
timestamp="$(date +%Y%m%d-%H%M%S)"
run_dir="$output_dir/$timestamp-$suite"
mkdir -p "$run_dir"

prompt_for_suite > "$run_dir/prompt.txt"
checklist_for_suite > "$run_dir/checklist.txt"
assertions_js > "$run_dir/assertions.js"

cat <<EOF_SUMMARY > "$run_dir/README.txt"
Remote web UI eval artifacts

Target host: $host
Target label: $target_label
Suite: $suite
Workspace: $workspace
Prompt file: $run_dir/prompt.txt
Checklist file: $run_dir/checklist.txt
Assertions file: $run_dir/assertions.js

Next steps:
1. Open the remote web client on the target host.
2. Use the dedicated workspace: $workspace
3. Create a fresh thread.
4. Paste the prompt from prompt.txt.
5. After the turn settles, inspect the DOM and state with assertions.js.
EOF_SUMMARY

echo "Prepared remote web UI eval artifacts."
echo "- workspace: $workspace"
echo "- target: $host ($target_label)"
echo "- suite: $suite"
echo "- prompt: $run_dir/prompt.txt"
echo "- checklist: $run_dir/checklist.txt"
echo "- assertions: $run_dir/assertions.js"

if [[ "$prepare_only" == "true" ]]; then
  exit 0
fi

if [[ "$open_browser" == "true" ]]; then
  open_with_playwright
  exit 0
fi

echo
echo "Manual next step: open $host, create a fresh thread, then paste the prompt from $run_dir/prompt.txt"
