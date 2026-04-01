#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
STATE_DIR="$REPO_ROOT/remote/.state"

load_env_file() {
  local env_file="$1"
  if [[ -f "$env_file" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$env_file"
    set +a
  fi
}

load_env_config() {
  load_env_file "$REPO_ROOT/.env"
  load_env_file "$REPO_ROOT/remote/.env"
  if [[ -n "${CODEX_REMOTE_ENV_FILE:-}" ]]; then
    load_env_file "$CODEX_REMOTE_ENV_FILE"
  fi
}

load_env_config

CONTROL_URL="${CODEX_REMOTE_CONTROL_URL:-}"
BRIDGE_PORT="${CODEX_REMOTE_BRIDGE_PORT:-9240}"
BRIDGE_HOST="${CODEX_REMOTE_BRIDGE_HOST:-127.0.0.1}"
AGENT_STATE="${CODEX_REMOTE_AGENT_STATE:-$STATE_DIR/public-relay-agent.json}"

TOKEN_FILE="${CODEX_REMOTE_TOKEN_FILE:-$STATE_DIR/public-relay-token.txt}"
BRIDGE_PID_FILE="$STATE_DIR/public-bridge.pid"
AGENT_PID_FILE="$STATE_DIR/public-agent.pid"
BRIDGE_LOG="$STATE_DIR/public-bridge.log"
AGENT_LOG="$STATE_DIR/public-agent.log"
SYSTEMD_BRIDGE_SERVICE="${CODEX_REMOTE_BRIDGE_SYSTEMD_SERVICE:-codex-public-bridge.service}"
SYSTEMD_AGENT_SERVICE="${CODEX_REMOTE_AGENT_SYSTEMD_SERVICE:-codex-public-agent.service}"

has_systemd_user_service() {
  local service="$1"
  systemctl --user cat "$service" >/dev/null 2>&1
}

use_systemd_mode() {
  has_systemd_user_service "$SYSTEMD_BRIDGE_SERVICE" && has_systemd_user_service "$SYSTEMD_AGENT_SERVICE"
}

systemd_cleanup_service() {
  local service="$1"
  systemctl --user stop "$service" >/dev/null 2>&1 || true
  systemctl --user kill --kill-who=all "$service" >/dev/null 2>&1 || true
  systemctl --user reset-failed "$service" >/dev/null 2>&1 || true
}

systemd_cleanup_stack() {
  systemd_cleanup_service "$SYSTEMD_AGENT_SERVICE"
  systemd_cleanup_service "$SYSTEMD_BRIDGE_SERVICE"
}

bridge_port_listener_pid() {
  lsof -nP -iTCP:"$BRIDGE_PORT" -sTCP:LISTEN -t 2>/dev/null | head -n1 || true
}

wait_bridge_ready() {
  local pid="$1"
  for _ in $(seq 1 25); do
    if ! kill -0 "$pid" 2>/dev/null; then
      return 1
    fi
    if curl -fsS "http://$BRIDGE_HOST:$BRIDGE_PORT/healthz" >/dev/null 2>&1; then
      return 0
    fi
    sleep 0.2
  done
  return 1
}

usage() {
  cat <<EOF
Usage: remote/public-desktop.sh <command>

Config:
  Put CODEX_REMOTE_CONTROL_URL in .env, remote/.env, or export it directly.
  You can also point CODEX_REMOTE_ENV_FILE at a custom env file.

Commands:
  start     Start desktop-bridge and public relay agent in background
  stop      Stop both background processes
  restart   Restart both processes
  status    Show process state and public relay health
  logs      Tail both logs
  pair      Refresh and print a new pairing code
EOF
}

require_control_url() {
  if [[ -n "$CONTROL_URL" ]]; then
    return
  fi
  cat >&2 <<EOF
error: CODEX_REMOTE_CONTROL_URL is not set.

Set it in one of:
  - $REPO_ROOT/.env
  - $REPO_ROOT/remote/.env
  - the current shell environment

Example:
  CODEX_REMOTE_CONTROL_URL=http://your-relay-host:9250
EOF
  exit 1
}

ensure_state_dir() {
  mkdir -p "$STATE_DIR"
}

ensure_token() {
  ensure_state_dir
  if [[ ! -f "$TOKEN_FILE" ]] || [[ ! -s "$TOKEN_FILE" ]]; then
    node -e "console.log(require('node:crypto').randomUUID().replace(/-/g, ''))" > "$TOKEN_FILE"
  fi
  tr -d '\r\n' < "$TOKEN_FILE"
}

pid_is_running() {
  local pid_file="$1"
  if [[ ! -f "$pid_file" ]]; then
    return 1
  fi
  local pid
  pid="$(cat "$pid_file" 2>/dev/null || true)"
  [[ -n "$pid" ]] || return 1
  kill -0 "$pid" 2>/dev/null
}

start_bridge() {
  if pid_is_running "$BRIDGE_PID_FILE"; then
    echo "bridge already running: pid $(cat "$BRIDGE_PID_FILE")"
    return
  fi

  local existing_pid
  existing_pid="$(bridge_port_listener_pid)"
  if [[ -n "$existing_pid" ]]; then
    local existing_cmd
    existing_cmd="$(ps -p "$existing_pid" -o args= 2>/dev/null || true)"
    if [[ "$existing_cmd" == *"remote/desktop-bridge.mjs"* ]]; then
      echo "$existing_pid" > "$BRIDGE_PID_FILE"
      echo "bridge already listening on $BRIDGE_HOST:$BRIDGE_PORT (adopted pid $existing_pid)"
      return
    fi
    echo "bridge failed: $BRIDGE_HOST:$BRIDGE_PORT is already in use by pid $existing_pid"
    if [[ -n "$existing_cmd" ]]; then
      echo "owner command: $existing_cmd"
    fi
    return 1
  fi

  local token="$1"
  : > "$BRIDGE_LOG"
  (
    cd "$REPO_ROOT"
    nohup env \
      CODEX_REMOTE_BEARER_TOKEN="$token" \
      CODEX_REMOTE_BRIDGE_HOST="$BRIDGE_HOST" \
      CODEX_REMOTE_BRIDGE_PORT="$BRIDGE_PORT" \
      node remote/desktop-bridge.mjs >> "$BRIDGE_LOG" 2>&1 < /dev/null &
    echo $! > "$BRIDGE_PID_FILE"
  )

  local pid
  pid="$(cat "$BRIDGE_PID_FILE" 2>/dev/null || true)"
  if [[ -z "$pid" ]] || ! wait_bridge_ready "$pid"; then
    rm -f "$BRIDGE_PID_FILE"
    echo "bridge failed to start; recent log:"
    tail -n 40 "$BRIDGE_LOG" 2>/dev/null || true
    return 1
  fi
}

start_agent() {
  if pid_is_running "$AGENT_PID_FILE"; then
    echo "agent already running: pid $(cat "$AGENT_PID_FILE")"
    return
  fi

  local token="$1"
  : > "$AGENT_LOG"
  (
    cd "$REPO_ROOT"
    nohup env \
      CODEX_REMOTE_BEARER_TOKEN="$token" \
      CODEX_REMOTE_CONTROL_URL="$CONTROL_URL" \
      CODEX_REMOTE_AGENT_STATE="$AGENT_STATE" \
      node remote/bridge-relay-agent.mjs >> "$AGENT_LOG" 2>&1 < /dev/null &
    echo $! > "$AGENT_PID_FILE"
  )
}

stop_pid() {
  local name="$1"
  local pid_file="$2"
  if ! pid_is_running "$pid_file"; then
    rm -f "$pid_file"
    echo "$name not running"
    return
  fi

  local pid
  pid="$(cat "$pid_file")"
  kill "$pid" 2>/dev/null || true
  for _ in $(seq 1 20); do
    if ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
    sleep 0.2
  done
  if kill -0 "$pid" 2>/dev/null; then
    kill -9 "$pid" 2>/dev/null || true
  fi
  rm -f "$pid_file"
  echo "stopped $name"
}

show_status() {
  require_control_url
  if use_systemd_mode; then
    local bridge_state agent_state
    bridge_state="$(systemctl --user is-active "$SYSTEMD_BRIDGE_SERVICE" 2>/dev/null || true)"
    agent_state="$(systemctl --user is-active "$SYSTEMD_AGENT_SERVICE" 2>/dev/null || true)"
    echo "bridge(systemd): ${bridge_state:-unknown}"
    echo "agent(systemd):  ${agent_state:-unknown}"
    echo "relay:  $CONTROL_URL"
    echo
    curl -fsS "$CONTROL_URL/healthz" || true
    echo
    return
  fi

  if pid_is_running "$BRIDGE_PID_FILE"; then
    echo "bridge: running (pid $(cat "$BRIDGE_PID_FILE"))"
  else
    echo "bridge: stopped"
  fi

  if pid_is_running "$AGENT_PID_FILE"; then
    echo "agent:  running (pid $(cat "$AGENT_PID_FILE"))"
  else
    echo "agent:  stopped"
  fi

  echo "relay:  $CONTROL_URL"
  echo
  curl -fsS "$CONTROL_URL/healthz" || true
  echo
}

refresh_pairing() {
  require_control_url
  (
    cd "$REPO_ROOT"
    exec env \
      CODEX_REMOTE_CONTROL_URL="$CONTROL_URL" \
      CODEX_REMOTE_AGENT_STATE="$AGENT_STATE" \
      node remote/refresh-pairing.mjs
  )
}

start_all() {
  require_control_url
  if use_systemd_mode; then
    systemctl --user daemon-reload
    systemctl --user enable --now "$SYSTEMD_BRIDGE_SERVICE" "$SYSTEMD_AGENT_SERVICE"
    sleep 1
    show_status
    echo "pairing:"
    refresh_pairing || true
    return
  fi

  local token
  token="$(ensure_token)"
  start_bridge "$token"
  start_agent "$token"

  sleep 3
  show_status
  echo "pairing:"
  refresh_pairing || true
}

case "${1:-}" in
  start)
    start_all
    ;;
  stop)
    if use_systemd_mode; then
      systemd_cleanup_stack
      echo "stopped systemd services: $SYSTEMD_AGENT_SERVICE, $SYSTEMD_BRIDGE_SERVICE"
      exit 0
    fi
    stop_pid "agent" "$AGENT_PID_FILE"
    stop_pid "bridge" "$BRIDGE_PID_FILE"
    ;;
  restart)
    if use_systemd_mode; then
      systemd_cleanup_stack
      systemctl --user start "$SYSTEMD_BRIDGE_SERVICE" "$SYSTEMD_AGENT_SERVICE"
      sleep 1
      show_status
      echo "pairing:"
      refresh_pairing || true
      exit 0
    fi
    stop_pid "agent" "$AGENT_PID_FILE"
    stop_pid "bridge" "$BRIDGE_PID_FILE"
    start_all
    ;;
  status)
    show_status
    ;;
  logs)
    ensure_state_dir
    touch "$BRIDGE_LOG" "$AGENT_LOG"
    tail -f "$BRIDGE_LOG" "$AGENT_LOG"
    ;;
  pair)
    refresh_pairing
    ;;
  *)
    usage
    exit 1
    ;;
esac
