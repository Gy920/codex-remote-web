#!/usr/bin/env python3

import argparse
import importlib.util
import json
import os
import subprocess
import sys
import textwrap
from datetime import datetime, timezone
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_OUTPUT_ROOT = Path("output/remote-web-ui-eval/public-baseline")
DEFAULT_TEMP_ROOT = Path("output/remote-web-ui-eval/.playwright-public-baseline")


def load_public_smoke_defaults():
    smoke_path = SCRIPT_DIR.parent / ".." / "smoke" / "public_git_smoke.py"
    spec = importlib.util.spec_from_file_location("public_git_smoke_defaults", smoke_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load defaults from {smoke_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return {
        "web_url": module.DEFAULT_WEB_URL,
        "control_url": module.DEFAULT_CONTROL_URL,
        "mobile_token": module.DEFAULT_MOBILE_TOKEN,
        "device_id": module.DEFAULT_DEVICE_ID,
    }


def run(command, *, cwd=None, env=None, quiet=False):
    stdout = subprocess.DEVNULL if quiet else None
    stderr = subprocess.DEVNULL if quiet else None
    subprocess.run(command, cwd=cwd, env=env, check=True, stdout=stdout, stderr=stderr)


def ensure_playwright_workspace(temp_root: Path):
    temp_root.mkdir(parents=True, exist_ok=True)

    package_json = temp_root / "package.json"
    if not package_json.exists():
        package_json.write_text(
            textwrap.dedent(
                """
                {
                  "name": "codex-public-ui-baseline",
                  "private": true
                }
                """
            ).strip()
            + "\n",
            encoding="utf8",
        )

    if not (temp_root / "node_modules" / "@playwright" / "test").exists():
        run(["npm", "install", "--no-save", "@playwright/test"], cwd=str(temp_root), quiet=True)

    (temp_root / "pw.config.js").write_text(
        textwrap.dedent(
            """
            module.exports = {
              testDir: ".",
              timeout: 300000,
              use: {
                browserName: "chromium",
                launchOptions: { channel: "chrome" },
                viewport: { width: 1440, height: 960 },
              },
            };
            """
        ).strip()
        + "\n",
        encoding="utf8",
    )


def build_storage_payload(control_url: str, mobile_token: str, device_id: str):
    return {
        "controlUrl": control_url,
        "clientName": "public-ui-baseline",
        "displayName": "Public UI Baseline",
        "mobileToken": mobile_token,
        "selectedDeviceId": device_id,
        "theme": "light",
        "followUpBehavior": "queue",
        "planModeSticky": False,
        "approvalPolicy": "never",
        "sandboxPolicy": "danger-full-access",
        "permissionPreset": "full",
        "threadFilterMode": "all",
        "threadGroupMode": "project",
        "threadSortMode": "updated",
        "threadSeenUpdatedAtById": {},
        "threadUnreadById": {},
        "projectCollapsedByKey": {},
    }


def build_spec(result_json: Path, preview_png: Path, real_png: Path, config: dict[str, str]) -> str:
    storage_payload = json.dumps(
        build_storage_payload(config["control_url"], config["mobile_token"], config["device_id"]),
        ensure_ascii=True,
    )
    return textwrap.dedent(
        f"""
        const {{ test, expect }} = require('@playwright/test');
        const fs = require('fs');

        const resultPath = {str(result_json)!r};
        const previewShot = {str(preview_png)!r};
        const realShot = {str(real_png)!r};
        const previewUrl = {config["preview_url"]!r};
        const realUrl = {config["web_url"]!r};
        const controlUrl = {config["control_url"]!r};
        const storagePayload = {storage_payload};

        function nowIso() {{
          return new Date().toISOString();
        }}

        async function measurePreview(browser) {{
          const context = await browser.newContext({{
            viewport: {{ width: 1440, height: 960 }},
          }});
          const page = await context.newPage();
          const consoleErrors = [];
          page.on('console', (msg) => {{
            if (msg.type() === 'error') consoleErrors.push(msg.text());
          }});

          const started = Date.now();
          await page.goto(previewUrl, {{ waitUntil: 'domcontentloaded' }});
          const domContentLoadedMs = Date.now() - started;
          await page.waitForFunction(() => !!document.querySelector('main'), {{ timeout: 30000 }});
          const readyMs = Date.now() - started;
          const state = await page.evaluate(() => {{
            const client = window.__codexRemoteWebClient || {{}};
            const runtime = client.state || {{}};
            return {{
              title: document.title,
              previewMode: location.search.includes('preview=1') || !!runtime.previewMode,
              mainPresent: !!document.querySelector('main'),
              threadsLabel: document.querySelector('aside')?.textContent?.includes('Threads') || false,
              newThreadLabel: document.querySelector('button[aria-label="New thread"]')?.textContent?.trim() || null,
              settingsLabel: document.querySelector('button[aria-label="Settings"]')?.textContent?.trim() || null,
            }};
          }});
          await page.screenshot({{ path: previewShot, fullPage: true }});
          await context.close();
          return {{
            url: previewUrl,
            startedAt: nowIso(),
            domContentLoadedMs,
            readyMs,
            consoleErrorCount: consoleErrors.length,
            consoleErrors,
            ...state,
          }};
        }}

        async function measureReal(browser) {{
          const context = await browser.newContext({{
            viewport: {{ width: 1440, height: 960 }},
          }});
          await context.addInitScript((payload) => {{
            localStorage.setItem('codex.remote.webclient.v1', JSON.stringify(payload));
          }}, storagePayload);
          const page = await context.newPage();
          const consoleErrors = [];
          page.on('console', (msg) => {{
            if (msg.type() === 'error') consoleErrors.push(msg.text());
          }});

          const started = Date.now();
          await page.goto(realUrl, {{ waitUntil: 'domcontentloaded' }});
          const domContentLoadedMs = Date.now() - started;
          await page.waitForFunction(() => {{
            const state = window.__codexRemoteWebClient?.state;
            return !!(
              state &&
              state.remoteSessionId &&
              Array.isArray(state.allThreads) &&
              state.allThreads.length > 0
            );
          }}, {{ timeout: 90000 }});
          const sessionReadyMs = Date.now() - started;

          const threadToOpen = await page.evaluate(() => {{
            const state = window.__codexRemoteWebClient.state;
            const thread = (state.allThreads || []).find((item) => item && item.id && !item.isSubagent) || state.allThreads?.[0] || null;
            return thread ? {{ id: thread.id, title: thread.title || thread.name || null }} : null;
          }});

          let threadOpenMs = null;
          let selectedThreadId = null;
          let transcriptCount = null;
          let selectedThreadHistoryMode = null;
          if (threadToOpen && threadToOpen.id) {{
            const openStarted = Date.now();
            await page.evaluate(async (threadId) => {{
              await window.loadThread(threadId);
            }}, threadToOpen.id);
            await page.waitForFunction((threadId) => {{
              const state = window.__codexRemoteWebClient.state;
              return state.selectedThreadId === threadId && Array.isArray(state.transcript);
            }}, threadToOpen.id, {{ timeout: 90000 }});
            threadOpenMs = Date.now() - openStarted;
            const openState = await page.evaluate(() => {{
              const state = window.__codexRemoteWebClient.state;
              return {{
                selectedThreadId: state.selectedThreadId || null,
                transcriptCount: Array.isArray(state.transcript) ? state.transcript.length : null,
                selectedThreadHistoryMode: state.selectedThreadHistoryMode || null,
              }};
            }});
            selectedThreadId = openState.selectedThreadId;
            transcriptCount = openState.transcriptCount;
            selectedThreadHistoryMode = openState.selectedThreadHistoryMode;
          }}

          const state = await page.evaluate(() => {{
            const runtime = window.__codexRemoteWebClient.state;
            return {{
              title: document.title,
              controlUrl: runtime.controlUrl || null,
              remoteSessionIdPresent: Boolean(runtime.remoteSessionId),
              remoteSessionId: runtime.remoteSessionId || null,
              selectedDeviceId: runtime.selectedDeviceId || null,
              threadCount: Array.isArray(runtime.allThreads) ? runtime.allThreads.length : null,
              composerDisabled: !!document.querySelector('#prompt-input[disabled]'),
            }};
          }});

          await page.screenshot({{ path: realShot, fullPage: true }});
          await context.close();
          return {{
            url: realUrl,
            startedAt: nowIso(),
            controlUrl,
            domContentLoadedMs,
            sessionReadyMs,
            threadOpenMs,
            consoleErrorCount: consoleErrors.length,
            consoleErrors,
            selectedThreadId,
            transcriptCount,
            selectedThreadHistoryMode,
            ...state,
          }};
        }}

        test('capture public baseline', async ({{ browser }}) => {{
          const preview = await measurePreview(browser);
          const real = await measureReal(browser);
          const result = {{
            generatedAt: nowIso(),
            target: 'public-ui-baseline',
            preview,
            real,
          }};
          fs.writeFileSync(resultPath, JSON.stringify(result, null, 2) + '\\n', 'utf8');
          expect(result.preview.mainPresent).toBeTruthy();
          expect(result.real.remoteSessionIdPresent).toBeTruthy();
          expect(result.real.threadCount).toBeGreaterThan(0);
        }});
        """
    ).strip() + "\n"


def build_run_summary(result: dict, result_dir: Path) -> str:
    preview = result["preview"]
    real = result["real"]
    return textwrap.dedent(
        f"""
        # Public UI Baseline

        - Generated at: `{result["generatedAt"]}`
        - Result JSON: `{result_dir / "result.json"}`
        - Preview screenshot: `{result_dir / "preview.png"}`
        - Real screenshot: `{result_dir / "real.png"}`

        ## Current metrics

        - Preview DCL: `{preview["domContentLoadedMs"]} ms`
        - Preview ready: `{preview["readyMs"]} ms`
        - Preview console errors: `{preview["consoleErrorCount"]}`
        - Real DCL: `{real["domContentLoadedMs"]} ms`
        - Real session ready: `{real["sessionReadyMs"]} ms`
        - Real thread open: `{real["threadOpenMs"]} ms`
        - Real thread count: `{real["threadCount"]}`
        - Real transcript count after open: `{real["transcriptCount"]}`
        - Real console errors: `{real["consoleErrorCount"]}`

        ## Notes

        - `sessionReadyMs` means the public page restored a remote session and loaded a non-empty thread list.
        - `threadOpenMs` means the script opened the first available non-subagent thread and waited for transcript state to exist.
        """
    ).strip() + "\n"


def parse_args(defaults: dict[str, str]):
    parser = argparse.ArgumentParser(description="Capture a repeatable public remote web UI baseline.")
    parser.add_argument("--web-url", default=os.environ.get("CODEX_PUBLIC_WEB_URL", defaults["web_url"]))
    parser.add_argument(
        "--control-url",
        default=os.environ.get("CODEX_PUBLIC_CONTROL_URL", defaults["control_url"]),
    )
    parser.add_argument(
        "--mobile-token",
        default=os.environ.get("CODEX_PUBLIC_MOBILE_TOKEN", defaults["mobile_token"]),
    )
    parser.add_argument(
        "--device-id",
        default=os.environ.get("CODEX_PUBLIC_DEVICE_ID", defaults["device_id"]),
    )
    parser.add_argument("--label", default="public")
    parser.add_argument("--output-root", default=str(DEFAULT_OUTPUT_ROOT))
    parser.add_argument("--temp-root", default=str(DEFAULT_TEMP_ROOT))
    return parser.parse_args()


def main():
    defaults = load_public_smoke_defaults()
    args = parse_args(defaults)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    result_dir = Path(args.output_root) / f"{timestamp}-{args.label}"
    result_dir.mkdir(parents=True, exist_ok=True)

    temp_root = Path(args.temp_root)
    ensure_playwright_workspace(temp_root)

    result_json = (result_dir / "result.json").resolve()
    preview_png = (result_dir / "preview.png").resolve()
    real_png = (result_dir / "real.png").resolve()
    spec_path = temp_root / "public-ui-baseline.spec.js"

    config = {
        "web_url": args.web_url,
        "preview_url": args.web_url.rstrip("/") + "/?preview=1" if not args.web_url.endswith("?preview=1") else args.web_url,
        "control_url": args.control_url,
        "mobile_token": args.mobile_token,
        "device_id": args.device_id,
    }

    spec_path.write_text(build_spec(result_json, preview_png, real_png, config), encoding="utf8")
    run(["npx", "playwright", "test", spec_path.name, "--config=pw.config.js"], cwd=str(temp_root))

    result = json.loads(result_json.read_text(encoding="utf8"))
    (result_dir / "SUMMARY.md").write_text(build_run_summary(result, result_dir), encoding="utf8")

    print(result_dir)
    print(result_json)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.returncode)
