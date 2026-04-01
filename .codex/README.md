# Codex Project Configuration For Codex Remote Web

This directory contains the project-local operating model, rules, and repeatable skills for Codex sessions in this standalone full remote-stack repository.

## Purpose

Use `.codex/` to keep Codex behavior aligned with this repo's main areas:

1. Static remote web UI work in `app.js`, `index.html`, and `styles.css`
2. Relay/control-plane, desktop bridge, and desktop relay agent work in `remote/`
3. HTTP + SSE client-contract preservation across browser, relay, and bridge boundaries
4. Local preview, public deploy, and real-chain smoke validation

## Load order

When working in this repository, use this order:

1. Read `README.md` for the repo overview.
2. Read `llm-api-docs.txt` for the AI-oriented architecture and workflow summary.
3. Read this file for Codex workflow and task routing.
4. Read the relevant rule files in `.codex/rules/` for the files you touch.
5. Open the relevant skill in `.codex/skills/<name>/SKILL.md` when the task matches it.

## Directory map

```text
.codex/
|-- README.md
+-- rules/
|   |-- operating-model.md
|   |-- remote-web-client.md
|   |-- bridge-and-relay.md
|   +-- testing.md
+-- skills/
    |-- remote-web-debug-task/
    |-- remote-web-ui-eval/
    |-- bridge-handler-task/
    +-- deploy-preview-task/
```

## Standard workflow

1. Inspect the current implementation before proposing structure changes.
2. Read nearby files before editing hotspot files like `app.js`, `remote/relay-control-plane.mjs`, and `remote/desktop-bridge.mjs`.
3. Keep HTTP + SSE protocol assumptions compatible across the browser, relay, and bridge.
4. Prefer the smallest complete change that preserves preview mode and real-chain behavior.
5. Verify the most relevant path:
   - preview mode for UI-only work
   - real relay-backed connectivity for session/send/SSE work
   - bridge/control-plane request flow for backend work
   - deploy flow for Vercel-facing changes
6. Summarize what changed, what was verified, what was skipped, and remaining risk.

## Task routing

| Task area | Read first | Then load |
| --- | --- | --- |
| General repo work | `rules/operating-model.md` | `rules/testing.md` if code changes |
| Remote web client logic | `rules/remote-web-client.md` | `skills/remote-web-debug-task/SKILL.md` |
| Relay / control-plane / bridge / agent | `rules/bridge-and-relay.md` | `skills/bridge-handler-task/SKILL.md` |
| Remote UI regression evals | `rules/testing.md` | `skills/remote-web-ui-eval/SKILL.md` |
| Deploy / preview / Vercel flow | `rules/testing.md` | `skills/deploy-preview-task/SKILL.md` |

## Hard boundaries

- Preserve the current browser-facing HTTP + SSE contract.
- Keep relay routing and bridge behavior compatible unless the task explicitly changes those contracts.
- Do not add secrets, tokens, device ids, or webhook credentials to git.
- Avoid mixing layout changes, transcript-state changes, relay routing changes, and deploy changes in one patch unless necessary.
- Treat `app.js`, `remote/relay-control-plane.mjs`, and `remote/desktop-bridge.mjs` as hotspot files.

## Codex-specific notes

- `README.md` is for humans; `llm-api-docs.txt` is the one-file handoff for coding agents.
- `.codex/` is the deeper task-routing and workflow layer.
- Preview mode is useful for UI checks, but it is not enough proof for connectivity-sensitive fixes.
