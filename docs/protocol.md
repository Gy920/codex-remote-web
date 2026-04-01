# Remote Web Protocol Notes

The standalone web client expects an existing relay/control-plane that preserves the current contracts.

## Browser-facing endpoints

### `GET /api/mobile/me`
Returns the current mobile identity, paired devices, and active sessions.

### `POST /api/mobile/sessions`
Creates a routed remote session bound to a selected paired desktop device.

### `GET /api/mobile/sessions/:id/events`
Server-sent event stream for envelopes produced by the remote session.

### `POST /api/mobile/sessions/:id/request`
Sends an RPC-style request to the selected desktop session.

## Common RPC methods used by the web client

- `thread/list`
- `thread/read`
- `thread/resume`
- `thread/start`
- `turn/start`
- `turn/interrupt`
- git/worktree methods such as `thread/fork`, `thread/archive`, `thread/unarchive`

## Important contract rule

Keep the HTTP + SSE shapes compatible while the bridge/relay still live in the original monorepo. The web repo should evolve against the protocol boundary, not by importing server internals.
