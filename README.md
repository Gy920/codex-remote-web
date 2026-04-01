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

Standalone browser client for the Codex remote relay API.

## What is in this repo

- the static remote web client (`app.js`, `index.html`, `styles.css`)
- the lightweight local static server (`serve.mjs`)
- protocol and setup docs for pointing the web UI at an existing relay/control-plane

This repo does not include the desktop bridge, relay agent, or control-plane server implementation. It talks to those services over the existing HTTP + SSE protocol.

## Run locally

```bash
cp .env.example .env
node serve.mjs
```

Then open:

```text
http://127.0.0.1:9312
```

Preview-only mode:

```text
http://127.0.0.1:9312/?preview=1
```

To expose on LAN:

```bash
CODEX_REMOTE_WEB_HOST=0.0.0.0 node serve.mjs
```

## Environment

- `CODEX_REMOTE_WEB_HOST`: static host, default `127.0.0.1`
- `CODEX_REMOTE_WEB_PORT`: static port, default `9312`
- `CODEX_REMOTE_PUBLIC_WEB_URL`: optional public web URL for smoke tooling/docs
- `CODEX_REMOTE_PUBLIC_CONTROL_URL`: relay/control-plane base URL
- `CODEX_REMOTE_PUBLIC_MOBILE_TOKEN`: optional smoke token; never commit a real value
- `CODEX_REMOTE_PUBLIC_DEVICE_ID`: optional smoke device id; never commit a real value

## Tooling

- `npm run deploy:preview` creates a Vercel preview deployment
- `npm run deploy:prod` deploys the current repo to Vercel production

- `npm run check` validates the static web sources
- `scripts/eval/run_remote_web_ui_eval.sh --prepare-only` prepares a deterministic UI eval workspace
- `python3 scripts/eval/public_ui_baseline.py` captures preview + real public baseline artifacts
- `python3 scripts/eval/compare_public_ui_baseline.py --latest` compares the latest two baseline runs
- `python3 scripts/smoke/public_git_smoke.py --mode basic` runs the public git/worktree smoke when the required env vars are set

## Current scope

This first split keeps the web UI independent, but leaves these pieces in the original monorepo for now:

- desktop bridge
- relay/control-plane
- desktop relay agent
- Linux desktop packaging and patch bundle

## Next split steps

1. move web-only smoke/eval scripts into this repo
2. add protocol fixtures and a dedicated `docs/protocol.md`
3. point deployment automation at this repo instead of the monorepo copy
4. remove or vendor any remaining monorepo-only assumptions in preview/sample data

## Deploy

See `docs/deploy.md` for the Vercel preview and production flow.
