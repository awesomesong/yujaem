#!/usr/bin/env python3
"""커밋 메시지·PR 제목이 Conventional Commits `type(scope): 설명`인지 검사한다(CLAUDE.md "작업 규칙").

두 곳에서 같은 규칙으로 쓴다.
- Claude Code PreToolUse(Bash) 훅: 인자 없이 실행. stdin JSON의 tool_input.command에서
  `git commit -m`의 첫 줄, `gh pr create|edit --title`을 꺼내 보고, 어긋나면 deny + 이유를 돌려준다.
  메시지를 꺼낼 수 없는 명령(-F 파일, 편집기)은 통과시키고 CI가 잡는다.
  근거: https://code.claude.com/docs/en/hooks (tool_input.command, permissionDecision "deny"는 이유를 Claude에게 보여 준다)
- CI: `--range BASE..HEAD`. 범위의 merge 아닌 커밋 첫 줄을 모두 검사하고, 어긋나면 목록을 찍고 1로 끝난다.
"""
import json
import re
import subprocess
import sys

TYPES = "feat|fix|docs|refactor|test|chore|ci|build|perf|style|revert"
PATTERN = re.compile(rf"^({TYPES})(\([^()\s]+\))?!?: \S")
EXAMPLE = "docs(harness): Stop 훅 조건 고치기"
RULE = f"type(scope): 설명 형식이어야 한다. type은 {TYPES.replace('|', ', ')} 중 하나, 설명은 한국어. 예: {EXAMPLE}"

QUOTED = r"""(?:"((?:[^"\\]|\\.)*)"|'([^']*)')"""
HEREDOC = re.compile(r"<<-?\s*['\"]?(\w+)['\"]?\s*\n(.*?)\n\s*\1\b", re.S)


def first_line(text: str) -> str:
    for line in text.splitlines():
        if line.strip():
            return line.strip()
    return ""


def quoted(m: re.Match) -> str:
    return m.group(1) if m.group(1) is not None else m.group(2)


def extract(command: str) -> list[tuple[str, str]]:
    """명령에서 (무엇, 첫 줄) 목록을 꺼낸다. 못 꺼내면 빈 목록."""
    found = []
    if re.search(r"\bgit\s+(?:-C\s+\S+\s+)?commit\b", command):
        m = re.search(r"(?:\s-m|\s--message)(?:\s+|=)" + QUOTED, command)
        if m:
            body = quoted(m)
            h = HEREDOC.search(command)
            if "$(cat" in body and h:
                body = h.group(2)
            found.append(("커밋 메시지", first_line(body)))
    if re.search(r"\bgh\s+pr\s+(create|edit)\b", command):
        m = re.search(r"(?:\s-t|\s--title)(?:\s+|=)" + QUOTED, command)
        if m:
            found.append(("PR 제목", first_line(quoted(m))))
    return found


def hook() -> int:
    data = json.load(sys.stdin)
    command = data.get("tool_input", {}).get("command", "")
    bad = [(what, line) for what, line in extract(command) if not PATTERN.match(line)]
    if bad:
        what, line = bad[0]
        reason = f"{what} '{line}'가 규칙에 맞지 않는다. {RULE}. 고쳐서 다시 실행한다."
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }}, ensure_ascii=False))
    return 0


def check_range(rev_range: str) -> int:
    out = subprocess.run(
        ["git", "log", "--no-merges", "--format=%h%x09%s", rev_range],
        check=True, capture_output=True, text=True,
    ).stdout
    bad = [line for line in out.splitlines() if not PATTERN.match(line.split("\t", 1)[-1])]
    for line in bad:
        print("규칙에 안 맞는 커밋: " + line.replace("\t", " "))
    if bad:
        print(f"\n{RULE}\n고치는 법: git rebase -i로 메시지를 고치고(reword) 다시 푸시한다.")
        return 1
    print("커밋 메시지 모두 통과")
    return 0


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--range":
        sys.exit(check_range(sys.argv[2]))
    sys.exit(hook())
