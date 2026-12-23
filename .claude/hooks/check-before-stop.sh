#!/bin/bash
# Stop 훅: 이 세션이 지난번 Stop 뒤에 바꾼 파일만 본다.
# - 화면 파일(src/app·src/components, docs/design/DESIGN.md는 앞머리 YAML만)이 바뀌었는데 그 뒤의 verify 보고서가 없거나, 보고서에 새로 생긴 '고칠 것'이 있으면 막는다(exit 2)
# - 코드·설정이 바뀌었으면 harness.md 점검(L0 코드 + L1 단위)을 돌리고, 실패하면 막는다
# 다른 세션·작업이 남긴 변경은 보지 않는다: 바뀐 시각이 이 세션의 기준 시각(지난 Stop, 첫 턴은 세션 시작)보다 뒤인 파일만 센다. 그 사이 이 폴더에서 커밋한 파일도 센다.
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

# 막은 뒤에도 다시 점검하되, 한 턴에 MAX_BLOCKS번까지만 막는다(끝없이 막기 방지).
# Claude Code의 상한(연속 8번)은 Claude가 도구를 쓸 때마다 0으로 돌아가서 여기서 따로 센다.
# stop_hook_active는 다른 Stop 훅이 이어 가게 했을 때도 true라서, 이 훅이 막은 횟수는 파일에 적는다.
MAX_BLOCKS=3
blocks_file="$state.blocks"
blocks=0
if [ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then
  [ -s "$blocks_file" ] && blocks=$(cat "$blocks_file")
else
  rm -f "$blocks_file"
fi
# 상한까지 막았으면 보내 준다. 통과한 것이 아니라서 기준 시각은 남기지 않고, 다음 턴에 같은 파일을 다시 본다
[ "$blocks" -ge "$MAX_BLOCKS" ] && exit 0

# 막는다. 마지막 번에는 더 고치게 하지 않고 실패를 사용자에게 알리게 한다
block() {
  blocks=$((blocks + 1))
  # 횟수를 못 적으면 끝없이 막을 수 있으니 막지 않는다
  echo "$blocks" >"$blocks_file" || exit 1
  [ "$blocks" -eq 2 ] && echo "2번째 막았습니다. 같은 문제가 남았다면 비슷한 수정을 되풀이하지 말고, 앞의 수정이 왜 통하지 않았는지 원인부터 확인한 뒤 고치세요. 테스트나 통과선을 약하게 바꾸거나 점검을 끄지 마세요." >&2
  [ "$blocks" -ge "$MAX_BLOCKS" ] && echo "${MAX_BLOCKS}번째 막았습니다. 위의 지시 대신, 더 고치지 말고 무엇이 아직 실패하는지 사용자에게 그대로 알린 뒤 끝내세요. 완료라고 하지 마세요." >&2
  exit 2
}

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

# 기준 시각 뒤에 이 폴더에서 만들었고 지금 브랜치에 남아 있는 커밋: "<해시> <시각> <커밋하기 전 HEAD>", 최신순.
# $2가 all이면 amend·rebase로 바뀌어 브랜치에 없는 커밋도 낸다.
# 이번에 만든 커밋을 옛 커밋에 합쳤으면(rebase의 fixup·squash) 결과에는 옛 시각만 남으므로, 합쳐진 커밋을 그대로 낸다.
# HEAD의 reflog에는 이 폴더에서 HEAD가 움직인 까닭이 남는다. 직접 만든 커밋만 세고 pull·merge·checkout으로 들어온 남의 커밋은 뺀다.
# rebase는 전에 만든 커밋도 새로 쓰므로, 처음 만든 시각(author date)으로 본다
own_commits() {
  git -C "$1" reflog show HEAD --date=unix --format='%H %at %gd %gs' 2>/dev/null |
    awk 'NR > 1 { print $1, line } { line = $0 } END { if (NR) print "-", line }' | while read -r prev hash authored at action; do
    at=${at#*@\{}; at=${at%\}}
    case "$at" in '' | *[!0-9]*) continue ;; esac
    [ "$at" -gt "$since" ] || break
    case "$action" in
      rebase*'(fixup)'* | rebase*'(squash)'*) git -C "$1" merge-base --is-ancestor "$hash" HEAD 2>/dev/null && squashed=1 ;;
    esac
    case "$action" in
      commit:* | 'commit ('* | cherry-pick:* | revert:*) ;;
      rebase*'(pick)'* | rebase*'(reword)'* | rebase*'(squash)'* | rebase*'(fixup)'* | rebase*'(continue)'* | pull*'(pick)'*) at=$authored ;;
      *) continue ;;
    esac
    [ "$at" -gt "$since" ] || continue
    [ "${2:-}" = all ] || [ -n "${squashed:-}" ] || git -C "$1" merge-base --is-ancestor "$hash" HEAD 2>/dev/null || continue
    echo "$hash $at $prev"
  done
}

