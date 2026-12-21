#!/usr/bin/env python3
"""브랜치·PR 기준이 CLAUDE.md "작업 규칙"을 따르는지 검사한다.

막는 것
- main에 바로 커밋
- 이미 합쳐진 PR이 있는 브랜치에 다시 커밋(합친 브랜치 재사용)
- main이 아닌 브랜치를 기준으로 PR 열기(`--base`/`-B`, 또는 git config gh-merge-base)

두 곳에서 같은 규칙으로 쓴다.
- Claude Code PreToolUse(Bash) 훅: 인자 없이 실행. stdin JSON의 tool_input.command를 보고 deny + 이유.
  근거: https://code.claude.com/docs/en/hooks
- git pre-commit 훅(`.githooks/pre-commit`): `--git`. 어느 세션·터미널에서 커밋하든 돈다.
  근거: https://git-scm.com/docs/githooks#_pre_commit
PR 기준 선택 순서(--base → gh-merge-base → 기본 브랜치): https://cli.github.com/manual/gh_pr_create
GitHub에 물을 수 없으면(오프라인, gh 없음) 합친 브랜치 검사는 통과시킨다.
"""
import json
import os
import re
import subprocess
import sys

BASE = "main"
START = "git fetch origin && git switch -c claude/<이름> origin/main"
WORKTREE = "git fetch origin && git worktree add .claude/worktrees/<이름> -b claude/<이름> origin/main"


def git(cwd: str, *args: str) -> str:
    r = subprocess.run(["git", "-C", cwd, *args], capture_output=True, text=True)
    return r.stdout.strip()


def merged_pr(cwd: str, branch: str) -> str:
    """이 브랜치에서 이미 합쳐진 PR 번호. 없거나 물을 수 없으면 빈 문자열."""
    try:
        r = subprocess.run(
            ["gh", "pr", "list", "--head", branch, "--state", "merged", "--json", "number", "--jq", ".[0].number // empty"],
            cwd=cwd, capture_output=True, text=True, timeout=4,
        )
    except (OSError, subprocess.TimeoutExpired):
        return ""
    return r.stdout.strip() if r.returncode == 0 else ""


def commit_problem(cwd: str) -> str:
    branch = git(cwd, "branch", "--show-current")
    if not branch:
        return ""
    if branch == BASE:
        return (f"main에 바로 커밋하지 않는다. 새 작업은 `{WORKTREE}`로 작업 폴더를 만들고 그 폴더에서 커밋한다. "
                "이미 고친 변경이 있으면 `git stash -u`로 잠시 빼 두고, 위 명령으로 작업 폴더를 만든 뒤 그 폴더에서 "
                "`git stash pop`으로 꺼낸다. 여러 창이 같이 쓰는 본 폴더에서 브랜치를 바꾸지 않는다. 세션은 그 폴더에서 새로 시작한다.")
    pr = merged_pr(cwd, branch)
    if pr:
        return (f"브랜치 `{branch}`는 PR #{pr}로 이미 main에 합쳐졌다. 합친 브랜치에 다시 커밋하지 않는다. "
                f"`{START}`로 새 브랜치를 만들고 변경을 옮긴다(커밋 안 한 변경은 `git switch -c`가 그대로 가져간다).")
    return ""


def pr_base_problem(cwd: str, command: str) -> str:
    m = re.search(r"(?:\s--base|\s-B)(?:\s+|=)['\"]?([^\s'\"]+)", command)
    if m:
        base = m.group(1)
    else:
        branch = git(cwd, "branch", "--show-current")
        base = git(cwd, "config", f"branch.{branch}.gh-merge-base") if branch else ""
    if base and base != BASE:
        return (f"PR 기준이 `{base}`다. PR은 항상 main으로 연다(`--base main`). "
                f"다른 브랜치를 기준으로 열면 합쳐도 main에 들어가지 않는다.")
    return ""


def command_cwd(command: str, cwd: str) -> str:
    """`cd <경로> && …`로 시작하면 그 경로에서 검사한다."""
    m = re.match(r"\s*cd\s+(['\"]?)([^'\"&;]+)\1\s*(?:&&|;)", command)
    if m:
        return os.path.join(cwd, os.path.expanduser(m.group(2).strip()))
    return cwd


def hook() -> int:
    data = json.load(sys.stdin)
    command = data.get("tool_input", {}).get("command", "")
    cwd = command_cwd(command, data.get("cwd") or os.getcwd())
    reason = ""
    if re.search(r"\bgh\s+pr\s+create\b", command):
        reason = pr_base_problem(cwd, command)
    if not reason and re.search(r"\bgit\s+(?:-C\s+\S+\s+)?commit\b", command):
        reason = commit_problem(cwd)
    if reason:
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--git"]:
        problem = commit_problem(os.getcwd())
        if problem:
            print(problem, file=sys.stderr)
            sys.exit(1)
        sys.exit(0)
    sys.exit(hook())
