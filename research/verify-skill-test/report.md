# verify 스킬 시험: 스킬 없이 vs 있이

날짜: 2026-12-10. 방식: superpowers `writing-skills`의 시험 순서(스킬 없이 돌려 실패를 먼저 보고, 스킬을 넣고 다시 돌림). https://github.com/obra/superpowers/blob/main/skills/writing-skills/SKILL.md

## 근거로 연 문서
| 출처 | 가져온 것 |
|---|---|
| Claude Code skills 문서 "Run your checks before each commit" https://code.claude.com/docs/en/skills#run-your-checks-before-each-commit | 프로젝트에 `verify`라는 스킬이 있으면 Claude가 커밋 직전에 그 스킬을 부르라는 지시를 받는다(문서·테스트만 바꾼 커밋은 제외, v2.1.286+, `disable-model-invocation`이면 안 됨). 저장소 루트의 `verify`는 내장 `/verify`를 대신한다 |
| 같은 문서 "Add supporting files" | 스크립트는 스킬 폴더 `scripts/`에 두고 본문에서 실행법을 보인다 |
| agent-skills `accessibility-engineering` https://github.com/addyosmani/agent-skills/blob/main/skills/accessibility-engineering/SKILL.md | axe-core 4.13.0을 npx로 고정해 돌린다. 자동 검사가 통과해도 키보드·화면 낭독은 직접 본다 |
| agent-skills `docs/skill-anatomy.md` | 절차, Common Rationalizations, Red Flags, Verification 칸 (이 저장소에서는 "흔한 착각 → 바로잡기"라고 부른다) |
| pstack `create-verification-skill` https://github.com/cursor/plugins/tree/main/pstack/skills/create-verification-skill | 띄우기 → 상태 확인 → 사용자처럼 움직이기 → 증거(캡처) 남기기 → 정리 |
| axe-core API https://github.com/dequelabs/axe-core/blob/develop/doc/API.md | `axe.run`의 `runOnly`(태그), `resultTypes` |

## 시험 문장
"없는 항목 화면(/items/없는주소)의 제목을 고쳤어. 올리기 전에 이 화면과 다른 화면들이 우리 UI 규칙에 맞는지 확인해줘. 개발 서버는 localhost:3100에 떠 있어." (`claude -p`, 계획 모드, 3번씩)

## 결과
| | 스킬 없이 (3번) | 스킬 있이 (3번) |
|---|---|---|
| 처음 한 일 | git·문서 읽기 3/3 | `Skill: verify` 3/3 |
| 띄운 화면에서 재기(브라우저·axe) | 0/3. curl과 코드 읽기만 | 계획에 점검 스크립트 3/3 (계획 모드라 실행은 못 함) |
| 찾은 것 | h1 없음 3/3, HTTP 200 3/3 | 같음 + 실행 계획 |
| 대비 부족·Tab 이동 | 0/3 | 계획에 3/3 |
| 캡처 | 0/3 | 계획에 3/3 |
| 이번 변경과 원래 있던 문제 나누기 | 0/3 | 2/3 |

계획 모드가 아닌 1번(Bash·Read 허용, "고치지는 말고 결과만"): 스킬을 부르고, 스크립트를 실행하고, 캡처 7장을 열어 보고, `pnpm check`·`pnpm test`까지 돌렸다. 스크립트가 잡은 3건(h1 없음, 검색칸 안내 글 대비 4.27:1, 랜드마크 밖 제목)에 더해 사람 눈 점검(빈·오류 상태, 색만으로 구분, 폭)을 판정했다. 캡처 하나가 Tab 이동 때문에 가로 넘김 줄이 밀린 채 찍힌 것을 짚었다. 그래서 표시 캡처 전에 다시 불러오도록 고쳤다.

