#!/usr/bin/env python3

import argparse
import json
from datetime import datetime
from pathlib import Path


DEFAULT_OUTPUT_ROOT = Path("output/remote-web-ui-eval/public-baseline")


def find_result_files(root: Path):
    return sorted(root.glob("*/result.json"))


def load_result(path: Path):
    return json.loads(path.read_text(encoding="utf8"))


def format_delta(old_value, new_value):
    if old_value is None or new_value is None:
        return "n/a"
    if isinstance(old_value, bool) or isinstance(new_value, bool):
        return "changed" if old_value != new_value else "same"
    if isinstance(old_value, (int, float)) and isinstance(new_value, (int, float)):
        delta = new_value - old_value
        if old_value == 0:
            return f"{delta:+}"
        percent = (delta / old_value) * 100
        return f"{delta:+} ({percent:+.1f}%)"
    return "changed" if old_value != new_value else "same"


def build_rows(old_result: dict, new_result: dict):
    pairs = [
        ("preview.domContentLoadedMs", old_result["preview"].get("domContentLoadedMs"), new_result["preview"].get("domContentLoadedMs")),
        ("preview.readyMs", old_result["preview"].get("readyMs"), new_result["preview"].get("readyMs")),
        ("preview.consoleErrorCount", old_result["preview"].get("consoleErrorCount"), new_result["preview"].get("consoleErrorCount")),
        ("real.domContentLoadedMs", old_result["real"].get("domContentLoadedMs"), new_result["real"].get("domContentLoadedMs")),
        ("real.sessionReadyMs", old_result["real"].get("sessionReadyMs"), new_result["real"].get("sessionReadyMs")),
        ("real.threadOpenMs", old_result["real"].get("threadOpenMs"), new_result["real"].get("threadOpenMs")),
        ("real.threadCount", old_result["real"].get("threadCount"), new_result["real"].get("threadCount")),
        ("real.transcriptCount", old_result["real"].get("transcriptCount"), new_result["real"].get("transcriptCount")),
        ("real.consoleErrorCount", old_result["real"].get("consoleErrorCount"), new_result["real"].get("consoleErrorCount")),
    ]
    rows = []
    for label, old_value, new_value in pairs:
        rows.append((label, old_value, new_value, format_delta(old_value, new_value)))
    return rows


def build_report(old_path: Path, new_path: Path, old_result: dict, new_result: dict):
    rows = build_rows(old_result, new_result)
    lines = [
        "# Public UI Baseline Comparison",
        "",
        f"- Generated at: `{datetime.utcnow().isoformat()}Z`",
        f"- Old result: `{old_path}`",
        f"- New result: `{new_path}`",
        "",
        "| Metric | Old | New | Delta |",
        "| --- | ---: | ---: | --- |",
    ]
    for label, old_value, new_value, delta in rows:
        lines.append(f"| `{label}` | `{old_value}` | `{new_value}` | `{delta}` |")
    lines.extend(
        [
            "",
            "## Interpretation",
            "",
            "- Lower times are better for the `*Ms` metrics.",
            "- `threadCount` changes can happen if the remote account state changed between runs.",
            "- `consoleErrorCount` should ideally stay at `0`.",
            "",
        ]
    )
    return "\n".join(lines)


def parse_args():
    parser = argparse.ArgumentParser(description="Compare two public UI baseline runs.")
    parser.add_argument("old_result", nargs="?")
    parser.add_argument("new_result", nargs="?")
    parser.add_argument("--latest", action="store_true", help="Compare the latest two result.json files under the default output root.")
    parser.add_argument("--output", help="Optional markdown output path.")
    parser.add_argument("--output-root", default=str(DEFAULT_OUTPUT_ROOT))
    return parser.parse_args()


def resolve_paths(args):
    if args.latest:
        files = find_result_files(Path(args.output_root))
        if len(files) < 2:
            raise SystemExit("Need at least two baseline results to use --latest")
        return files[-2], files[-1]
    if not args.old_result or not args.new_result:
        raise SystemExit("Provide OLD_RESULT NEW_RESULT or use --latest")
    return Path(args.old_result), Path(args.new_result)


def main():
    args = parse_args()
    old_path, new_path = resolve_paths(args)
    old_result = load_result(old_path)
    new_result = load_result(new_path)
    report = build_report(old_path, new_path, old_result, new_result)
    if args.output:
        Path(args.output).write_text(report + "\n", encoding="utf8")
    print(report)


if __name__ == "__main__":
    main()
