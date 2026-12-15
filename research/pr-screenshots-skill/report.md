# PR에 전·후 화면을 싣는 스킬 근거

질문: 화면이 바뀐 PR에 As-is·To-be 캡처를 어떻게 자동으로 싣나.
결정: 캡처는 `verify` 스킬이 찍은 것을 쓰고, 달라진 곳만 잘라 `gh --attach`로 올린다. 묻지 않고 올리되 그림을 먼저 열어 본다(사용자 선택).

## 실제로 있던 문제
PR 템플릿에 "화면이면 스크린샷"이 있었지만, #60~#74 중 `src/app`·`src/components` 화면 파일이 바뀐 PR 6개(#61, #62, #63, #67, #72, #74)의 본문에 그림이 한 장도 없었다. 주석 속 안내는 빠뜨리기 쉬워 템플릿에 따로 채울 칸을 두었다.

## 공식 문서 (2026-12-15 확인)
| 문서 | 내용 |
|---|---|
| https://cli.github.com/manual/gh_pr_create, https://cli.github.com/manual/gh_pr_edit | `--attach`로 그림·영상을 올리고, 본문이 가리키는 로컬 주소를 올린 주소로 바꾼다. 본문에 없는 파일은 끝에 붙는다. 한 번에 50개까지 |
| https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files | 그림은 10MB까지. 공개 저장소에 올린 파일은 로그인 없이 볼 수 있다 |
| https://code.claude.com/docs/en/skills | `description`을 보고 Claude가 스스로 부른다 |

## 실사례 (2026-12-15 별 수)
| 저장소·스킬 | 별 | 가져온 것 | 다르게 한 것 |
|---|---|---|---|
| getsentry/skills `pr-screenshots` | 1.2k | 마크다운 표, 전·후 같은 네모로 자르기, 픽셀 비교로 안 바뀐 화면 빼기, 올리기 전 그림마다 확인, 커밋이 늘면 다시 찍기 | 그대로인 화면은 그림 없이 이름만 적는다 |
| EveryInc/compound-engineering-plugin `ce-commit-push-pr` | 26k | 본문의 정해진 칸, 전 화면이 없으면 이유 한 줄, 민감한 그림은 흐리게 하지 않고 다시 찍기 | 전 화면을 얻으려고 worktree를 만들지 말라고 하지만, `verify`가 이미 만들어 찍으므로 그 캡처를 쓴다 |
| actualbudget/actual `proving-actual-changes` | 31k | 갈라진 지점을 '전'으로 쓰기, 본문 파일과 그림을 한 폴더에 두기 | CI로 강제하지는 않는다 |
| vercel-labs/before-and-after | 437 | 전·후 그림 높이 맞추기, 올린 뒤 로컬 주소가 남았는지 확인 | 본문 편집 스크립트는 쓰지 않는다 |
| github/awesome-copilot `gh-attach` | 42k | 없음 | 브라우저 로그인 쿠키가 필요해 쓰지 않는다. 공식 `--attach`로 된다 |

별은 저장소 전체의 수다. 글은 옮기지 않고 방식만 참고했다.

## 우리가 정한 값
한 장 높이 480~900px, 화면·폭마다 최대 3곳, PC 최소 폭 640px은 #67 이전 화면(475af77)과 2026-12-15의 main 화면을 비교한 그림을 보고 정했다. 높이 900px을 넘긴 곳 아래는 카드가 밀린 것뿐이어서 싣지 않고 몇 곳인지만 적는다.

## 확인 못 한 것
- 열린 창·알림은 점검이 자동으로 찍지 않을 수 있어 `--pair`로 직접 더해야 한다. 빠뜨려도 막는 장치가 없다
- 이미 있는 PR(#75)에 `gh pr edit --attach`로 올리는 것은 확인했다(본문 주소가 바뀌고 로그인 없이 열림). `gh pr create`로 새 PR을 만들면서 올리는 것은 아직 해 보지 않았다
