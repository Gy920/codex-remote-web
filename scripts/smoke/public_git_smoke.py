#!/usr/bin/env python3

import argparse
import os
import shutil
import subprocess
import sys
import textwrap
from pathlib import Path


DEFAULT_WEB_URL = os.environ.get("CODEX_REMOTE_PUBLIC_WEB_URL", "http://127.0.0.1:9312/")
DEFAULT_CONTROL_URL = os.environ.get("CODEX_REMOTE_PUBLIC_CONTROL_URL", "http://127.0.0.1:9250")
DEFAULT_MOBILE_TOKEN = os.environ.get("CODEX_REMOTE_PUBLIC_MOBILE_TOKEN", "")
DEFAULT_DEVICE_ID = os.environ.get("CODEX_REMOTE_PUBLIC_DEVICE_ID", "")
DEFAULT_REPO_ROOT = os.environ.get("CODEX_REMOTE_PUBLIC_SMOKE_REPO_ROOT", str(Path.home() / ".codex-smoke" / "git-surfaces"))


def run(command, *, cwd=None, quiet=False):
    stdout = subprocess.DEVNULL if quiet else None
    stderr = subprocess.DEVNULL if quiet else None
    subprocess.run(command, cwd=cwd, check=True, stdout=stdout, stderr=stderr)


def reset_smoke_repo(repo_root: Path) -> dict[str, str]:
    if repo_root.exists():
        shutil.rmtree(repo_root)
    repo_root.mkdir(parents=True, exist_ok=True)
    origin = repo_root / "origin.git"
    repo = repo_root / "repo"
    worktrees_root = repo_root / "worktrees"
    worktrees_root.mkdir(parents=True, exist_ok=True)

    run(["git", "init", "--bare", str(origin)], quiet=True)
    run(["git", "clone", str(origin), str(repo)], quiet=True)
    run(["git", "-C", str(repo), "config", "user.name", "Codex Smoke"])
    run(["git", "-C", str(repo), "config", "user.email", "codex-smoke@example.com"])
    (repo / "notes.txt").write_text("seed\n", encoding="utf8")
    run(["git", "-C", str(repo), "add", "notes.txt"], quiet=True)
    run(["git", "-C", str(repo), "commit", "-m", "Initial smoke commit"], quiet=True)
    run(["git", "-C", str(repo), "branch", "-M", "main"])
    run(["git", "-C", str(repo), "push", "-u", "origin", "main"], quiet=True)

    worktree = worktrees_root / "agent"
    run(["git", "-C", str(repo), "worktree", "add", "-b", "agent", str(worktree), "main"], quiet=True)
    run(["git", "-C", str(worktree), "config", "user.name", "Codex Smoke"])
    run(["git", "-C", str(worktree), "config", "user.email", "codex-smoke@example.com"])
    run(["git", "-C", str(worktree), "push", "-u", "origin", "agent"], quiet=True)

    return {
        "origin": str(origin),
        "repo": str(repo),
        "worktree": str(worktree),
    }


def ensure_playwright_workspace(temp_root: Path):
    if temp_root.exists():
        shutil.rmtree(temp_root)
    temp_root.mkdir(parents=True, exist_ok=True)
    (temp_root / "package.json").write_text(
        textwrap.dedent(
            """
            {
              "name": "codex-public-git-smoke",
              "private": true
            }
            """
        ).strip()
        + "\n",
        encoding="utf8",
    )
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


def build_storage_payload(web_url, control_url, mobile_token, device_id):
    return textwrap.dedent(
        f"""
        const storagePayload = {{
          controlUrl: {control_url!r},
          clientName: 'git-smoke-public',
          displayName: 'Git Smoke Public',
          mobileToken: {mobile_token!r},
          selectedDeviceId: {device_id!r},
          theme: 'light',
          followUpBehavior: 'queue',
          planModeSticky: false,
          approvalPolicy: 'never',
          sandboxPolicy: 'danger-full-access',
          permissionPreset: 'full',
          threadFilterMode: 'all',
          threadGroupMode: 'project',
          threadSortMode: 'updated',
          threadSeenUpdatedAtById: {{}},
          threadUnreadById: {{}},
          projectCollapsedByKey: {{}},
        }};
        const publicUrl = {web_url!r};
        """
    ).strip()