# 폴더 하나에서 pathspec에 맞고 기준 시각 뒤에 바뀐 파일: "<바뀐 시각><탭><절대 경로>". 커밋 안 한 것과 이 세션이 커밋한 것 둘 다.
# -z: 한글·공백 경로를 따옴표로 감싸지 않고 그대로 준다 (https://git-scm.com/docs/git-status)
changed_since() {
  local root=$1; shift
  git -C "$root" status --porcelain -z --no-renames -uall -- "$@" 2>/dev/null | while IFS= read -r -d '' entry; do
    f=${entry:3}; p="$root/$f"
    # 지운 파일은 잴 시각이 없어, 남아 있는 가장 가까운 폴더가 바뀐 시각으로 본다
    while [ ! -e "$p" ] && [ "$p" != "$root" ]; do p=$(dirname "$p"); done
    t=$(mtime "$p")
    [ "$t" -gt "$since" ] && printf '%s\t%s\n' "$t" "$root/$f"
  done
  own_commits "$root" | while read -r hash at prev; do
    {
      git -C "$root" diff-tree --root --no-commit-id --name-only --no-renames -r -c -z "$hash" -- "$@" 2>/dev/null
      # amend로 옛 커밋의 변경을 되돌리면 부모와는 차이가 없다. 고쳐 쓰기 전 커밋과도 비교한다(부모가 같으면 amend)
      if [ "$prev" != - ] && [ "$(git -C "$root" rev-parse -q --verify "$hash^" 2>/dev/null)" = "$(git -C "$root" rev-parse -q --verify "$prev^" 2>/dev/null)" ]; then
        git -C "$root" diff-tree --name-only --no-renames -r -z "$prev" "$hash" -- "$@" 2>/dev/null
      fi
    } | while IFS= read -r -d '' f; do
      # 커밋한 내용은 늦어도 커밋할 때 정해졌다. 브랜치를 오가면 파일 시각만 새로 바뀌므로 둘 중 이른 쪽을 쓴다
      # 지운 파일은 위와 같이 남아 있는 가장 가까운 폴더의 시각으로 본다
      p="$root/$f"
      while [ ! -e "$p" ] && [ "$p" != "$root" ]; do p=$(dirname "$p"); done
      t=$(mtime "$p"); [ "$at" -lt "$t" ] && t=$at
      [ "$t" -gt "$since" ] && printf '%s\t%s\n' "$t" "$root/$f"
    done
  done
}

