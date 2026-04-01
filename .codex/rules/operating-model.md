# Operating Model

Applies to the whole standalone full remote-stack repo.

## Goals

1. Keep the repo simple and script-first.
2. Preserve compatibility across browser, relay/control-plane, and desktop bridge boundaries.
3. Make UI, runtime, and deploy work easy to validate locally.

## Rules

- Read the touched file and one neighboring file before editing.
- Prefer additive changes over framework or directory rewrites.
- Keep browser, relay, and bridge responsibilities clearly separated.
- Use `llm-api-docs.txt` and `docs/protocol.md` as the source of truth for public repo handoff.
- When changing docs, keep them aligned with the actual standalone repo layout.
- Use ASCII by default.

## Hotspots

- `app.js`: client state, transcript rendering, device/session flows, request sending, SSE handling
- `remote/relay-control-plane.mjs`: pairing, routing, SSE delivery, notifications
- `remote/desktop-bridge.mjs`: local app-server bridging and capability handling
- `remote/bridge-relay-agent.mjs`: desktop-side routing between relay and bridge
- `styles.css`: mobile/desktop layout and visual system
- `serve.mjs`: local static serving behavior
- `docs/`: public handoff, deploy, protocol, and debugging guidance

## Change strategy

- UI-only change: validate in `?preview=1` first.
- Connectivity-sensitive change: validate preview mode and a real relay-backed path.
- Relay or bridge change: validate syntax plus the most relevant request flow or health endpoint.
- Deploy/doc change: update the docs in the same patch when user-visible behavior changes.
