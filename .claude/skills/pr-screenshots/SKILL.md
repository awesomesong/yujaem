---
name: pr-screenshots
description: 화면 파일(src/app, src/components, globals.css, DESIGN.md)이 바뀐 브랜치로 PR을 만들거나 그런 PR에 커밋을 더할 때, gh pr create를 실행하기 전에 쓴다. "PR 만들어", "Create PR", "PR에 캡처 넣어 줘", "as-is to-be", "전후 화면 올려 줘"라는 말이 나와도 쓴다. 바꾸기 전(As-is)과 바꾼 뒤(To-be) 화면을 PR 본문에 싣는다.
---

# PR에 As-is·To-be 화면 싣기

리뷰하는 사람이 앱을 띄우지 않고도 무엇이 달라졌는지 보게 한다. 캡처는 `verify` 스킬의 화면 점검이 찍고, 이 스킬은 달라진 곳을 잘라 PR에 올린다. 근거와 참고한 스킬: `research/pr-screenshots-skill/report.md`

## 1. 준비
- `git fetch origin`, 커밋 안 한 변경이 있으면 먼저 커밋한다
- `gh pr create --help`에 `--attach`가 있는지 본다(gh 2.99.0부터). 없으면 사용자에게 `brew upgrade gh`를 부탁한다
- 끝났다는 조건: 화면 파일이 바뀌었고 `--attach`를 쓸 수 있다

## 2. 달라진 곳 자르기
```bash
node .claude/skills/pr-screenshots/scripts/crop-pairs.mjs
```
- 가장 최근 화면 점검에서 휴대폰(390px)·PC(1440px)의 전·후를 비교해 `<점검 폴더>/pr/`에 그림과 `screenshots.md`를 만든다
- 점검이 없거나, '전'이 PR의 시작점이 아니거나, 점검 뒤에 화면 파일이 또 바뀌었으면 멈추고 다시 돌릴 명령을 알려 준다. 앱 띄우기는 `verify` 스킬 2단계
- 출력의 "점검한 화면"에 이 PR이 바꾼 화면이 빠졌으면 알려 준 명령으로 점검을 다시 돌린다
- 점검은 화면을 열었을 때의 모습만 찍는다. 열린 창, 알림, 로그인 뒤 화면, 오류가 바뀌었으면 같은 폭·같은 데이터로 직접 찍어 `<점검 폴더>/manual/`에 두고 더한다(`pr/`는 돌릴 때마다 새로 만든다)
  ```bash
  node .claude/skills/pr-screenshots/scripts/crop-pairs.mjs --pair "로그인 알림, 휴대폰" 전.png 후.png --new "새 화면, 휴대폰" 후.png
  ```
  As-is를 찍지 못했으면 `--new`로 To-be만 싣고, 표 아래에 이유를 한 줄 쓴다
- 끝났다는 조건: `screenshots.md`에 이 PR이 바꾼 화면이 모두 있다. "달라진 곳이 없다"가 맞다면 3~4단계를 건너뛰고 PR "확인" 칸에 그렇게 적는다

## 3. 올리기 전에 그림 열어 보기
저장소가 공개라 올린 그림은 누구나 볼 수 있고, 본문에서 지워도 파일은 남는다. 그래서 `pr/*.png`를 하나씩 Read로 연다.
- 이메일, 실명, 키·토큰, 고객 정보가 보이면 올리지 않는다. 가짜 데이터로 다시 찍는다
- 이번 변경과 상관없는 차이(늦게 뜬 사진, 바뀐 수집 데이터)뿐인 줄은 4단계의 `body.md`에서 뺀다. 스크립트를 다시 돌리면 `screenshots.md`는 처음부터 새로 써진다
- 끝났다는 조건: 남은 그림마다 이번 변경이 보인다

## 4. PR에 올리기
`screenshots.md`와 같은 폴더에 `body.md`를 쓴다. PR 템플릿 칸을 채우고 "화면 (As-is / To-be)" 칸에 `screenshots.md` 내용을 그대로 넣는다. 본문의 `./1-1-before.png`는 `body.md`가 있는 폴더 기준이고, gh가 그림을 올리면서 주소를 바꿔 준다(https://cli.github.com/manual/gh_pr_create). 아래 세 줄은 변수를 이어 쓰므로 한 번에 실행한다.
```bash
P=test-results/verify-ui/시각/pr   # 2단계가 알려 준 폴더로 바꾼다
A=(); for f in $(grep -oE '\./[0-9-]+(before|after)\.png' $P/body.md | sort -u); do A+=(--attach "$P/${f#./}"); done
gh pr create --base main --title "feat(ui): 이 PR의 제목으로 바꾸기" --body-file $P/body.md "${A[@]}"
```
이미 있는 PR이면 `gh pr view <번호> --json body --jq .body`로 지금 본문을 받아 화면 칸만 바꾸고 `gh pr edit <번호> --body-file $P/body.md "${A[@]}"`로 올린다. 사람이 고친 다른 칸은 그대로 둔다.
- 끝났다는 조건: 아래 명령의 결과가 0이다(남은 로컬 주소 없음)
  ```bash
  gh pr view <번호> --json body --jq .body | grep -cF '(./'
  ```

## 완료 기준
- PR 본문에 바뀐 화면마다 As-is·To-be가 있고, 빠진 화면은 이유가 적혀 있다
- 그림 파일이 커밋에 들어가지 않았다(`test-results/`는 `.gitignore`에 있다)
- 화면을 바꾸는 커밋을 더 올렸으면 2단계부터 다시 해 본문 그림을 새것으로 바꿨다
