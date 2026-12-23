#!/usr/bin/env python3
"""사람만 고치는 파일(scripts/protected_paths.json)인지 판정한다. 규칙은 docs/harness/harness.md 0절.
세 곳에서 같은 판정을 쓴다.
- `--hook`: Claude Code PreToolUse(Edit|Write|NotebookEdit) 훅(.claude/hooks/protect-test-files.sh). 보호 파일이면 deny를 낸다.
  판정하지 못하면 종료 코드 2로 막는다(https://code.claude.com/docs/en/hooks#exit-code-2-behavior-per-event)
- `--staged`: git pre-commit 훅. 커밋에 든 보호 파일을 알려 주기만 한다(사람이 고친 것도 커밋해야 하므로 막지 않는다)
- `--changed`: CI(.github/workflows/protected-files.yml). PR 파일 목록(한 줄에 JSON [상태, 이름, 옛 이름])을 읽어 댓글 글을 낸다
명단의 tests는 마지막 커밋(HEAD)에 있는 파일만, always는 새 파일도 보호한다. 패턴의 *는 /도 포함하고 대소문자는 무시한다(맥 파일 시스템).
pi는 ~/.pi/agent/extensions/pi-guard가 같은 명단을 읽는다. 시험: python3 scripts/test_protected_files.py"""
import fnmatch
import json
import os
import re
import subprocess
import sys
import unicodedata

HERE = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
LIST = os.path.join("scripts", "protected_paths.json")
MARK = "<!-- protected-files -->"
WHY = "는 테스트·통과선 파일이라 사람만 고친다(docs/harness/harness.md 0절). 바꿔야 하면 이유를 사용자에게 말하고 사람이 고치게 한다."


def git(root, *args):
    # git 훅 안에서는 GIT_DIR 같은 변수가 있어 다른 폴더를 물으면 엉뚱한 저장소를 본다
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    return subprocess.run(["git", "-C", root, *args], capture_output=True, check=True, timeout=4, env=env).stdout.decode("utf-8", "surrogateescape")


def same(name):
    return unicodedata.normalize("NFC", name).casefold()


def read_list(root):
    """{"tests": [...], "always": [...]}의 정규식. 명단이 없는 예전 브랜치의 작업 폴더면 이 스크립트 옆의 명단을 쓴다. 깨졌으면 예외"""
    path = os.path.join(root, LIST)
    if not os.path.lexists(path):
        path = os.path.join(HERE, LIST)
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    found = {}
    for key in ("tests", "always"):
        patterns = data[key]
        if not isinstance(patterns, list) or not patterns or not all(isinstance(p, str) and p.strip() for p in patterns):
            raise ValueError(f"{LIST}의 {key}가 잘못됨")
        found[key] = [re.compile(fnmatch.translate(same(p))) for p in patterns]
    return found


def hits(patterns, rel):
    return any(p.match(same(rel)) for p in patterns)


def root_of(path):
    """path가 들어 있는 git 작업 폴더의 최상위. 없으면 None"""
    folder = os.path.dirname(path)
    while True:
        if os.path.lexists(os.path.join(folder, ".git")):
            return folder
        if folder == os.path.dirname(folder):
            return None
        folder = os.path.dirname(folder)


def common_dir(root):
    return os.path.realpath(git(root, "rev-parse", "--path-format=absolute", "--git-common-dir").rstrip("\n"))


def protected(path):
    """이 저장소(다른 worktree 포함)의 보호 파일이면 저장소 안 경로, 아니면 None"""
    # 이 저장소의 .git이 없으면 어느 저장소의 파일인지 가릴 수 없다. 바깥 파일로 보고 통과시키지 않는다
    if not os.path.lexists(os.path.join(HERE, ".git")):
        raise ValueError(f"{HERE}에 .git이 없음")
    # 적힌 경로와 링크를 끝까지 푼 경로를 둘 다 본다: 보호 파일을 가리키는 링크도, 링크로 바뀐 보호 파일도 막는다
    for candidate in dict.fromkeys([os.path.normpath(path), os.path.realpath(path)]):
        root = root_of(candidate)
        if root is None or common_dir(root) != common_dir(HERE):
            continue
        rel = os.path.relpath(candidate, root)
        patterns = read_list(root)
        if hits(patterns["always"], rel):
            return rel
        if hits(patterns["tests"], rel):
            names = git(root, "ls-tree", "-r", "-z", "--full-tree", "--name-only", "HEAD").split("\0")
            if same(rel) in {same(n) for n in names}:
                return rel
    return None


