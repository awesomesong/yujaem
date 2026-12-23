#!/bin/sh
# 만드는 작업 폴더의 커밋 안 한 변경을 검토용 사본으로 옮긴다.
# 변경에 키 파일(.env*, .env.example 제외)이 있으면 강제로 스테이징한 것이어도 사본을 만들기 전에 멈추고, 도중에 실패하면 사본을 지운다.
# 사용: review-copy.sh <만드는 작업 폴더 절대 경로> <사본 경로>
# 지우기: git -C <만드는 작업 폴더> worktree remove --force <사본 경로>
set -eu
if [ $# -ne 2 ] || [ -z "$1" ] || [ -z "$2" ]; then
  echo "사용: review-copy.sh <만드는 작업 폴더 절대 경로> <사본 경로>" >&2; exit 2
fi
src=$1
dst=$2
git -C "$src" rev-parse --show-toplevel >/dev/null

files=$(mktemp); patch=$(mktemp); archive=$(mktemp)
made=0; ok=0
cleanup() {
  rm -f "$files" "$patch" "$archive"
  if [ "$made" = 1 ] && [ "$ok" = 0 ]; then git -C "$src" worktree remove --force "$dst" 2>/dev/null || true; fi
}
trap cleanup EXIT

# 볼 파일: 추적 파일의 변경, 스테이징한 파일(작업 폴더에서 지워도 커밋에 들어간다), 새 파일(추적 안 함, 무시 안 함)
{ git -C "$src" diff HEAD --name-only; git -C "$src" diff --cached --name-only; git -C "$src" ls-files --others --exclude-standard; } >"$files"
keys=$(grep -E '(^|/)\.env' "$files" | grep -vE '(^|/)\.env\.example$' || true)
if [ -n "$keys" ]; then echo "변경에 키 파일이 있어 사본을 만들지 않는다: $keys" >&2; exit 1; fi

git -C "$src" worktree add --detach "$dst" HEAD >/dev/null
made=1
git -C "$src" diff HEAD --binary >"$patch"
if [ -s "$patch" ]; then git -C "$dst" apply --whitespace=nowarn "$patch"; fi
(cd "$src" && git ls-files --others --exclude-standard -z | tar --null -T - -cf "$archive")
tar -xf "$archive" -C "$dst"

left=$(find "$dst" -name .git -prune -o -name '.env*' ! -name .env.example -print)
if [ -n "$left" ]; then echo "사본에 키 파일이 있다: $left" >&2; exit 1; fi
ok=1
echo "$dst"
