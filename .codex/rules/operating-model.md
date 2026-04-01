# Operating Model

Applies to the whole standalone remote web repo.

## Goals

1. Keep the repo simple and static-first.
2. Preserve compatibility with the existing relay/control-plane protocol.
3. Make UI and deploy work easy to validate locally.

## Rules

- Read the touched file and one neighboring file before editing.
- Prefer additive changes over framework or directory rewrites.
- Keep browser logic in the web repo; do not import or mirror server internals here.
- Use `llm-api-docs.txt` and `docs/protocol.md` as the source of truth for public repo handoff.
- When changing docs, keep them aligned with the actual standalone repo layout.
- Use ASCII by default.

## Hotspots

- `app.js`: client state, transcript rendering, device/session flows, request sending, SSE handling
- `styles.css`: mobile/desktop layout and visual system
- `serve.mjs`: local static serving behavior
- `docs/`: public handoff, deploy, protocol, and debugging guidance

## Change strategy

- UI-only change: validate in `?preview=1` first.
- Connectivity-sensitive change: validate preview mode and a real relay-backed path.
- Deploy/doc change: update the docs in the same patch when user-visible behavior changes.
