# Bridge And Relay Rules

Applies to:

- `remote/desktop-bridge.mjs`
- `remote/relay-control-plane.mjs`
- `remote/bridge-relay-agent.mjs`
- `remote/start-stack.mjs`
- `remote/public-desktop.sh`
- `remote/refresh-pairing.mjs`

## Design priorities

1. Preserve the documented browser-facing and bridge-facing protocol behavior
2. Keep pairing/routing concerns separate from local app-server concerns
3. Keep bridge-managed local capabilities explicit
4. Avoid mixing routing refactors with unrelated UI work

## Rules

- Keep `/api/mobile/*` and `/v1/sessions/*` semantics backward compatible unless the task explicitly changes them.
- Separate control-plane routing/pairing logic from bridge payload enrichment logic.
- When adding capability handlers, normalize structured errors instead of leaking ad hoc failures.
- Do not make the browser depend on bridge internals directly.
- For desktop-side changes, preserve the assumption that the bridge stays local and the relay agent connects out.
- When changing stack startup behavior, keep root `serve.mjs` and `remote/start-stack.mjs` aligned.

## Extraction guidance

When the backend files grow, prefer extraction by concern:

- control-plane state and routing helpers
- bridge session lifecycle and HTTP helpers
- bridge enrichment and local capability handlers
- relay-agent session binding helpers

## Security note

Do not mix first-pass secret handling or permission model changes with large protocol rewrites in the same branch unless required.
