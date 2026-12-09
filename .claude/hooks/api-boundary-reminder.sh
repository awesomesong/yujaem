#!/bin/bash
# PostToolUse(Edit|Write) 훅: API 경계 파일(route.ts, 서버 액션, 수집 출처, 피드 커서)을 고치면
# api-boundary 스킬 절차를 Claude에게 알린다. 이미 바뀐 뒤라 막지는 않는다(exit 2 = stderr를 Claude에게 보여 줌).
# 근거: https://code.claude.com/docs/en/hooks "Exit code 2 behavior per event"(PostToolUse: Shows stderr to Claude),
#       research/api-boundary-check/report.md
input=$(cat)
file=$(echo "$input" | jq -r '.tool_input.file_path // empty')
[ -z "$file" ] && exit 0
rel=${file#"${CLAUDE_PROJECT_DIR:-$PWD}/"}

case "$rel" in
  *.test.ts | *.fake.ts) exit 0 ;;
  src/app/*/route.ts | src/app/*/actions.ts | src/lib/collect/sources/*.ts | src/lib/feed.ts | src/lib/feed-db.ts | src/lib/saves-db.ts)
    echo "API 경계 파일($rel)을 고쳤습니다. api-boundary 스킬대로: 바깥 입력 표 → 실패하는 테스트 → 빨강→초록 → node .claude/skills/api-boundary/scripts/probe-api.mjs 실패 0건을 보여 준 뒤 끝내세요." >&2
    exit 2
    ;;
esac
exit 0
