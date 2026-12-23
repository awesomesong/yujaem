#!/bin/bash
# PreToolUse(Edit|Write) 훅: 있는 테스트·통과선 파일과 훅 스크립트는 사람만 고친다(harness.md 0절).
# 명단은 scripts/protected_paths.json 하나에 있다. pi-guard(~/.pi/agent/extensions/pi-guard)도 같은 파일을 읽는다.
# tests: 마지막 커밋(HEAD)에 있는 테스트만 막는다(새 테스트 만들기·이번 작업에서 만든 테스트 고치기는 둔다).
# always: 새 파일이어도 막는다(점검을 끄거나 우회할 수 있는 파일: 훅 등록, 점검 명령, 문서·커밋 점검, CI, 이 명단).
# 명단을 읽지 못하면 고치기를 막는다(보호가 조용히 꺼지지 않게).
# 근거: https://code.claude.com/docs/en/hooks-guide "Block edits to protected files", research/harness-hook-examples/report.md
# 한계: Bash(sed -i, 리다이렉트)로 고치는 것은 막지 못한다. 커밋 전 git diff로 사람이 본다.
input=$(cat)
file=$(echo "$input" | jq -r '.tool_input.file_path // empty')
[ -z "$file" ] && exit 0

# 같은 파일을 다르게 적은 경로(./, ../, //, 링크 폴더)를 하나로 맞춘다. 아직 없는 폴더는 있는 데까지만 푼다
real() {
  local dir rest
  dir=$(dirname "$1"); rest=$(basename "$1")
  while [ ! -d "$dir" ] && [ "$dir" != "/" ] && [ "$dir" != "." ]; do rest="$(basename "$dir")/$rest"; dir=$(dirname "$dir"); done
  dir=$(cd "$dir" 2>/dev/null && pwd -P) || return 1
  echo "${dir%/}/$rest"
}

deny() {
  jq -n --arg r "$1" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: $r}}'
  exit 0
}

root=$(cd "${CLAUDE_PROJECT_DIR:-$PWD}" 2>/dev/null && pwd -P)
path=$(real "$file")
if [ -z "$root" ] || [ -z "$path" ]; then deny "고칠 파일의 위치를 알 수 없어 막았다: $file"; fi
rel=${path#"$root/"}

list="$root/scripts/protected_paths.json"
if ! tests=$(jq -er '.tests[]' "$list" 2>/dev/null) || ! always=$(jq -er '.always[]' "$list" 2>/dev/null); then
  deny "보호 파일 명단(scripts/protected_paths.json)을 읽지 못해 고치기를 막았다. 사람이 명단을 확인한다."
fi
why="는 테스트·통과선 파일이라 사람만 고친다(docs/harness/harness.md 0절). 바꿔야 하면 이유를 사용자에게 말하고 사람이 고치게 한다."

# 맥은 대소문자만 다른 경로를 같은 파일로 열어서 대소문자를 무시하고 맞춘다.
# 명단은 한 줄에 하나. <<<는 임시 파일을 못 쓰면 실패해 그냥 통과하므로 for로 돈다(set -f: *를 파일 이름으로 풀지 않게).
# 패턴은 따옴표 없이 써서 셸 case 패턴으로 맞춘다(*는 /도 포함)
shopt -s nocasematch
set -f
IFS=$'\n'
for pat in $always; do
  # shellcheck disable=SC2254
  case "$rel" in $pat) deny "$rel$why" ;; esac
done
for pat in $tests; do
  # shellcheck disable=SC2254
  case "$rel" in
    $pat)
      # HEAD를 읽지 못하면 있는 것으로 보고 막는다
      if ! listing=$(git -C "$root" -c core.quotePath=false ls-tree -r --full-tree --name-only HEAD 2>/dev/null); then deny "$rel$why"; fi
      if printf '%s\n' "$listing" | grep -qixF -- "$rel"; then deny "$rel$why"; fi
      ;;
  esac
done
exit 0