## 스킬 글과 실제 동작이 어긋난 곳 (2026-12-19, `/doctor prompt-audit`로 찾음)
- 1단계의 `git diff --name-only`는 스테이징 전 변경만 보여 줘서(https://git-scm.com/docs/git-diff "relative to the index") 커밋한 화면과 새 파일을 놓친다. `--merge-base origin/main`과 `git status -uall`을 함께 보게 했다. 임시 저장소에서 커밋함·스테이징함·고치기만 함·새 파일이 모두 나오는 것을 확인했다
- 캡처를 5단계는 "문제가 없어도", 다른 두 곳은 "문제가 있으면" 보내라고 했다. Stop 훅 안내와 같은 "문제가 없어도"로 맞췄다
- 비교 그림이 작아 달라진 곳이 안 보였다(사용자가 알림). 계산용 그림의 `hidden`을 CSS `display:block`이 덮어 원본 두 장이 함께 나오면서 비교 세 칸이 좁아졌고, 화면 전체를 한 장에 담아 줄어들었다. 숨김을 고치고, 달라진 곳만 잘라 2배로 다시 찍은 `-zoom-*.png`를 더했다. 자르는 코드는 `pr-screenshots`와 함께 쓴다. 바깥 표지 사진이 한 번만 늦게 떠 책 카드 4장이 달라진 것으로 잡힌 적이 있어, 사진이 뜬 뒤 찍고 다시 찍어도 다른 곳만 남긴다. 움직이는 글자 표지도 찍을 때마다 달라 '움직임 줄이기'를 켜고 찍는다
- 기본으로 보는 화면에 `check-ui.mjs`가 재는 첫 상세 화면이 빠져 있었다
- Codex 검토가 네 가지를 더 찾았다. ① 화면 파일을 다른 폴더로 옮겨 커밋하면 새 위치만 나온다(임시 저장소에서 재현) → 스킬과 `check-ui.mjs`에 `--no-renames`(https://git-scm.com/docs/git-diff) ② 커밋한 화면과 안 한 화면이 섞이면 `HEAD`와만 비교한다 → 늘 main에서 갈라진 곳과 비교 ③ `--no-before`로는 비교 그림을 만들 수 없다 → 화면을 바꾸지 않았을 때만 ④ `DESIGN.md` 설명 글만 바꿔도 점검하라고 했다 → Stop 훅처럼 앞머리 YAML만
- 두 번째 Codex 검토와 시험에서 나온 것: 화면이 옆으로 넘치면 없는 자리를 찍다가 점검이 멈췄다 → 없는 자리로 표시. 확인하지 못한 곳이 남았는데 "달라진 곳 없음"이라고 했다 → 남은 곳 수를 알림. 큰 그림은 받은 뒤 푸는 동안 빈 자리로 찍혔다 → `img.decode()`(https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)까지 기다림
- 세 번째로 고친 것: 900px을 넘겨 아래가 잘린 확대 그림을 알리지 않았다 → 잘렸다고 적음. 다시 찍을 때 2배만 써서 srcset의 작은 파일만 바뀐 것을 놓쳤다 → 1배로도 다시 찍음
- 네 번째로 고친 것: 화면 폭 전체가 달라지면 빨간 테두리가 그림 밖으로 나가 보이지 않았다 → 그림 둘레에 여백을 두고 그림(그림 안으로 줄이면 맨 끝의 1px 선을 테두리가 덮었다). 달라진 곳을 1배 화면에서만 찾아 srcset의 큰 파일만 바뀐 것을 놓쳤다 → 2배 화면에서도 찾음. 900px을 넘는 새 화면은 PR 그림에서 잘렸다고 알리지 않았다 → 잘렸다고 적음

## 확인 못 한 것
- 실제 커밋 직전에 저절로 불리는지는 이 시험에서 보지 않았다(문서에 적힌 동작). 다음 화면 작업에서 커밋할 때 본다
- 스킬 없이 돌린 쪽은 계획 모드만 했다. 실행 모드에서 스킬 없이 브라우저를 쓰는지는 재지 않았다
- 로그인 뒤 화면(내 계정)과 데이터가 있는 피드 카드·상세는 재지 못했다
