# Yujaem (유잼) — 한국에서 하루하루 재미있게 살아보자!

한국에 사는 20~30대가 오늘 **무료로** 할 수 있는 것(공부, 책, 영화, 전시·공연, 교육, 취업, 요리, 운동·야외, 나들이)을 분야·지역별로 자동 수집해 피드로 알려 주는 서비스. 입장료나 필수 비용이 있는 항목은 보이지 않는다. 지금 단계와 할 일은 `docs/STATE.md`.

이 파일이 이 저장소 규칙의 원본이다. pi·Codex는 이 파일을 바로 읽고, Claude Code는 `CLAUDE.md`의 `@AGENTS.md`로 불러온다(https://code.claude.com/docs/en/memory). 규칙은 여기에만 쓰고, Claude에만 해당하는 것만 `CLAUDE.md`에 쓴다. 아래 Next.js 블록(`BEGIN`~`END`)은 `next dev`가 다시 쓰므로 그 안에는 쓰지 않는다.

## 무엇이 원본인가
| 질문 | 파일 |
|---|---|
| 무엇을 만들고, 언제 완료인가, 어떤 순서로 만드나 | `docs/spec.md` (수용 조건·만드는 순서) |
| 하지 말 것 (화면 문구, 수집한 내용, 코드) | `docs/anti-patterns.md` |
| 기술 스택·수집 규칙 | `docs/tech/` |
| 브라우저 API 연동 | 브라우저에서 유잼과 같은 출처의 JSON API를 연동하거나 변경하기 전에 [공통 요청·응답·오류 처리 규격](docs/tech/api-request.md)을 읽고 해당 기능에 적용한다. |
| 하네스: 품질 점검 단계, 보호 파일, 사람이 멈춰 확인할 때 | `docs/harness/` |
| 구조·기술 결정을 왜 이렇게 했나 (비교한 선택지, 감수한 것) | `docs/decisions/` |
| 화면·디자인 작업 방식 | `docs/design/workflow.md` |
| 사용자에게 확인할 질문, 아직 답 없는 추정 | `docs/QUESTIONS.md` |
| 시장·경쟁·법 근거 | `research/<주제>/` (근거가 필요할 때만). 지난 기획 조사는 `research/archive/` |

## 작업 규칙
- `docs/spec.md`가 '승인'으로 표시되기 전에는 서비스 코드를 쓰지 않는다.
- 완료라고 말하기 전에 `docs/harness/harness.md`의 지금 단계 점검을 돌리고 결과를 보여 준다.
- 작업 방식 문서와 설정(이 파일·`CLAUDE.md`, `docs/harness/`, `docs/tech/`, `docs/design/workflow.md`·`guides/`, `.claude/`)은 `evidence-first` 스킬로 쓴다: 공식 문서·GitHub 실사례를 그 자리에서 열어 확인하고, 에이전트가 구현할 때 열 공식 문서 링크를 그 자리에 둔다.
- 수집 출처 같은 외부 서비스는 인터페이스 뒤에 둔다. 실제 출처 확인은 `docs/harness/harness.md`의 L1 계약 점검으로 구분한다.
- 커밋 메시지와 PR 제목은 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) `type(scope): 설명`. type은 영어(feat, fix, docs, refactor, test, chore, ci, build, perf, style, revert), 설명은 한국어로 무엇을 바꿨는지. 조사·기획 문서는 `docs`, `.claude/`·하네스 설정은 `chore`, `.github/workflows/`는 `ci`. scope는 필요할 때만(예: `feat(feed)`). 커밋 본문에는 왜 바꿨는지. 검사는 `scripts/check_commit_msg.py` 하나로: Claude가 커밋·PR을 만들기 전 훅, 모든 커밋의 git 훅(`.githooks/commit-msg`), PR의 CI(`pr-title.yml`, `commit-msg.yml`).
- 브랜치·작업 폴더: 여러 창이 이 저장소를 같이 쓰므로, 고치는 작업마다 `git fetch origin && git worktree add .claude/worktrees/<이름> -b claude/<이름> origin/main`으로 전용 폴더를 만들고 그 폴더에서 세션을 새로 시작한다([병렬 세션](https://code.claude.com/docs/en/common-workflows)). 본 폴더에서 `cd`만 하면 끝내기 전 점검(Claude Stop 훅, pi `stop-check`)이 본 폴더의 다른 창 변경까지 본다. 본 폴더(`~/coding/yujaem`)는 조회·작업 준비·병합 확인에만 쓴다. 한 폴더에서 고치는 창은 하나다. 새 폴더는 `pnpm install --frozen-lockfile`로 준비하고, 로컬 설정 파일(`.env*`)은 열거나 복사하지 않고 필요하면 사용자에게 부탁한다. 다른 작업과 겹치는 공통 부분은 먼저 작은 PR로 합치거나 한 작업만 맡는다. 개발 서버 포트는 작업마다 정하고, DB를 바꾸는 검사는 한 번에 한 작업만 한다.
- PR은 항상 `--base main`. 합치는 것은 사용자가 직접 하고 방식은 merge(커밋을 모두 남김)다. squash·rebase로 합치지 않는다. 사용자가 커밋을 하나씩 보므로 커밋마다 형식에 맞게 쓴다. 다른 PR이 먼저 합쳐졌으면 최신 main을 내 브랜치에 merge하고 충돌을 푼 뒤 검사를 다시 돌린다(글자 충돌이 없어도). 잠금 파일·자동 생성 파일은 손으로 고치지 않고 명령으로 다시 만든다. 합친 뒤 작업 폴더는 남은 변경을 확인하고 `git worktree remove`로 하나씩 지운다. 합쳐진 브랜치에는 다시 커밋하지 않고 새 브랜치를 만든다. 검사는 `scripts/check_branch.py`(Claude 훅, git `pre-commit` 훅).
- PR 본문은 `.github/pull_request_template.md`의 칸을 채운다. 에이전트는 `gh pr create --body`나 `--body-file`로 본문을 직접 넘기므로 템플릿 칸을 그대로 옮겨 채우고, 해당 없는 칸은 지운다.
- 완료 검사 알림의 번호(`[안 함 #12]`)는 `python3 scripts/completion_records.py show 12`로 본다. 사용자가 "12번 해당 없음"처럼 그 일이 필요 없었다고 말하면 그 말을 이유로 `false-alarm 12 "<이유>"`, 취소하면 `undo 12`. 사용자가 말했을 때만 표시한다: 작업한 AI가 자기 실수를 지우면 기록을 믿을 수 없다.
- 배포, 실서비스 키, 외부 발송은 사람이 직접 한다.
- 고객 실명은 `docs/private/`에만.

## AI의 테스트 작성·실행 범위 (모든 단계)
- AI는 사용자가 명시적으로 요청하거나 승인한 범위에서만 테스트를 작성·추가·변경하거나 선택 검사를 실행한다. 일회성 명령·임시 스크립트·하위 에이전트에도 같다. 기능 구현·리팩터링 요청이나 스킬의 ‘테스트 먼저’ 지시는 테스트 작성 승인이 아니다.
- 승인받은 테스트도 출처를 확인할 수 있는 실제 원본이나 실제 관측 기록만 사용한다. AI가 임의로 만든 입력·응답·기대값, 원본을 조작해 만든 사례, 모의 데이터·가짜 구현으로 테스트를 만들지 않는다. 기대 결과는 확인된 근거와 사용자가 확정한 요구사항에서 정한다.
- 실제 자료나 기대 결과가 부족하면 추정하지 말고 사용자에게 묻는다. 필수 절차가 승인받지 않은 새 테스트를 요구하면 목적·사용할 원본·확인할 결과를 설명하고 승인 전까지 해당 작업만 보류한다. 기존 필수 검사는 그대로 실행하되, 그 통과를 실제 데이터 검증으로 보고하지 않는다. 보호 파일 규칙은 그대로 유지한다. [지침의 적용 범위](https://code.claude.com/docs/en/memory) · [승인 근거](research/delegating-by-intent/report.md)

## 원본 조사와 제로베이스 재설계
- 사용자가 요청한 단계와 산출물까지만 진행한다. 원본 수집은 응답 원문 보존과 무결성 확인까지다. 다음 단계가 필요하면 이유를 알리고 승인을 기다린다.
- 확정된 요구사항, 공식 명세, 실제 원본에서 기대 결과와 품질 기준을 먼저 정한다. 확인한 자료는 재사용하고, 결정에 부족한 근거만 추가로 조사한다. 기존 코드·테스트·출력은 새 설계의 기준이나 정답으로 삼지 않고, 설계 후 연결 지점과 교체 영향을 확인할 때만 본다.
- 리팩터링은 개별 사례마다 분기를 덧붙이기 전에 공통 원인을 찾는다. 대안별로 정확성, 정책 변경 시 수정 범위와 중복, 다른 기능에 미치는 영향, 장애 복구, 처리 시간과 API·DB 호출량을 비교한다. 같은 실제 입력으로 검증한 결과와 미측정 항목을 구분한다.

## 질문 먼저
- 사용자가 말하지 않은 것 중 사용자가 보거나 겪는 것(화면, 문구, 보여 줄 내용, 범위, 수익 방식, 디자인)은 쓰기 전에 질문한다. 추정이 문서에 들어가면 다음 작업이 그것을 사실로 따르기 때문이다.
- 질문은 한 번에 최대 4개. 질문 도구가 있으면 쓴다(Claude Code는 `AskUserQuestion`). 질문만 읽어도 이해되게 쓰고, 추천안이 있으면 첫 번째에 둔다. 다른 스킬이 질문 개수를 다르게 말해도 이 저장소에서는 이 줄을 따른다.
- 답을 못 받으면 `docs/QUESTIONS.md`에 올리고 그 부분은 비워 둔다. 이미 문서에 있는 추정은 `docs/QUESTIONS.md` 순서대로 묻는다.
- 필요한 사실을 허용된 자료로 확인할 수 없거나 사용자만 제공할 수 있는 정보·결정이 빠졌으면 추정으로 채우지 않는다. 확인한 사실, 빠진 정보, 답에 따라 달라지는 결과를 짧게 제시하고 묻는다. 비밀값은 요청하지 않는다. 답이 필요한 부분만 보류한다.
- 필요한 정보가 확인된 뒤에는 사용자 결정에 영향을 주지 않는 구현 세부사항(코드 구조, 파일 배치)을 직접 정한다. [질문·검증 방법](https://code.claude.com/docs/en/best-practices) · [적용 근거](research/delegating-by-intent/report.md)

## 문서 규칙
- 에이전트가 코드에서 알아낼 수 있는 것(파일 구조, 코드 설명)은 문서에 쓰지 않는다.
- 같은 사실은 한 곳에만 쓰고 다른 곳은 링크한다. 한 파일 200줄 이하: CLAUDE.md 공식 권장(https://code.claude.com/docs/en/memory)을 기획 문서에도 쓴다.
- 돈 계산은 `.claude/skills/idea-to-revenue/scripts/unit_economics.py` 결과만 쓴다.
- 문서에는 지금 기획만 쓴다. 바뀐 내용은 폐기·삭제 메모, 날짜·버전 이력 없이 지운다. 지난 기획은 git 기록에서 찾는다. 예외: `docs/decisions/`는 결정의 이유를 남기는 기록이라 지우지 않는다. 결정이 바뀌면 새 번호로 쓰고, 옛 기록의 상태를 '대체됨: 000N'으로 바꾼다. 머리줄의 결정한 사람(GitHub 아이디)은 사람이 정했다고 말했을 때만 적는다(형식은 `docs/decisions/0000-record-decisions-as-adr.md`).
- 새 조사는 `research/<주제>/`에 저장한다: 주제 이름은 영어 소문자-하이픈(예: `harness-hook-examples`), 최종 보고서는 `report.md`, 원자료는 `notes/`. 한글 경로는 `scripts/check_docs.py`가 막는다.
- 금지는 두 곳에만 쓴다: 말·대사·결제·코드는 `docs/anti-patterns.md`, 화면 디자인은 `docs/design/guides/anti-slop.md`. 다른 문서는 지금 하는 것을 긍정형으로 쓴다.
- 기획 결정이 바뀌면 `plan-change` 스킬(`.claude/skills/plan-change/`)로 모든 문서·시안에 반영하고, 옛 흔적 검색 0건을 보여 준 뒤에 완료라고 한다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
