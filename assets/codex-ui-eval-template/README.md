# Codex UI Eval Template

This tiny workspace exists so remote web UI checks can run against a predictable repo.

## Why this repo exists

- `src/` gives the agent files to inspect.
- `notes/TODO.md` gives search results for `TODO` and `FIXME`.
- `data/` adds a few extra file types for file-list and read actions.
- The repo is safe to modify during evals.

## Suggested eval actions

- list files under `src/`
- search for `TODO`
- search for `FIXME`
- run a few shell commands such as `pwd` and `find . -maxdepth 2 -type f`
- make a tiny temporary change only when running the edit + diff suite
