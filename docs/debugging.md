# Remote Web Debugging

Use these checks when the standalone web client seems stuck or out of sync.

## Preview checks

- `http://127.0.0.1:9312/?preview=1`
- confirm sidebar layout, transcript rendering, composer sizing, and mobile layout at `390x844`

## Real-chain checks

The standalone repo still depends on an external relay/control-plane. Verify:

1. page can restore or create a mobile identity
2. page can attach to a remote session
3. `/events` stays connected long enough to receive responses
4. at least one real request succeeds (`thread/list`, `thread/read`, `turn/start`, or `turn/interrupt`)

## Public deploy checks

Set these env vars before running smoke scripts:

- `CODEX_REMOTE_PUBLIC_WEB_URL`
- `CODEX_REMOTE_PUBLIC_CONTROL_URL`
- `CODEX_REMOTE_PUBLIC_MOBILE_TOKEN`
- `CODEX_REMOTE_PUBLIC_DEVICE_ID`
- optionally `CODEX_REMOTE_PUBLIC_HOST` for SSH deploy checks
