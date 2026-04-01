# Codex Remote Web

AI-friendly docs for coding agents:
- source file: `llm-api-docs.txt`
- raw GitHub URL: `https://raw.githubusercontent.com/Gy920/codex-remote-web/main/llm-api-docs.txt`
- if you only give Codex, Claude Code, or another coding agent one file, give it `llm-api-docs.txt`
- that file is a plain-text repo guide covering architecture, protocol boundaries, key files, env vars, and safe extension points

<p align="center">
  <img src="docs/mobile-preview-thread.jpg" alt="Mobile thread list preview" width="31%" />
  <img src="docs/mobile-preview-user.jpg" alt="Mobile conversation preview" width="31%" />
  <img src="docs/mobile-preview-permission.jpg" alt="Mobile thread actions preview" width="31%" />
</p>

Codex Remote Web is now the full remote stack repo:
- browser client at the repo root
- relay/control-plane, desktop bridge, and desktop relay agent under `remote/`
- preview/deploy/eval tooling under `scripts/` and `docs/`

This repo does not include Linux desktop packaging or patch-bundle work. That stays in the separate desktop-focused repository.

## Repository layout

- web client: `app.js`, `index.html`, `styles.css`, `codex-host.js`, `serve.mjs`
- remote backend/runtime: `remote/relay-control-plane.mjs`, `remote/desktop-bridge.mjs`, `remote/bridge-relay-agent.mjs`, `remote/start-stack.mjs`
- docs and handoff: `README.md`, `llm-api-docs.txt`, `docs/protocol.md`, `docs/debugging.md`, `docs/deploy.md`
- eval/smoke/deploy scripts: `scripts/eval/*`, `scripts/smoke/*`, `scripts/deploy/*`
- Codex repo guidance: `.codex/*`

## Quick start

Create a local env file:

```bash
cp .env.example .env
```

### Web preview only

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:9312/?preview=1
```

### Local full remote stack

```bash
npm run stack
```

That starts:
- control-plane on `http://127.0.0.1:9250`
- desktop bridge on `http://127.0.0.1:9240`
- web client on `http://127.0.0.1:9312`
- desktop relay agent pointing at the local control-plane

Important: the bridge still expects a local Codex desktop login and access to `codex app-server`.

## Useful scripts

- `npm run dev` start the standalone web client
- `npm run control` start only the relay/control-plane
- `npm run bridge` start only the local desktop bridge
- `npm run agent` start only the desktop relay agent
- `npm run stack` start the local full stack
- `npm run pairing:refresh` refresh the current pairing code using saved desktop-agent credentials
- `npm run check` syntax-check the web client and local server
- `npm run eval:prepare` prepare deterministic UI eval fixtures
- `npm run deploy:preview` deploy the web frontend to Vercel preview
- `npm run deploy:prod` deploy the web frontend to Vercel production

## Environment

Web-facing:
- `CODEX_REMOTE_WEB_HOST`
- `CODEX_REMOTE_WEB_PORT`
- `CODEX_REMOTE_PUBLIC_WEB_URL`
- `CODEX_REMOTE_PUBLIC_CONTROL_URL`
- `CODEX_REMOTE_PUBLIC_MOBILE_TOKEN`
- `CODEX_REMOTE_PUBLIC_DEVICE_ID`

Remote stack:
- `CODEX_REMOTE_CONTROL_HOST`
- `CODEX_REMOTE_CONTROL_PORT`
- `CODEX_REMOTE_CONTROL_URL`
- `CODEX_REMOTE_BRIDGE_HOST`
- `CODEX_REMOTE_BRIDGE_PORT`
- `CODEX_REMOTE_BEARER_TOKEN`
- `CODEX_REMOTE_APP_SERVER_URL`
- `CODEX_REMOTE_AUTOSTART_APP_SERVER`
- `CODEX_REMOTE_FIXED_PAIRING_CODE`
- `CODEX_REMOTE_AGENT_STATE`

Optional notifications:
- `CODEX_REMOTE_FEISHU_WEBHOOK_URL`
- `CODEX_REMOTE_FEISHU_WEBHOOK_SECRET`
- `CODEX_REMOTE_FEISHU_WEB_OPEN_URL`

Never commit real tokens, device ids, or webhook secrets.

## Backend notes

The repo backend is split across two runtime environments:
- server/public side: `remote/relay-control-plane.mjs`
- desktop/local side: `remote/desktop-bridge.mjs` and `remote/bridge-relay-agent.mjs`

So this repo contains both frontend and backend code, but the desktop-side pieces still run on the user's desktop machine rather than on the public web host.

## More docs

- remote stack details: `remote/README.md`
- protocol summary: `docs/protocol.md`
- debugging notes: `docs/debugging.md`
- deploy flow: `docs/deploy.md`