# DESIGN.md는 앞머리 YAML(scripts/design-tokens.mjs가 src/app/theme.css로 만드는 색·크기·글꼴)이 이 세션이 커밋하기 전과 다를 때만 화면 파일로 센다.
# 아래 설명 글은 사람과 에이전트가 읽는 안내라 화면을 바꾸지 않는다
design_yaml() { awk 'NR == 1 && /^---$/ { y = 1; next } y && /^---$/ { exit } y'; }
design_changed() {
  local root=$1 f=docs/design/DESIGN.md base=HEAD changed first
  changed=$(changed_since "$root" "$f")
  [ -n "$changed" ] || return 0
  # 이번에 처음 커밋하기 직전의 HEAD와 비교한다. amend로 되돌린 것도 알아본다
  first=$(own_commits "$root" all | tail -1)
  if [ -n "$first" ]; then base=${first##* }; [ "$base" = - ] && base="${first%% *}^"; fi
  [ "$(git -C "$root" show "$base:$f" 2>/dev/null | design_yaml)" != "$(design_yaml <"$root/$f" 2>/dev/null)" ] && echo "$changed"
  return 0
}

# 두 커밋 사이에 화면이 바뀌었나. DESIGN.md는 design_changed와 같이 앞머리 YAML만 본다
ui_differs() {
  local root=$1 f=docs/design/DESIGN.md
  git -C "$root" diff --quiet "$2" "$3" -- src/app src/components 2>/dev/null
  [ $? -eq 1 ] && return 0
  [ "$(git -C "$root" show "$2:$f" 2>/dev/null | design_yaml)" != "$(git -C "$root" show "$3:$f" 2>/dev/null | design_yaml)" ]
}

# 보고서의 비교 기준(before.sha)에 이번에 커밋한 화면 변경이 이미 들어 있으면, 다시 잴 기준(그 변경 앞의 커밋)을 낸다.
# check-ui.mjs는 보통 main에서 갈라진 곳과 비교한다. --before HEAD로 쟀거나 origin/main이 없어 HEAD와 비교했을 때 생긴다.
# 그 커밋을 나중에 amend해도 알아보게 바뀐 커밋까지 오래된 것부터 본다
ui_rebase() {
  local root=$1 sha marked="" redo
  sha=$(jq -r '.before.sha // empty' "$2" 2>/dev/null)
  [ -n "$sha" ] || return 0
  own_commits "$root" all | awk '{ a[NR] = $0 } END { for (i = NR; i; i--) print a[i] }' | while read -r hash _ prev; do
    [ "$prev" = - ] && continue
    # 화면 변경이 든 커밋을 고쳐 쓰거나 이어서 만든 커밋이면, 처음 기준을 물려받는다
    redo=$(echo "$marked" | awk -v h="$prev" '$1 == h { print $2 }')
    [ -z "$redo" ] && ui_differs "$root" "$prev" "$hash" && redo=$prev
    [ -n "$redo" ] || continue
    marked="$marked
$hash $redo"
    if git -C "$root" merge-base --is-ancestor "$hash" "$sha" 2>/dev/null; then git -C "$root" rev-parse --short "$redo"; break; fi
  done
  return 0
}

# verify 결과(results.json)에서 끝내면 안 되는 이유를 한 줄씩 낸다. 없으면 빈 출력, 못 읽으면 실패.
# 이번 변경이 만든 '고칠 것'(added 중 error)만 본다. 원래 있던 것과 '판단할 것'(warn)은 사람이 정한다(verify 스킬 5절).
# 고치기 전과 비교하지 않은 보고서(before 없음)나, 비교 기준에 이번 커밋이 이미 들어 있는 보고서($2 = 다시 잴 기준)는
# 새로 생긴 것이 '원래 있던 것'으로 적히므로 '고칠 것' 전부를 본다
ui_problems() {
  # -e: 파일이 비어 있으면 출력이 없어 실패로 끝난다(중간에 끊긴 점검을 통과시키지 않게)
  jq -er --arg redo "$2" '
    (.before and $redo == "") as $compared
    | [.results[] | select(.skipped | not)]
    | if length == 0 then "- 잰 화면이 하나도 없음"
      else [.[] | .path as $path
        | (if .after.status >= 500 then "- \($path): HTTP \(.after.status)" else empty end),
          ((if $compared then .added else .added + .still end)[] | select(.level == "error")
            | "- \($path): \(.text) (\(.where))\(if (.detail // "") != "" then " \(.detail)" else "" end)"
              + (if $compared then "" elif $redo != "" then " [비교 기준에 이번 커밋이 들어 있음: 원래 있던 문제면 --before \($redo) 로 다시 재기]" else " [전·후 비교 없음: 원래 있던 문제면 --no-before 없이 다시 재기]" end))]
        | join("\n")
      end' "$1" 2>/dev/null
}

# 줄 단위로 나눈다: 폴더 경로에 공백이 있어도 한 폴더로 본다
IFS=$'\n'
for root in $roots; do
  unset IFS
  # 화면 파일이 바뀌었으면 그 뒤에 verify 스킬의 화면 점검(보고서)이 있어야 끝낼 수 있다 (docs/design/workflow.md 4절)
  ui=$( { changed_since "$root" src/app src/components; design_changed "$root"; } )
  if [ -n "$ui" ]; then
    newest=$(echo "$ui" | cut -f1 | sort -rn | head -1)
    report=$(ls -t "$root"/test-results/verify-ui/*/report.md 2>/dev/null | head -1)
    checked=0
    [ -n "$report" ] && checked=$(mtime "$report")
    if [ "$newest" -gt "$checked" ]; then
      echo "화면 파일을 바꾼 뒤 화면 점검을 하지 않았습니다. verify 스킬을 불러 띄운 앱에서 재고, report.html 경로와 전·후 비교 캡처를 사용자에게 보여 준 뒤 끝내세요." >&2
      echo "바뀐 화면 파일: $(echo "$ui" | cut -f2- | sort -u | while IFS= read -r f; do printf '%s, ' "${f#"$root/"}"; done | sed 's/, $//')" >&2
      block
    fi
    results="$(dirname "$report")/results.json"
    if ! problems=$(ui_problems "$results" "$(ui_rebase "$root" "$results")"); then
      echo "화면 점검 결과(results.json)를 읽지 못했습니다. verify 스킬의 check-ui.mjs를 다시 돌리세요: $(dirname "$report")" >&2
      block
    fi
    if [ -n "$problems" ]; then
      echo "화면 점검에서 이번 변경 때문에 생긴 '고칠 것'이 남았습니다. 고치고 verify 스킬로 다시 잰 뒤 끝내세요 ($report)" >&2
      echo "$problems" | head -20 >&2
      block
    fi
  fi
  # 코드·설정이 바뀌지 않았으면(문서·조사만 바꾼 턴) 넘어간다. research/의 원자료 .json은 코드가 아니라 뺀다
  code=$(changed_since "$root" src e2e scripts '*.ts' '*.json' ':(exclude)research' ':(exclude)docs')
  [ -z "$code" ] && continue
  if ! out=$(cd "$root" && pnpm -s check 2>&1 && pnpm -s test 2>&1); then
    echo "점검 실패: 고친 뒤에 끝내세요 (pnpm check · pnpm test, $root)" >&2
    echo "$out" | tail -40 >&2
    block
  fi
done
mark_checked
exit 0
