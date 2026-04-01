---
name: "deploy-preview-task"
description: "Use when deploying the standalone remote web repo to Vercel preview or production, or when updating deploy docs and scripts."
---

# Deploy Preview Task

Use this skill for Vercel deploy work in the standalone repo.

## Read first

1. `docs/deploy.md`
2. `README.md`
3. `vercel.json`
4. `scripts/deploy/vercel-preview.sh`
5. `scripts/deploy/vercel-production.sh`

## Core commands

```bash
npm run deploy:preview
npm run deploy:prod
```

## Workflow

1. Check whether the task is preview-only or production-facing.
2. Verify env var names and docs before changing scripts.
3. Keep deploy changes separate from unrelated UI or protocol edits when possible.
4. If you run a deploy, report the resulting URL or clearly say it was not run.

## Guardrails

- Never commit secrets to this repo.
- Keep Vercel-specific behavior documented in `docs/deploy.md`.
- If deployment was not executed, do not imply it was validated live.
