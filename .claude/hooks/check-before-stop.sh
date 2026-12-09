#!/bin/bash
# Stop 훅: 코드가 바뀐 채로 턴을 끝내려 하면 harness.md 점검(L0 코드 + L1 단위)을 돌리고, 실패하면 막는다(exit 2).
# 화면 파일이 바뀌었는데 그 뒤의 verify 화면 점검 보고서가 없어도 막는다.
# 근거: https://code.claude.com/docs/en/hooks (exit 2 = 막기, stop_hook_active), research/harness-hook-examples/report.md
# E2E(Playwright)는 오래 걸려 여기서 돌리지 않고 조각 완료 전에 돌린다.
input=$(cat)
# 이미 이 훅 때문에 이어 가는 중이면 다시 막지 않는다(끝없이 막기 방지)
[ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# 화면 파일이 바뀌었으면 그 뒤에 verify 스킬의 화면 점검(보고서)이 있어야 끝낼 수 있다 (docs/design/workflow.md 4절)
mtime() { stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0; }
ui=$(git status --porcelain -uall -- src/app src/components src/lib docs/design/DESIGN.md 2>/dev/null | awk '{print $NF}')
if [ -n "$ui" ]; then
  newest=0
  for f in $ui; do [ -e "$f" ] && t=$(mtime "$f") && [ "$t" -gt "$newest" ] && newest=$t; done
  report=$(ls -t test-results/verify-ui/*/report.md 2>/dev/null | head -1)
  checked=0
  [ -n "$report" ] && checked=$(mtime "$report")
  if [ "$newest" -gt "$checked" ]; then
    echo "화면 파일을 바꾼 뒤 화면 점검을 하지 않았습니다. verify 스킬을 불러 띄운 앱에서 재고, report.html 경로와 전·후 비교 캡처를 사용자에게 보여 준 뒤 끝내세요." >&2
    echo "바뀐 화면 파일: $(echo $ui | tr '\n' ' ')" >&2
    exit 2
  fi
fi
# 코드·설정이 바뀌지 않았으면(문서·조사만 바꾼 턴) 넘어간다. research/의 원자료 .json은 코드가 아니라 뺀다
changed=$(git status --porcelain -- src e2e scripts '*.ts' '*.json' ':(exclude)research' ':(exclude)docs' 2>/dev/null)
[ -z "$changed" ] && exit 0

if ! out=$(pnpm -s check 2>&1 && pnpm -s test 2>&1); then
  echo "점검 실패: 고친 뒤에 끝내세요 (pnpm check · pnpm test)" >&2
  echo "$out" | tail -40 >&2
  exit 2
fi
exit 0