def hook():
    data = json.load(sys.stdin)
    args = data["tool_input"]
    path = args.get("file_path") or args.get("notebook_path")
    if not isinstance(path, str) or not path:
        raise ValueError("고칠 파일의 경로가 없음")
    rel = protected(os.path.join(data.get("cwd") or os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd(), path))
    if rel:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                                                 "permissionDecisionReason": rel + WHY}}, ensure_ascii=False))


def pick(changes, patterns):
    """[(상태, 이름, 옛 이름)]에서 보호 파일의 변경만 [(하는 일, 이름)]으로. 새 테스트는 보호 대상이 아니다"""
    found = []
    for status, name, old in changes:
        new = status in ("added", "copied")
        if status == "renamed" and old and (hits(patterns["always"], old) or hits(patterns["tests"], old)):
            found.append(("이름 바꿈", f"{old} → {name}"))
        elif hits(patterns["always"], name) or (not new and status != "renamed" and hits(patterns["tests"], name)):
            found.append(({"added": "새로 만듦", "copied": "새로 만듦", "removed": "지움"}.get(status, "고침"), name))
    return found


def staged():
    root = git(os.getcwd(), "rev-parse", "--show-toplevel").rstrip("\n")
    out = subprocess.run(["git", "diff", "--cached", "--name-status", "-z", "--no-renames"], capture_output=True, check=True).stdout
    parts = out.decode("utf-8", "surrogateescape").split("\0")
    kinds = {"A": "added", "D": "removed"}
    found = pick([(kinds.get(s, "modified"), n, "") for s, n in zip(parts[::2], parts[1::2])], read_list(root))
    if found:
        lines = "\n".join(f"  - {what}: {name}" for what, name in found)
        print(f"[보호 파일] 사람만 고치는 파일이 이 커밋에 들어 있다. AI가 고쳤다면 사용자에게 알린다.\n{lines}", file=sys.stderr)


def changed():
    found = pick([json.loads(line) for line in sys.stdin if line.strip()], read_list(HERE))
    if not found:
        return
    clean = [(what, re.sub(r"[`\r\n|]", "?", name)) for what, name in found]  # 이름으로 댓글 모양을 깨지 못하게
    print(f"{MARK}\n### ⚠️ 사람만 고치는 파일이 바뀌었습니다 ({len(clean)}개)\n")
    print("테스트·통과선·점검 파일입니다. 점검이 약해지지 않았는지 합치기 전에 아래 파일의 변경을 직접 확인해 주세요.\n")
    room = 50000  # GitHub 댓글은 65,536자까지라 넘치면 개수만 적는다
    for i, (what, name) in enumerate(clean):
        line = f"- {what}: `{name}`"
        room -= len(line) + 1
        if room < 0:
            print(f"- 그 밖에 {len(clean) - i}개")
            break
        print(line)


def main():
    mode = sys.argv[1:]
    if mode == ["--hook"]:
        try:
            hook()
        except Exception as error:  # 판정하지 못하면 통과시키지 않는다
            print(f"보호 파일인지 판정하지 못해 고치기를 막았다({type(error).__name__}: {error}). 사용자에게 알리고, 사람이 {LIST}와 git 상태를 확인한다.", file=sys.stderr)
            return 2
        return 0
    if mode == ["--staged"]:
        staged()
        return 0
    if mode == ["--changed"]:
        changed()
        return 0
    print(__doc__, file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
