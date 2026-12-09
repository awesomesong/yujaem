#!/bin/bash
# PreToolUse(Edit|Write) 훅: 있는 테스트·통과선 파일과 훅 스크립트는 사람만 고친다(harness.md 0절).
# 점검을 끄거나 우회할 수 있는 파일도 같이 막는다: 훅 등록(settings.json), 점검 명령(package.json),
# DB 테스트(supabase/tests), 문서 점검(check_docs.py), 커밋 메시지 점검(check_commit_msg.py), CI(.github/workflows).
# 새 테스트 파일 만들기는 막지 않는다(테스트 먼저 쓰기).
# 근거: https://code.claude.com/docs/en/hooks-guide "Block edits to protected files", research/harness-hook-examples/report.md
# 한계: Bash(sed -i, 리다이렉트)로 고치는 것은 막지 못한다. 커밋 전 git diff로 사람이 본다.
input=$(cat)
file=$(echo "$input" | jq -r '.tool_input.file_path // empty')
[ -z "$file" ] && exit 0
rel=${file#"${CLAUDE_PROJECT_DIR:-$PWD}/"}

case "$rel" in
  e2e/*.spec.ts | src/*.test.ts | src/**/*.test.ts | playwright.config.ts | vitest.config.ts | knip.json | biome.json | .claude/hooks/* | \
  .claude/settings.json | package.json | supabase/tests/* | scripts/check_docs.py | scripts/check_commit_msg.py | scripts/check_branch.py | scripts/check_branch.py | .githooks/* | .github/workflows/*)
    if [ -e "$file" ]; then
      jq -n --arg f "$rel" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny",
        permissionDecisionReason: ("\($f)는 테스트·통과선 파일이라 사람만 고친다(docs/harness/harness.md 0절). 바꿔야 하면 이유를 사용자에게 말하고 사람이 고치게 한다.")}}'
    fi
    ;;
esac
exit 0