def basic_spec(config: dict[str, str]) -> str:
    storage = build_storage_payload(
        config["web_url"], config["control_url"], config["mobile_token"], config["device_id"]
    )
    return textwrap.dedent(
        f"""
        const {{ test, expect }} = require('@playwright/test');
        const fs = require('fs');
        const {{ execFileSync }} = require('child_process');

        const smoke = {{
          repoPath: {config["repo_path"]!r},
          worktreePath: {config["worktree_path"]!r},
        }};

        function git(cwd, args) {{
          return execFileSync('git', ['-C', cwd, ...args], {{ encoding: 'utf8' }}).trim();
        }}

        function appendLine(filePath, line) {{
          fs.appendFileSync(filePath, `${{line}}\\n`, 'utf8');
        }}

        test.use({{ browserName: 'chromium', launchOptions: {{ channel: 'chrome' }}, viewport: {{ width: 1440, height: 960 }} }});

        test('public basic git smoke', async ({{ page }}) => {{
          test.setTimeout(240000);
          const stamp = Date.now().toString(36);
          const branchSwitchName = `public-switch-${{stamp}}`;
          const commitMessage = `Public smoke commit ${{stamp}}`;
          const forkBranchName = `public-fork-${{stamp}}`;
          const handoffBranchName = `public-handoff-${{stamp}}`;
          const commitMarker = `public-commit-marker-${{stamp}}`;
          const handoffMarker = `public-handoff-marker-${{stamp}}`;

          {storage}

          const errors = [];
          page.on('console', (msg) => {{
            if (msg.type() === 'error') errors.push(msg.text());
          }});

          await page.addInitScript((payload) => {{
            localStorage.setItem('codex.remote.webclient.v1', JSON.stringify(payload));
          }}, storagePayload);

          await page.goto(publicUrl, {{ waitUntil: 'domcontentloaded' }});
          await page.waitForFunction(() => {{
            const client = window.__codexRemoteWebClient;
            return client && client.state.remoteSessionId && client.state.allThreads.length > 0;
          }}, null, {{ timeout: 90000 }});
          await page.waitForFunction(() => typeof window.createNewThread === 'function', null, {{ timeout: 10000 }});

          await page.evaluate(async (cwd) => {{
            await window.createNewThread({{ cwd }});
          }}, smoke.worktreePath);
          await page.waitForFunction((cwd) => {{
            const state = window.__codexRemoteWebClient.state;
            return (state.selectedThread?.cwd || '') === cwd && Boolean(state.selectedThreadId);
          }}, smoke.worktreePath, {{ timeout: 60000 }});
          const originalThreadId = await page.evaluate(() => window.__codexRemoteWebClient.state.selectedThreadId);

          await page.evaluate(async () => {{
            const input = document.querySelector('#prompt-input');
            input.value = 'Reply with exactly OK';
            input.dispatchEvent(new Event('input', {{ bubbles: true }}));
            await window.sendPrompt();
          }});
          await page.waitForFunction(() => {{
            const transcript = window.__codexRemoteWebClient.state.transcript || [];
            return transcript.some((item) => item.role === 'assistant' && String(item.text || '').trim() === 'OK');
          }}, null, {{ timeout: 120000 }});

          await page.evaluate(async (branchName) => {{
            await window.createAndSwitchThreadBranch(branchName);
          }}, branchSwitchName);
          await page.waitForFunction((branchName) => document.querySelector('#toolbar-branch-button')?.textContent?.includes(branchName), branchSwitchName, {{ timeout: 60000 }});
          expect(git(smoke.worktreePath, ['branch', '--show-current'])).toBe(branchSwitchName);

          appendLine(`${{smoke.worktreePath}}/notes.txt`, commitMarker);
          await page.evaluate(async (message) => {{
            await window.ensureSelectedGitContextLoaded({{ force: true }});
            window.__codexRemoteWebClient.state.gitCommitMessage = message;
            window.__codexRemoteWebClient.state.gitCommitNextStep = 'commit';
            await window.commitSelectedThreadChanges();
          }}, commitMessage);
          expect(git(smoke.worktreePath, ['status', '--short'])).toBe('');
          expect(git(smoke.worktreePath, ['log', '-1', '--pretty=%s'])).toBe(commitMessage);

          await page.evaluate(async (branchName) => {{
            window.__codexRemoteWebClient.state.gitHandoffBranchName = branchName;
            await window.forkSelectedThreadIntoNewWorktree();
          }}, forkBranchName);
          await page.waitForFunction((originalCwd) => {{
            const cwd = window.__codexRemoteWebClient.state.selectedThread?.cwd || '';
            return cwd && cwd !== originalCwd;
          }}, smoke.worktreePath, {{ timeout: 90000 }});
          const forked = await page.evaluate(() => ({{
            threadId: window.__codexRemoteWebClient.state.selectedThreadId,
            cwd: window.__codexRemoteWebClient.state.selectedThread?.cwd || '',
          }}));
          expect(forked.threadId).not.toBe(originalThreadId);
          expect(forked.cwd).toContain(`${{process.env.HOME || '/home/user'}}/.codex/worktrees/`);
          expect(git(forked.cwd, ['branch', '--show-current'])).toBe(forkBranchName);

          await page.evaluate(async (threadId) => {{
            await window.loadThread(threadId);
          }}, forked.threadId);
          await page.waitForFunction(({{ threadId, cwd }}) => {{
            const state = window.__codexRemoteWebClient.state;
            return state.selectedThreadId === threadId && (state.selectedThread?.cwd || '') === cwd;
          }}, forked, {{ timeout: 60000 }});

          appendLine(`${{forked.cwd}}/notes.txt`, handoffMarker);
          await page.evaluate(async (branchName) => {{
            window.__codexRemoteWebClient.state.gitHandoffMode = 'new';
            window.__codexRemoteWebClient.state.gitHandoffBranchName = branchName;
            await window.handoffSelectedThread();
          }}, handoffBranchName);
          await page.waitForFunction((repoPath) => {{
            const state = window.__codexRemoteWebClient.state;
            return (state.selectedThread?.cwd || '') === repoPath;
          }}, smoke.repoPath, {{ timeout: 90000 }});

          expect(git(smoke.repoPath, ['branch', '--show-current'])).toBe(handoffBranchName);
          expect(fs.readFileSync(`${{smoke.repoPath}}/notes.txt`, 'utf8')).toContain(handoffMarker);
          expect(errors, `browser console errors: ${{errors.join('\\n')}}`).toEqual([]);
        }});
        """
    ).strip() + "\n"


