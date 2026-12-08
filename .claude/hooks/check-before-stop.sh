#!/bin/bash
# Stop 훅: 코드가 바뀐 채로 턴을 끝내려 하면 harness.md 점검(L0 코드 + L1 단위)을 돌리고, 실패하면 막는다(exit 2).
# 근거: https://code.claude.com/docs/en/hooks (exit 2 = 막기, stop_hook_active), research/harness-hook-examples/report.md
# E2E(Playwright)는 오래 걸려 여기서 돌리지 않고 조각 완료 전에 돌린다.
input=$(cat)
# 이미 이 훅 때문에 이어 가는 중이면 다시 막지 않는다(끝없이 막기 방지)
[ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
# 코드·설정이 바뀌지 않았으면(문서·조사만 바꾼 턴) 넘어간다. research/의 원자료 .json은 코드가 아니라 뺀다
changed=$(git status --porcelain -- src e2e scripts '*.ts' '*.json' ':(exclude)research' ':(exclude)docs' 2>/dev/null)
[ -z "$changed" ] && exit 0

if ! out=$(pnpm -s check 2>&1 && pnpm -s test 2>&1); then
  echo "점검 실패: 고친 뒤에 끝내세요 (pnpm check · pnpm test)" >&2
  echo "$out" | tail -40 >&2
  exit 2
fi
exit 0
