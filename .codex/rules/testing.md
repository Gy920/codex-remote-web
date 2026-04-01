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
