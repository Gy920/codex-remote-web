---
name: "remote-web-ui-eval"
description: "Use for repeatable preview or public UI evals, baseline capture, and layout regression checks in the standalone remote web repo."
---

# Remote Web UI Eval

Use this skill when the task is about consistent UI validation rather than ad hoc visual checking.

## Read first

1. `docs/ui-eval.md`
2. `README.md`
3. `llm-api-docs.txt`

## Core commands

```bash
npm run eval:prepare
python3 scripts/eval/public_ui_baseline.py
python3 scripts/eval/compare_public_ui_baseline.py --latest
```

## Suggested flow

1. Prepare deterministic fixtures with `npm run eval:prepare`.
2. Capture a baseline if the task affects layout, transcript activities, or mobile spacing.
3. Compare the latest results when doing regression review.
4. Mention artifact paths or output locations in the final report.

## Guardrails

- Keep generated artifacts out of tracked source unless the user explicitly wants them committed.
- Separate preview-only regressions from real public regressions in your summary.
