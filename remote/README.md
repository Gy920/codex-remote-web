# Codex Remote Stack

This directory contains the backend/runtime pieces for the standalone Codex Remote Web repo.

It complements the web client at the repo root:
- root web client: `app.js`, `index.html`, `styles.css`, `serve.mjs`
- remote runtime: `relay-control-plane.mjs`, `desktop-bridge.mjs`, `bridge-relay-agent.mjs`, `start-stack.mjs`

The remote stack does not expose Codex desktop pixels. It forwards Codex protocol traffic over HTTP + SSE and desktop-agent WebSocket connections.

## Components

- `relay-control-plane.mjs`
  Public or local relay/control-plane. Handles pairing, mobile identity, routed sessions, SSE delivery, and optional Feishu notifications.

- `desktop-bridge.mjs`
  Local desktop bridge around `codex app-server`. Exposes authenticated HTTP + SSE endpoints on localhost.

- `bridge-relay-agent.mjs`
  Desktop-side relay worker. Connects outbound to the control-plane and binds relay sessions to local bridge sessions.

- `start-stack.mjs`
  Starts control-plane, local bridge, desktop relay agent, and the root web client together.

- `public-desktop.sh`
  Desktop helper for running the bridge + relay agent in the background.

- `refresh-pairing.mjs`
  Refreshes the active desktop device pairing code.

## Requirements

- Node.js 20+
- `codex` on `PATH` for desktop-bridge use
- a valid local Codex login on the desktop machine

## Environment setup

Create a local env file at the repo root:

```bash
cp .env.example .env
```

The most common values are:

```bash
CODEX_REMOTE_CONTROL_URL=http://127.0.0.1:9250
CODEX_REMOTE_BEARER_TOKEN=replace-me
CODEX_REMOTE_FIXED_PAIRING_CODE=158200
```

Optional notifications:

```bash
CODEX_REMOTE_FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/...
CODEX_REMOTE_FEISHU_WEBHOOK_SECRET=
CODEX_REMOTE_FEISHU_WEB_OPEN_URL=http://127.0.0.1:9312/
```

Notes:
- `remote/public-desktop.sh` reads `./.env` and `./remote/.env`
- direct `node remote/...` commands do not auto-load `.env`
- if needed, source `.env` in your shell before running them

## Start the local full stack

```bash
npm run stack
```

That starts:
- control-plane on `http://127.0.0.1:9250`
- desktop bridge on `http://127.0.0.1:9240`
- web client on `http://127.0.0.1:9312`
- desktop relay agent with a saved device state in `remote/.state/`

Useful environment variables:
- `CODEX_REMOTE_STACK_PUBLIC=1` bind control-plane and web client to `0.0.0.0`
- `CODEX_REMOTE_STACK_WEB=0` skip the web client process
- `CODEX_REMOTE_CONTROL_PORT`, `CODEX_REMOTE_BRIDGE_PORT`, `CODEX_REMOTE_WEB_PORT` override default ports
- `CODEX_REMOTE_FIXED_PAIRING_CODE` overrides the default fixed pairing code

## Start individual pieces

### Control-plane

```bash
npm run control
```

Key env vars:
- `CODEX_REMOTE_CONTROL_HOST`
- `CODEX_REMOTE_CONTROL_PORT`
- `CODEX_REMOTE_CONTROL_STATE`
- `CODEX_REMOTE_PAIRING_TTL_MS`
- `CODEX_REMOTE_FIXED_PAIRING_CODE`
- `CODEX_REMOTE_REQUEST_TTL_MS`
- `CODEX_REMOTE_SESSION_IDLE_TTL_MS`

### Local desktop bridge

```bash
npm run bridge
```

Key env vars:
- `CODEX_REMOTE_BRIDGE_HOST`
- `CODEX_REMOTE_BRIDGE_PORT`
- `CODEX_REMOTE_BEARER_TOKEN`
- `CODEX_REMOTE_APP_SERVER_URL`
- `CODEX_REMOTE_AUTOSTART_APP_SERVER`

Endpoints:
- `GET /health`
- `GET /healthz`
- `POST /v1/sessions`
- `GET /v1/sessions/:id`
- `DELETE /v1/sessions/:id`
- `POST /v1/sessions/:id/request`
- `POST /v1/sessions/:id/notify`
- `POST /v1/sessions/:id/respond`
- `GET /v1/sessions/:id/events`

All `/v1/*` endpoints require:

```text
Authorization: Bearer <token>
```

### Desktop relay agent

```bash
npm run agent
```

Key env vars:
- `CODEX_REMOTE_CONTROL_URL`
- `CODEX_REMOTE_CONTROL_WS_URL`
- `CODEX_REMOTE_LOCAL_BRIDGE_URL`
- `CODEX_REMOTE_BEARER_TOKEN`
- `CODEX_REMOTE_DEVICE_NAME`
- `CODEX_REMOTE_AGENT_STATE`

On first start, the agent registers a device and saves credentials under `remote/.state/`.

### Pairing refresh

```bash
npm run pairing:refresh
```

This uses the saved device credentials from `CODEX_REMOTE_AGENT_STATE`.

## Public deployment shape

There are still two runtime sides:
- public/server side: control-plane and deployed web client
- desktop side: desktop bridge and desktop relay agent

So even though this repo contains both frontend and backend code, the bridge and relay agent still run on the desktop machine.

## Related docs

- root overview: `README.md`
- protocol summary: `docs/protocol.md`
- debugging notes: `docs/debugging.md`
- deploy flow: `docs/deploy.md`
