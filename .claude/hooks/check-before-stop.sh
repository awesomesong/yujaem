#!/bin/bash
# Stop 훅: 이 세션이 지난번 Stop 뒤에 바꾼 파일만 본다.
# - 화면 파일(src/app·src/components, docs/design/DESIGN.md는 앞머리 YAML만)이 바뀌었는데 그 뒤의 verify 보고서가 없으면 막는다(exit 2)
# - 코드·설정이 바뀌었으면 harness.md 점검(L0 코드 + L1 단위)을 돌리고, 실패하면 막는다
# 다른 세션·작업이 남긴 커밋 안 된 변경은 보지 않는다: 바뀐 시각이 이 세션의 기준 시각(지난 Stop, 첫 턴은 세션 시작)보다 뒤인 파일만 센다.
# 폴더: ${CLAUDE_PROJECT_DIR}는 세션을 시작한 폴더에 고정되고 입력의 cwd가 Claude를 따라 worktree로 간다. 둘 다 본다.
# 근거: https://code.claude.com/docs/en/hooks (Stop input, Common input fields, "Worktrees are different", exit 2 = 막기), research/harness-hook-examples/report.md
# E2E(Playwright)는 오래 걸려 여기서 돌리지 않고 조각 완료 전에 돌린다.
input=$(cat)
session=$(echo "$input" | jq -r '.session_id // "unknown"')
cwd=$(echo "$input" | jq -r '.cwd // empty')
transcript=$(echo "$input" | jq -r '.transcript_path // empty')

state_dir="${TMPDIR:-/tmp}/yujaem-stop-hook"
mkdir -p "$state_dir"
state="$state_dir/$session"
now=$(date +%s)
# 기준 시각은 훅이 끝날 때 남긴다: 점검(pnpm check의 타입 생성)이 고친 파일을 다음 턴 변경으로 세지 않게
mark_checked() { date +%s >"$state"; }

# 이미 이 훅 때문에 이어 가는 중이면 다시 막지 않는다(끝없이 막기 방지)
if [ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then mark_checked; exit 0; fi

mtime() { stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0; }

# 기준 시각: 이 세션의 지난 Stop. 첫 턴은 대화 기록의 첫 timestamp(세션 시작), 못 읽으면 기록 파일이 생긴 때
if [ -s "$state" ]; then
  since=$(cat "$state")
else
  since=$(python3 -c '
import json, sys
from datetime import datetime
try:
    for line in open(sys.argv[1]):
        ts = json.loads(line).get("timestamp")
        if ts:
            print(int(datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp())); break
except Exception:
    pass' "$transcript" 2>/dev/null)
  [ -z "$since" ] && [ -n "$transcript" ] && since=$(stat -f %B "$transcript" 2>/dev/null)
  [ -z "$since" ] && since=$now
fi

# 볼 폴더: 세션 시작 폴더와 지금 cwd의 git 최상위(같으면 하나)
roots=$( { git -C "${CLAUDE_PROJECT_DIR:-.}" rev-parse --show-toplevel 2>/dev/null; [ -n "$cwd" ] && git -C "$cwd" rev-parse --show-toplevel 2>/dev/null; } | sort -u)

# 폴더 하나에서 pathspec에 맞고 기준 시각 뒤에 바뀐 커밋 안 된 파일(절대 경로)
changed_since() {
  local root=$1; shift
  git -C "$root" status --porcelain -uall -- "$@" 2>/dev/null | cut -c4- | sed 's/.* -> //' | while read -r f; do
    p="$root/$f"
    # 지운 파일은 잴 시각이 없어, 남아 있는 가장 가까운 폴더가 바뀐 시각으로 본다
    while [ ! -e "$p" ] && [ "$p" != "$root" ]; do p=$(dirname "$p"); done
    [ "$(mtime "$p")" -gt "$since" ] && echo "$root/$f"
  done
}

# DESIGN.md는 앞머리 YAML(scripts/design-tokens.mjs가 src/app/theme.css로 만드는 색·크기·글꼴)이 마지막 커밋과 다를 때만 화면 파일로 센다.
# 아래 설명 글은 사람과 에이전트가 읽는 안내라 화면을 바꾸지 않는다
design_yaml() { awk 'NR == 1 && /^---$/ { y = 1; next } y && /^---$/ { exit } y'; }
design_changed() {
  local root=$1 f=docs/design/DESIGN.md
  [ -n "$(changed_since "$root" "$f")" ] || return 0
  [ "$(git -C "$root" show HEAD:"$f" 2>/dev/null | design_yaml)" != "$(design_yaml <"$root/$f" 2>/dev/null)" ] && echo "$root/$f"
  return 0
}

for root in $roots; do
  # 화면 파일이 바뀌었으면 그 뒤에 verify 스킬의 화면 점검(보고서)이 있어야 끝낼 수 있다 (docs/design/workflow.md 4절)
  ui=$( { changed_since "$root" src/app src/components; design_changed "$root"; } )
  if [ -n "$ui" ]; then
    newest=0
    for f in $ui; do while [ ! -e "$f" ] && [ "$f" != "$root" ]; do f=$(dirname "$f"); done; t=$(mtime "$f"); [ "$t" -gt "$newest" ] && newest=$t; done
    report=$(ls -t "$root"/test-results/verify-ui/*/report.md 2>/dev/null | head -1)
    checked=0
    [ -n "$report" ] && checked=$(mtime "$report")
    if [ "$newest" -gt "$checked" ]; then
      echo "화면 파일을 바꾼 뒤 화면 점검을 하지 않았습니다. verify 스킬을 불러 띄운 앱에서 재고, report.html 경로와 전·후 비교 캡처를 사용자에게 보여 준 뒤 끝내세요." >&2
      echo "바뀐 화면 파일: $(echo "$ui" | sed "s|^$root/||" | tr '\n' ' ')" >&2
      exit 2
    fi
  fi
  # 코드·설정이 바뀌지 않았으면(문서·조사만 바꾼 턴) 넘어간다. research/의 원자료 .json은 코드가 아니라 뺀다
  code=$(changed_since "$root" src e2e scripts '*.ts' '*.json' ':(exclude)research' ':(exclude)docs')
  [ -z "$code" ] && continue
  if ! out=$(cd "$root" && pnpm -s check 2>&1 && pnpm -s test 2>&1); then
    echo "점검 실패: 고친 뒤에 끝내세요 (pnpm check · pnpm test, $root)" >&2
    echo "$out" | tail -40 >&2
    exit 2
  fi
done
mark_checked
exit 0
