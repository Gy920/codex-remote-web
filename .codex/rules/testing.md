# Testing Rules

Applies to code and docs changes in this repo.

## Default expectation

- Run the smallest meaningful verification step for the area you changed.
- If a meaningful check cannot be run locally, explain the gap.

## Typical verification by area

### Web client logic

- run `npm run check`
- if UI changed, review `?preview=1`
- if mobile UI changed, verify at `390x844`
- if send/session/SSE changed, do a real relay-backed smoke and not just preview mode

### Relay / bridge / agent logic

- run `npm run check`
- if routing or pairing changed, review the relevant endpoint or local stack flow
- if stack startup changed, verify `npm run stack` or explain why it was skipped
- if a desktop-side script changed, mention whether it was only syntax-checked or actually run on a machine with Codex desktop access

### Eval and regression tooling

- run `npm run eval:prepare`
- if baseline scripts changed, describe the command used and resulting artifact path

### Deploy flow

- verify docs and script references stay aligned
- if a deploy script changed, mention whether it was dry-reviewed or actually run

### Docs / handoff files

- confirm paths, URLs, and filenames exist
- if README embeds images, ensure those assets exist in `docs/`

## Always report

- what you verified
- what you did not verify
- why it was skipped
