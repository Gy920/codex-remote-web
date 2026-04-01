# Remote Web Client Rules

Applies to `app.js`, `index.html`, `styles.css`, `codex-host.js`, and web-facing docs.

## Design priorities

1. Correctness of selected-thread state and transcript rendering
2. Stable send/SSE behavior without stuck or lost UI state
3. Mobile-first usability at `390x844`
4. Compatibility with the existing HTTP + SSE client contract

## Rules

- Keep send, refresh, and SSE behavior understandable; avoid layering multiple recovery experiments into one change.
- Preserve stable row identity for user, assistant, and activity items when editing transcript logic.
- Prefer small helpers around `app.js` state transitions instead of broad rewrites.
- Keep preview data and live data behavior distinct.
- Do not change protocol shapes casually; the browser should keep talking to the existing relay/control-plane contract.
- If a change affects mobile layout, inspect the result at `390x844`.
- If a change affects session restore, send, interrupt, or SSE, require a real-chain smoke before calling it done.

## When touching `app.js`

Check whether the change belongs to one of these buckets:

- transcript rendering
- thread list / thread selection
- composer behavior
- session / device restore
- request sending
- SSE handling
- settings / deploy-facing configuration

If a change crosses multiple buckets, prefer a seam-first edit or at least document the risk clearly.
