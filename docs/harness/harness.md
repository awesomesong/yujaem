# 품질 점검 (하네스)

목적: 에이전트가 고칠 때마다 스스로 돌려 보고, 기준 아래면 "완료"라고 하지 않게 한다. 프로토타입 단계라 **지금 필요한 점검만** 먼저 만들고, 사람이 써 본 뒤에 넓힌다.

## 0. 이 문서 쓰는 법
쓰는 절차는 `evidence-first` 스킬. 이 문서에는 무엇을 돌리는지와 통과선만 쓴다.
- 테스트·통과선 파일은 사람만 고친다. 통과하려고 테스트를 끄거나 지우거나 기준을 낮추면 실패. 명단은 `scripts/protected_paths.json` 하나다. Claude 훅·커밋 훅·CI는 `scripts/protected_files.py`로 판정하고, pi는 pi-guard가 같은 명단을 읽는다
- 사람만 할 수 있는 점검(실기기, 느낌·문구)은 '어떻게' 칸에 **사람**으로 적고, 결과를 받기 전에는 완료라고 하지 않는다
- 근거: [AI 1인 개발 워크플로 조사](../../research/ai-solo-dev-workflow/report.md), [하네스 훅 실사례](../../research/harness-hook-examples/report.md)

## 1. 지금 만드는 점검
| 층 | 무엇 | 어떻게 | 언제 |
|---|---|---|---|
| L0 문서 | 지시 파일·기획 문서 사이 같은 문장, 줄 수, 없는 링크·경로 0건 | `python3 scripts/check_docs.py` | 문서·설정을 바꿀 때 (지금 단계) |
| L0 코드 | 타입 오류·린트 위반·안 쓰는 파일과 export 0건 | `pnpm check`(타입 생성 + `tsc --noEmit` + `biome check` + `knip`) | 모든 변경, 커밋 전 |
| L1-화면 | AI 티 규칙·웹 인터페이스 가이드라인 위반 0건. 띄운 앱에서 Tab 이동·화면 폭·제목 단계·대비(axe) | 자동: impeccable 훅, `verify` 스킬(커밋 직전에 Claude가 부름, 근거 [verify 스킬 시험](../../research/verify-skill-test/report.md)). 직접: `web-design-guidelines` 스킬, 사람이 `/impeccable critique` | 화면을 바꿀 때 |
| L1 단위 | DB 마이그레이션 번호 겹침 0건, 분야·지역 거르기, 피드 이어 불러오기, 수집 항목 겹침 막기, 수집 응답 검사(가짜 출처), 무료 판정과 재료비 거르기(재료비 문구가 있는 강좌는 저장되지 않음), 원문 점검 판정(가짜 원문 서버) | `pnpm test`(Vitest) | 모든 변경 |
| L1-완료 | 하신 말과 훅이 시킨 일 전체를 별도 Claude가 실제 결과와 대조해 할 일마다 완료(증거)·안 함·확인 못 함으로 나눔. 나중에 한 말이 먼저 | Stop 훅 `.claude/hooks/completion-check.py`. 안 함·확인 못 함이 있을 때만 Claude가 결과를 대화에 한 번 옮겨 적고 끝낸다(작업을 이어 하지 않음, https://code.claude.com/docs/en/hooks#stop-decision-control). `scripts/completion_records.py`가 저장소 밖 `~/.claude/yujaem/mistakes.db`에 쌓는다(보기 `list`·`show <번호>`). 스킬·훅을 고치기 전에는 추정 원인을 `show`의 원문으로 확인한다. 지난 대화로 시험: `--replay`. 고칠 때 `python3 scripts/test_completion_check.py`와 `test_completion_records.py`(근거 [완료 검사](../../research/completion-check/report.md)) | 파일을 바꾼 턴이 끝날 때 |
| L1-API | 띄운 앱에 잘못된 입력(커서·쿼리·next·비밀값)을 보내 5xx·바깥 주소 리다이렉트·인증 없이 통과 0건 | `api-boundary` 스킬의 `probe-api.mjs`. PostToolUse 훅이 API 경계 파일을 고칠 때 스킬을 알린다(근거 [API 경계 점검](../../research/api-boundary-check/report.md)) | route·서버 액션·수집 출처를 바꿀 때 |
| L1 DB | RLS(사용자가 수집 테이블에 쓰기 실패) | pgTAP, `supabase test db` | DB 마이그레이션 변경 시 |
| L1 계약 | 실제 출처를 불러 응답 모양이 가짜 구현과 같은지, 분야·시·도별 오늘 이후 무료 항목 수, 원문 점검 정확도와 이유별 걸린 수. 어긋나면 가짜 구현과 코드를 고친다(https://martinfowler.com/bliki/ContractTest.html) | 테스트 실행과 분리한 하루 한 번 작업(https://vercel.com/docs/cron-jobs). 서비스 코드 전에는 `research/real-data-volume-check/probe.py`를 손으로 | 매일, 출처를 더할 때 |
| L4 E2E | 스펙 조각의 "끝났다는 점검" 흐름 | `pnpm test:e2e`(Playwright, 휴대폰 390×844·PC 1440×900). 출처는 가짜 구현. 로컬 Supabase가 켜져 있고 `supabase db reset` 직후여야 한다. 개발 서버가 이미 켜져 있으면 `BASE_URL=http://localhost:<포트>` | 조각 완료 전 |

훅(`.claude/settings.json`, 근거는 [하네스 훅 실사례](../../research/harness-hook-examples/report.md)): ① Stop: 이 세션이 지난 Stop(첫 턴은 세션 시작) 뒤에 바꾼 파일만 본다. 그 사이 이 폴더에서 커밋한 파일도 보고(git reflog, https://git-scm.com/docs/git-reflog), 다른 작업이 남긴 변경과 pull·브랜치 이동으로 들어온 커밋은 세지 않는다. 세션 시작 폴더와 입력의 `cwd`(worktree를 따라감) 둘 다 본다. 코드가 바뀌었으면 `pnpm check`·`pnpm test`를 돌리고 실패하면 막는다. 화면 파일(`src/app`·`src/components`, `DESIGN.md`는 앞머리 YAML이 이 세션이 커밋하기 전과 다를 때만. 아래 설명 글은 화면을 바꾸지 않는다)이 바뀌었는데 그 뒤에 만든 `verify` 화면 점검 보고서(`test-results/verify-ui/*/report.md`)가 없거나, 보고서에 이번 변경으로 새로 생긴 '고칠 것'이 있어도 막는다(원래 있던 것과 '판단할 것'은 막지 않는다). 막힌 뒤 다시 끝내려 하면 또 점검하고, 한 턴에 3번까지 막는다. 2번째에는 앞의 수정이 왜 통하지 않았는지부터 확인하게 하고, 3번째에는 남은 실패를 사용자에게 알리고 끝내게 하며, 다음 턴에 같은 파일을 다시 본다(https://code.claude.com/docs/en/hooks#stop-input). E2E는 조각 완료 전에 따로 ② PreToolUse(Edit|Write|NotebookEdit): 0절의 명단에 있는 파일을 고치지 못하게 한다. 새 테스트 파일은 만들 수 있고, 마지막 커밋(HEAD)에 없는 테스트 파일(이번 작업에서 만든 것)은 계속 고칠 수 있다. 다른 worktree의 파일과 링크로 이어진 파일도 막고, 판정하지 못하면 막는다. Bash로 고치는 것은 막지 못해서, 커밋 훅이 알리고 PR에 댓글이 달린다. 고칠 때 `python3 scripts/test_protected_files.py`

CI(`.github/workflows/check.yml`, https://docs.github.com/en/actions): PR과 `main` 푸시마다 L0 문서·L0 코드·L1 단위를 GitHub에서 다시 돌린다. Stop 훅은 내 컴퓨터에서만 돌기 때문이다. E2E·DB 테스트는 로컬 Supabase가 필요해 CI에서 돌리지 않는다. `.github/workflows/pr-title.yml`은 PR 제목, `commit-msg.yml`은 PR의 merge 아닌 커밋 메시지 형식(AGENTS.md "작업 규칙")을 검사한다(https://github.com/amannn/action-semantic-pull-request). 같은 규칙을 PreToolUse(Bash) 훅이 `git commit -m`·`gh pr create|edit --title` 실행 전에 검사해, 어긋나면 이유와 함께 막는다(`scripts/check_commit_msg.py`, https://code.claude.com/docs/en/hooks)

보호 파일 표시(`.github/workflows/protected-files.yml`): PR에서 0절의 명단에 있는 파일이 바뀌면 댓글로 알린다. 막지는 않고, 합치는 사람이 변경을 보고 정한다. 기준 브랜치의 명단과 코드로 돌아서 PR이 이 점검을 바꿔도 그 PR에는 통하지 않는다(https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request_target)

Claude Code는 세션을 시작한 폴더의 `.claude/settings.json`만 읽는다(https://code.claude.com/docs/en/settings). 다른 폴더에서 시작한 세션이 `cd ~/coding/yujaem`으로 들어오면 위 훅과 CLAUDE.md가 없다. yujaem 작업은 이 폴더에서 세션을 시작한다. 그래도 커밋은 git 훅 `.githooks/commit-msg`가 누가 만들든(어느 세션, 터미널, 앱 버튼) 막는다. 클론마다 한 번 `git config core.hooksPath .githooks`(https://git-scm.com/docs/githooks#_commit_msg). PR 제목은 git 훅이 없어 CI가 잡는다

브랜치(`scripts/check_branch.py`): main에 바로 커밋하거나, 이미 합쳐진 PR이 있는 브랜치에 다시 커밋하면 git 훅 `.githooks/pre-commit`(https://git-scm.com/docs/githooks#_pre_commit)과 PreToolUse(Bash) 훅이 막는다. PreToolUse 훅은 `gh pr create`의 기준이 main이 아니면(`--base`, `-B`, `gh-merge-base` 설정, https://cli.github.com/manual/gh_pr_create) 막는다. 합친 브랜치는 `gh pr list --state merged`로 GitHub에 물어 알아내고, 물을 수 없으면 통과시킨다

## 2. 통과선
| 항목 | 통과선 |
|---|---|
| L0, L1, L4 | 100%, 오류·위반 0건 |
통과선 아래면 "완료"라고 하지 않는다.

[완료 판단](../../AGENTS.md#모든-요구사항의-시작재개완료)은 각 검사가 실제로 확인한 범위에 한한다. 예를 들어 문서 링크 검사와 단위 검사 통과는 실제 출처의 응답을 확인한 증거가 아니다. 건너뛴 항목과 남은 확인을 따로 밝힌다. [근거와 한계](../../research/delegating-by-intent/report.md#resume)

## 3. 작업 흐름
단계마다 쓰는 스킬과 스킬 지시가 이 저장소 규칙과 부딪힐 때 따르는 쪽은 [decisions/0003](../decisions/0003-skill-bundles-by-stage.md).
1. 스펙 조각 하나 → 계획 모드로 그 조각만 계획 (계획은 파일로 남기지 않음). 새 조각은 `docs/spec.md`에 쓰고 사람 승인 뒤에 코드
2. [테스트 승인 범위](../../AGENTS.md#ai의-테스트-작성실행-범위-모든-단계)를 확인한다. 새 테스트가 필요하면 승인 후 먼저 작성한다. 구현 뒤 기존 필수 검사 `pnpm test`를 실행한다.
3. 독립 검토(다른 세션이나 `/code-review`). 로그인·저장·DB 권한·외부 입력을 바꾼 조각은 `/security-review`도 → 통과 시 커밋. 이미 main에 있는 코드의 보안 점검은 `/security-review`에 잡히지 않으니 `agent-skills:security-auditor` 에이전트로
4. PR을 만든다. 화면을 바꿨으면 `pr-screenshots` 스킬로 전·후 화면을 싣는다. CI 점검이 통과한 뒤에 합친다
5. 사람에게 멈추고 묻는 경우: 되돌릴 수 없는 행동, 보안, 외부 행동(배포), 스펙과 충돌