def fork_local_spec(config: dict[str, str]) -> str:
    storage = build_storage_payload(
        config["web_url"], config["control_url"], config["mobile_token"], config["device_id"]
    )
    return textwrap.dedent(
        f"""
        const {{ test, expect }} = require('@playwright/test');
        const fs = require('fs');
        const {{ execFileSync }} = require('child_process');

        const smoke = {{
          repoPath: {config["repo_path"]!r},
          worktreePath: {config["worktree_path"]!r},
        }};

        function git(cwd, args) {{
          return execFileSync('git', ['-C', cwd, ...args], {{ encoding: 'utf8' }}).trim();
        }}

        function appendLine(filePath, line) {{
          fs.appendFileSync(filePath, `${{line}}\\n`, 'utf8');
        }}

        test.use({{ browserName: 'chromium', launchOptions: {{ channel: 'chrome' }}, viewport: {{ width: 1440, height: 960 }} }});

        test('public fork-to-local smoke', async ({{ page }}) => {{
          test.setTimeout(240000);
          const stamp = Date.now().toString(36);
          const branchSwitchName = `fork-local-switch-${{stamp}}`;
          const workingMarker = `fork-local-marker-${{stamp}}`;

          {storage}

          const errors = [];
          page.on('console', (msg) => {{
            if (msg.type() === 'error') errors.push(msg.text());
          }});

          await page.addInitScript((payload) => {{
            localStorage.setItem('codex.remote.webclient.v1', JSON.stringify(payload));
          }}, storagePayload);

          await page.goto(publicUrl, {{ waitUntil: 'domcontentloaded' }});
          await page.waitForFunction(() => {{
            const client = window.__codexRemoteWebClient;
            return client && client.state.remoteSessionId && client.state.allThreads.length > 0;
          }}, null, {{ timeout: 90000 }});
          await page.waitForFunction(() => typeof window.createNewThread === 'function', null, {{ timeout: 10000 }});

          await page.evaluate(async (cwd) => {{
            await window.createNewThread({{ cwd }});
          }}, smoke.worktreePath);
          await page.waitForFunction((cwd) => {{
            const state = window.__codexRemoteWebClient.state;
            return (state.selectedThread?.cwd || '') === cwd && Boolean(state.selectedThreadId);
          }}, smoke.worktreePath, {{ timeout: 60000 }});
          const sourceThreadId = await page.evaluate(() => window.__codexRemoteWebClient.state.selectedThreadId);

          await page.evaluate(async () => {{
            const input = document.querySelector('#prompt-input');
            input.value = 'Reply with exactly OK';
            input.dispatchEvent(new Event('input', {{ bubbles: true }}));
            await window.sendPrompt();
          }});
          await page.waitForFunction(() => {{
            const transcript = window.__codexRemoteWebClient.state.transcript || [];
            return transcript.some((item) => item.role === 'assistant' && String(item.text || '').trim() === 'OK');
          }}, null, {{ timeout: 120000 }});

          await page.evaluate(async (branchName) => {{
            await window.createAndSwitchThreadBranch(branchName);
          }}, branchSwitchName);
          expect(git(smoke.worktreePath, ['branch', '--show-current'])).toBe(branchSwitchName);

          appendLine(`${{smoke.worktreePath}}/notes.txt`, workingMarker);
          await page.evaluate(async () => {{
            await window.forkSelectedThreadIntoLocalCheckout();
          }});
          await page.waitForFunction((repoPath) => {{
            const state = window.__codexRemoteWebClient.state;
            return (state.selectedThread?.cwd || '') === repoPath;
          }}, smoke.repoPath, {{ timeout: 90000 }});

          const targetThread = await page.evaluate(() => ({{
            id: window.__codexRemoteWebClient.state.selectedThreadId,
            cwd: window.__codexRemoteWebClient.state.selectedThread?.cwd || '',
          }}));

          expect(targetThread.id).not.toBe(sourceThreadId);
          expect(targetThread.cwd).toBe(smoke.repoPath);
          expect(fs.readFileSync(`${{smoke.repoPath}}/notes.txt`, 'utf8')).toContain(workingMarker);
          expect(git(smoke.repoPath, ['status', '--short'])).toContain('notes.txt');
          expect(errors, `browser console errors: ${{errors.join('\\n')}}`).toEqual([]);
        }});
        """
    ).strip() + "\n"


