#!/bin/bash
# PreToolUse(Edit|Write|NotebookEdit) 훅: 있는 테스트·통과선 파일과 훅 스크립트는 사람만 고친다(harness.md 0절).
# 명단은 scripts/protected_paths.json, 판정은 scripts/protected_files.py 하나다(커밋 훅·CI와 같이 쓴다).
# python3가 없거나 판정이 실패하면 종료 코드 2로 막는다(보호가 조용히 꺼지지 않게).
# 근거: https://code.claude.com/docs/en/hooks-guide "Block edits to protected files", research/harness-hook-examples/report.md
# 한계: Bash(sed -i, 리다이렉트)로 고치는 것은 막지 못한다. PR 댓글(.github/workflows/protected-files.yml)로 사람이 본다.
python3 "${BASH_SOURCE[0]%/*}/../../scripts/protected_files.py" --hook && exit 0
echo "보호 파일 판정(scripts/protected_files.py)이 실패해 고치기를 막았다. 사용자에게 알린다." >&2
exit 2
