# Codex Project Configuration For Codex Remote Web

This directory contains the project-local operating model, rules, and repeatable skills for Codex sessions in this standalone remote web repository.

## Purpose

Use `.codex/` to keep Codex behavior aligned with this repo's main areas:

1. Static remote web UI work in `app.js`, `index.html`, and `styles.css`
2. HTTP + SSE client-contract preservation against the existing relay/control-plane
3. Local preview, public deploy, and real-chain smoke validation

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
|   +-- testing.md
+-- skills/
    |-- remote-web-debug-task/
    |-- remote-web-ui-eval/
    +-- deploy-preview-task/
```

## Standard workflow

1. Inspect the current implementation before proposing structure changes.
2. Read nearby files before editing hotspot files like `app.js` and `styles.css`.
3. Keep HTTP + SSE protocol assumptions compatible with the existing relay/control-plane.
4. Prefer the smallest complete change that preserves preview mode and real-chain behavior.
5. Verify the most relevant path:
   - preview mode for UI-only work
   - real relay-backed connectivity for session/send/SSE work
   - deploy flow for Vercel-facing changes
6. Summarize what changed, what was verified, what was skipped, and remaining risk.

## Task routing

| Task area | Read first | Then load |
| --- | --- | --- |
| General repo work | `rules/operating-model.md` | `rules/testing.md` if code changes |
| Remote web client logic | `rules/remote-web-client.md` | `skills/remote-web-debug-task/SKILL.md` |
| Remote UI regression evals | `rules/testing.md` | `skills/remote-web-ui-eval/SKILL.md` |
| Deploy / preview / Vercel flow | `rules/testing.md` | `skills/deploy-preview-task/SKILL.md` |

## Hard boundaries

- Keep this repo independent from bridge or relay server internals.
- Preserve the current HTTP + SSE browser-facing contract.
- Do not add secrets, tokens, or device ids to git.
- Avoid mixing layout changes, transcript-state changes, and deploy changes in one patch unless necessary.
- Treat `app.js` as a hotspot and keep state-flow edits deliberate.

## Codex-specific notes

- `README.md` is for humans; `llm-api-docs.txt` is the one-file handoff for coding agents.
- `.codex/` is the deeper task-routing and workflow layer.
- Preview mode is useful for UI checks, but it is not enough proof for connectivity-sensitive fixes.
