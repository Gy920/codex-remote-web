---
name: "remote-web-debug-task"
description: "Use when validating preview mode, mobile layout, real relay-backed connectivity, or diagnosing send/SSE/session issues in the standalone web repo."
---

# Remote Web Debug Task

Use this skill when the task involves:

- preview-mode rendering
- mobile layout review
- thread open timing
- send / interrupt / SSE refresh behavior
- real public or relay-backed smoke validation

## Read first

1. `README.md`
2. `llm-api-docs.txt`
3. `docs/debugging.md`
4. `docs/protocol.md`

## Typical workflow

1. Run `npm run check`.
2. Start local preview with `npm run dev`.
3. Validate `?preview=1` for layout-only changes.
4. For connectivity-sensitive work, verify one real relay-backed path:
   - session restore or create
   - `thread/list`
   - one representative send flow such as `turn/start`
5. Record what was verified and what was skipped.

## Helpful commands

```bash
npm run check
npm run dev
curl -fsS http://127.0.0.1:9312/healthz
python3 scripts/smoke/public_git_smoke.py --mode basic
```

## Guardrails

- Preview mode alone is not enough for session/send/SSE fixes.
- Do not publish or commit real mobile tokens or device ids.
- If a change could affect the public page, call out whether the deployed target was actually checked.