def parity_spec(config: dict[str, str]) -> str:
    storage = build_storage_payload(
        config["web_url"], config["control_url"], config["mobile_token"], config["device_id"]
    )
    return textwrap.dedent(
        f"""
        const {{ test, expect }} = require('@playwright/test');
        const fs = require('fs');

        const smoke = {{
          worktreePath: {config["worktree_path"]!r},
        }};

        function appendLine(filePath, line) {{
          fs.appendFileSync(filePath, `${{line}}\\n`, 'utf8');
        }}

        test.use({{ browserName: 'chromium', launchOptions: {{ channel: 'chrome' }}, viewport: {{ width: 1440, height: 960 }} }});

        test('public fork-to-worktree parity smoke', async ({{ page }}) => {{
          test.setTimeout(240000);
          const stamp = Date.now().toString(36);
          const branchSwitchName = `parity-switch-${{stamp}}`;
          const commitMessage = `Parity smoke commit ${{stamp}}`;
          const forkBranchName = `parity-fork-${{stamp}}`;
          const committedMarker = `parity-commit-marker-${{stamp}}`;
          const uncommittedMarker = `parity-uncommitted-marker-${{stamp}}`;

          {storage}

          await page.addInitScript((payload) => {{
            localStorage.setItem('codex.remote.webclient.v1', JSON.stringify(payload));
          }}, storagePayload);

          await page.goto(publicUrl, {{ waitUntil: 'domcontentloaded' }});
          await page.waitForFunction(() => {{
            const client = window.__codexRemoteWebClient;
            return client && client.state.remoteSessionId && client.state.allThreads.length > 0;
          }}, null, {{ timeout: 90000 }});
          await page.waitForFunction(() => typeof window.createNewThread === 'function', null, {{ timeout: 10000 }});

          await page.evaluate(async (cwd) => {{
            await window.createNewThread({{ cwd }});
          }}, smoke.worktreePath);
          await page.waitForFunction((cwd) => {{
            const state = window.__codexRemoteWebClient.state;
            return (state.selectedThread?.cwd || '') === cwd && Boolean(state.selectedThreadId);
          }}, smoke.worktreePath, {{ timeout: 60000 }});

          await page.evaluate(async () => {{
            const input = document.querySelector('#prompt-input');
            input.value = 'Reply with exactly OK';
            input.dispatchEvent(new Event('input', {{ bubbles: true }}));
            await window.sendPrompt();
          }});
          await page.waitForFunction(() => {{
            const transcript = window.__codexRemoteWebClient.state.transcript || [];
            return transcript.some((item) => item.role === 'assistant' && String(item.text || '').trim() === 'OK');
          }}, null, {{ timeout: 120000 }});

          await page.evaluate(async (branchName) => {{
            await window.createAndSwitchThreadBranch(branchName);
          }}, branchSwitchName);

          appendLine(`${{smoke.worktreePath}}/notes.txt`, committedMarker);
          await page.evaluate(async (message) => {{
            await window.ensureSelectedGitContextLoaded({{ force: true }});
            window.__codexRemoteWebClient.state.gitCommitMessage = message;
            window.__codexRemoteWebClient.state.gitCommitNextStep = 'commit';
            await window.commitSelectedThreadChanges();
          }}, commitMessage);

          appendLine(`${{smoke.worktreePath}}/notes.txt`, uncommittedMarker);
          await page.evaluate(async (branchName) => {{
            window.__codexRemoteWebClient.state.gitHandoffBranchName = branchName;
            await window.forkSelectedThreadIntoNewWorktree();
          }}, forkBranchName);
          await page.waitForFunction((originalCwd) => {{
            const cwd = window.__codexRemoteWebClient.state.selectedThread?.cwd || '';
            return cwd && cwd !== originalCwd;
          }}, smoke.worktreePath, {{ timeout: 90000 }});
          const forkedCwd = await page.evaluate(() => window.__codexRemoteWebClient.state.selectedThread?.cwd || '');

          const forkedNotes = fs.readFileSync(`${{forkedCwd}}/notes.txt`, 'utf8');
          expect(forkedNotes).toContain(committedMarker);
          expect(forkedNotes).toContain(uncommittedMarker);
        }});
        """
    ).strip() + "\n"


SPEC_BUILDERS = {
    "basic": basic_spec,
    "fork-local": fork_local_spec,
    "parity": parity_spec,
}


def write_spec(temp_root: Path, mode: str, config: dict[str, str]) -> Path:
    spec_path = temp_root / f"git-{mode}.spec.js"
    spec_path.write_text(SPEC_BUILDERS[mode](config), encoding="utf8")
    return spec_path


def run_mode(mode: str, args):
    paths = reset_smoke_repo(Path(args.repo_root))
    temp_root = Path(args.temp_dir)
    ensure_playwright_workspace(temp_root)

    config = {
      "web_url": args.web_url,
      "control_url": args.control_url,
      "mobile_token": args.mobile_token,
      "device_id": args.device_id,
      "repo_path": paths["repo"],
      "worktree_path": paths["worktree"],
    }
    spec_path = write_spec(temp_root, mode, config)
    print(f"[codex-git-smoke] mode={mode}")
    print(f"[codex-git-smoke] repo={paths['repo']}")
    print(f"[codex-git-smoke] worktree={paths['worktree']}")
    run(
        [
            "npx",
            "playwright",
            "test",
            "--config=pw.config.js",
            spec_path.name,
            "--reporter=line",
        ],
        cwd=str(temp_root),
    )


def parse_args():
    parser = argparse.ArgumentParser(description="Run reusable public git/worktree smoke checks for the remote web client.")
    parser.add_argument(
        "--mode",
        choices=["basic", "fork-local", "parity", "all"],
        default="all",
        help="Which git smoke to run.",
    )
    parser.add_argument("--web-url", default=DEFAULT_WEB_URL)
    parser.add_argument("--control-url", default=DEFAULT_CONTROL_URL)
    parser.add_argument(
        "--mobile-token",
        default=DEFAULT_MOBILE_TOKEN,
        help="Remote mobile token. Defaults to CODEX_REMOTE_PUBLIC_MOBILE_TOKEN.",
    )
    parser.add_argument(
        "--device-id",
        default=DEFAULT_DEVICE_ID,
        help="Remote device id. Defaults to CODEX_REMOTE_PUBLIC_DEVICE_ID.",
    )
    parser.add_argument("--repo-root", default=DEFAULT_REPO_ROOT)
    parser.add_argument(
        "--temp-dir",
        default=str(Path("/tmp") / "codex-public-git-smoke"),
        help="Temporary workspace used for generated Playwright files.",
    )
    parser.add_argument(
        "--keep-temp",
        action="store_true",
        help="Keep the generated temporary Playwright workspace after the run.",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    if not args.mobile_token or not args.device_id:
        raise SystemExit(
            "missing remote credentials: set --mobile-token/--device-id or export "
            "CODEX_REMOTE_PUBLIC_MOBILE_TOKEN and CODEX_REMOTE_PUBLIC_DEVICE_ID"
        )
    modes = ["basic", "fork-local", "parity"] if args.mode == "all" else [args.mode]
    try:
        for mode in modes:
            run_mode(mode, args)
    finally:
        if not args.keep_temp:
            shutil.rmtree(args.temp_dir, ignore_errors=True)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        sys.exit(error.returncode)
