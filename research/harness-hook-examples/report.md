# 하네스 문서·Stop 훅·테스트 보호 훅: 공식 문서와 GitHub 실사례 대조

기준일 2026-12-03. docs/harness/harness.md 0절·1절 훅이 근거에 맞는지 확인.

## 공식 문서 (Claude Code)
- Hooks reference: exit 2 = 막기. Stop 입력에 `stop_hook_active`(이미 훅 때문에 이어 가는 중이면 true) → 확인 안 하면 끝없이 막을 수 있음. 연속 8번 막으면 하네스가 무시하고 턴 종료(`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`). command 훅 기본 제한 시간 600초
- Hooks guide: ① "Block edits to protected files" 예시 = PreToolUse(Edit|Write) + `protect-files.sh`가 경로 패턴이면 exit 2. Bash로도 파일을 바꿀 수 있어 Bash도 걸거나 Stop에서 작업 트리를 검사하라고 안내 ② Stop에 agent 훅 "Verify that all unit tests pass" 예시
- 종료 코드: 0 성공, 2 막기, **그 밖의 코드·실행 실패·시간 초과는 '막지 않는 오류'라 행동이 그대로 진행**(기본이 통과). 고장 시 막으려면 훅에 `"onFailure": "block"`(v2.1.295+)
- Stop에서 exit 0일 때 출력은 Claude에게 보이지 않음(exit 0의 stderr는 Claude가 못 봄)
- 훅을 특정 명령에만: `"if": "Bash(git commit *)"` 같은 권한 규칙 한 개(스크립트 안에서 명령을 파싱하지 않아도 됨)
- 권한 문서: `.git`·`.claude`는 기본 보호 경로라 쓰기에 승인이 필요(bypassPermissions 모드만 건너뜀). 파일 보호는 권한 deny 규칙 `Edit(경로)`로도 가능하고, Bash 출력 리다이렉트(`>`)도 이 규칙으로 검사. `sed -i`·`rm`은 훅이나 Stop의 작업 트리 검사로
- https://code.claude.com/docs/en/hooks , https://code.claude.com/docs/en/hooks-guide , https://code.claude.com/docs/en/permissions

## Anthropic 엔지니어링 (장시간 에이전트, 2025-11-26)
- 기능 목록을 `feature_list.json`으로 두고 에이전트는 `passes` 값만 바꾸게 함. "It is unacceptable to remove or edit tests…"
- Markdown보다 JSON을 모델이 덜 덮어써서 JSON을 씀
- 단위 테스트·curl만으로는 완성으로 착각 → 브라우저 자동화로 사람처럼 확인하게 하자 크게 나아짐
- https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents

## GitHub 실사례 (직접 파일 확인)
| 저장소 | 별 | 무엇 | 막는가 |
|---|---|---|---|
| humanlayer/humanlayer | — | Stop: prebuild → 품질(lint) → 타입체크, 실패 시 exit 2. 커밋된 settings.json엔 훅 등록 없음 | 막음 |
| zammad/zammad | — | Stop: 생성 파일 재생성 + lint(제한 240초), 실패 시 exit 2. PreToolUse(Bash): git commit/push 때 감사 | 막음 |
| spree/spree | 15.9k | PreToolUse(Bash): git commit/push 때만 RuboCop·Biome·타입체크, 실패 시 exit 2. 전체 테스트는 CI 몫이라 훅에서 막음 | 커밋 때 막음 |
| tldraw/tldraw | — | Stop: prettier 정리(`|| true`), PreToolUse: yarn 대신 pnpm 강제 | Stop은 안 막음 |
| prisma/orm | — | PreToolUse: 도구 강제, PostToolUse: 포맷, Stop 비어 있음 | — |
| 0xquinto/bcherny-claude | 364 | Boris Cherny 설정 사본. Stop: "남은 일 있으면 계속" 안내만 | 안 막음 |
| bbtheo/cuplyr | 50 | 테스터 에이전트 전용 PreToolUse: git·sed -i·rm 막음 | 막음 |
| efij/secure-claude-code | 13 | protect-tests.sh: 테스트 경로·`.skip`·`.only`·`eslint-disable` 감지 | 경고만 |
- `protect-tests.sh` 이름의 파일은 23개, 대부분 작은 키트·데모 저장소
- 큰 프로젝트의 Stop·커밋 훅은 빠른 검사(lint·타입체크)를 돌리고, 전체 테스트는 CI로 보냄

## 커뮤니티 주의점 (2차)
- `stop_hook_active` 무시 → 무한 반복. 백그라운드 에이전트를 기다릴 때도 반복 보고(anthropics/claude-code#55754 등)
- 테스트 통과 관문은 "AI가 엉터리 테스트를 썼는지"는 못 잡음 → 완료 관문일 뿐 정답 검사가 아님
- 훅 스크립트 자체를 에이전트가 고칠 수 있음(anthropics/claude-code#11226) → `.claude/hooks/`도 보호 대상
- https://dev.to/ianymu/stop-claude-code-from-lying-about-completion-a-50-line-bash-hook-1g2b , https://codingwithroby.substack.com/p/the-stop-hook-that-wont-let-claude , https://github.com/anthropics/claude-code/issues/11226

## 서브에이전트로 대본 1차 검수 (2026-12-06 확인)
- https://code.claude.com/docs/en/sub-agents: 프로젝트 서브에이전트는 `.claude/agents/`에 두고 버전 관리에 넣는다. 파일은 YAML 머리말 + 마크다운 시스템 프롬프트, 필수는 `name`·`description`. Claude는 description을 보고 맡길지 정하고, "Use the X agent"로 직접 부를 수도 있다
- `tools`를 생략하면 모든 도구를 물려받는다. 읽기만 하게 하려면 `tools: Read, Grep, Glob`(공식 빠른 시작 예). `Bash`를 주면 파일을 바꿀 수 있다고 경고
- 확인 못 한 것: 페이지 뒷부분(약 3분의 2)은 요약으로만 읽음. GitHub에서 대본·카피 검수용 서브에이전트 실사례는 찾지 않음

## Kiwi로 대본 맞춤법 점검 (2026-12-06 확인)
- https://github.com/bab2min/kiwipiepy README와 설치한 kiwipiepy 0.23.2의 `Kiwi.tokenize` 설명: `typos`(`'basic'`, `'continual'`, `'basic_with_continual'`, `'lengthening'` 등)로 오타 교정, `typo_cost_threshold` 기본 2.5, 토큰에 `typo_cost`·`raw_form`이 있다. `Kiwi.space()`로 띄어쓰기 교정
- 직접 시험: "되요", "뵈요", "할께요", "거에요", "몇일", "어떻해"는 오타로 잡지 않았다. `space()`는 "할수→할 수"는 맞히지만 "7시 돼요→7시돼요", "말풍선→말 풍선"처럼 틀린 제안이 잦다. 그래서 자주 틀리는 형태는 정규식 목록으로 오류 처리하고, Kiwi는 의존 명사 앞 띄어쓰기와 오타 후보만 경고로 쓴다
- 확인 못 한 것: 문서 사이트(bab2min.github.io/kiwipiepy)는 글자를 읽지 못했다. 정규식 목록은 국립국어원 규정 조항과 하나하나 대조하지 않았다


## 조각 0에서 훅 만들 때 다시 확인 (2026-12-07)
- https://code.claude.com/docs/en/hooks 다시 열어 봄: exit 2 = 막기, Stop을 연속 8번 막으면 하네스가 넘김(`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`), `onFailure`(v2.1.295+, 지금 2.1.332), PreToolUse는 `permissionDecision: "deny"`로 막음. 새로 본 것: 경로 자리표시자(`${CLAUDE_PROJECT_DIR}`)를 쓰는 훅은 `args`를 두어 셸 없이(exec form) 실행하라고 권함
- 확인 못 한 것: 이번에 연 페이지 글에서 Stop 입력의 `stop_hook_active` 설명은 SubagentStop 문단으로만 찾았다. Stop에도 같은 칸이 오는 것은 12-03 확인 내용을 따름
- 정한 것: Stop 훅은 코드가 바뀐 턴에만 빠른 검사(`pnpm check`·`pnpm test`)를 돌리고 E2E는 뺌(큰 저장소 관행과 같음). 테스트 보호 훅은 있는 파일 고치기만 막고 새 테스트 만들기는 허용(테스트 먼저 쓰기 때문)

## 보호 범위·CI 보완 (2026-12-09)
- 빈틈(직접 입력을 넣어 확인): 보호 훅이 `.claude/settings.json`(훅 등록), `package.json`(점검 명령), `supabase/tests/`(RLS 테스트), `scripts/check_docs.py`를 막지 않았다. 등록 파일을 고치면 훅이 꺼지고, `test` 명령을 바꾸면 Stop 훅 점검을 우회할 수 있다. 그래서 보호 목록에 더함
- https://code.claude.com/docs/en/hooks 다시 열어 봄: PreToolUse는 `permissionDecision: "deny"`로 막는다. `args`가 있으면 셸 없이(exec form) 실행하므로 훅 스크립트에 실행 권한이 있어야 한다(지금 100755)
- Stop 훅의 바뀐 파일 조건 `'*.json'`이 `research/*/notes/*.json` 원자료까지 잡아 조사만 한 턴에도 점검이 돌았다. git pathspec `:(exclude)research`·`:(exclude)docs`로 뺌
- CI: https://github.com/pnpm/action-setup (v6.1.1) README: `packageManager`가 있으면 `version`을 생략한다, pnpm v12까지 지원. https://github.com/actions/setup-node/blob/main/docs/advanced-usage.md: pnpm 캐시는 `pnpm/action-setup` 다음 `setup-node`의 `cache: pnpm`, CI에서는 `--frozen-lockfile`. 최신 태그는 `actions/checkout` v7.0.1, `actions/setup-node` v7.2.0(`gh api .../releases/latest`로 확인)
- 확인 못 한 것: GitHub 실사례 저장소는 이번에 찾지 않았다. `main` 브랜치 보호(점검 통과 필수)는 저장소 설정이라 사람이 켠다

## Stop 훅이 이번 세션 변경만 보게 (2026-12-14)
- 틀린 일: 다른 작업이 메인 폴더에 남긴 커밋 안 된 `src/lib/collect/` 파일 때문에, 문서만 고치거나 설명만 한 턴과 worktree에서 일한 턴까지 화면 점검을 요구하며 막혔다. 원인 둘: `git status` 전체를 봄, 화면 범위에 `src/lib`(화면 없는 수집 코드)가 들어 있어 verify 스킬 범위(`src/app`·`src/components`·`globals.css`)와 달랐음
- https://code.claude.com/docs/en/hooks 다시 열어 봄: 공통 입력에 `session_id`·`transcript_path`·`cwd`. "Worktrees are different": `${CLAUDE_PROJECT_DIR}`는 세션을 시작한 폴더에 남고 `cwd`가 worktree를 따라간다. `transcript_path`는 늦게 쓰일 수 있어 이번 턴 내용은 없을 수 있다(첫 줄의 시각은 쓸 수 있음). Stop을 연속 8번 막으면 넘김
- 정한 것: 세션마다 Stop이 끝난 시각을 `$TMPDIR/yujaem-stop-hook/<session_id>`에 남기고, 그 뒤에 바뀐(mtime) 커밋 안 된 파일만 센다. 지운 파일은 잴 시각이 없어 남아 있는 가장 가까운 폴더가 바뀐 시각으로 본다. 첫 턴은 대화 기록의 첫 `timestamp`. 막았을 때는 시각을 남기지 않아 다음 Stop도 같은 파일을 본다. `settings.json`(보호 파일)은 바꾸지 않으려고 턴 시작 훅 대신 지난 Stop 시각을 쓴다
- 시험(가짜 저장소·가짜 pnpm, 14가지): 세션 전 변경만 → 통과, 수집 코드만 → 점검만, 문서만 → 통과, 화면 고침 → 막힘, verify 보고서가 더 새것 → 통과, 테스트 실패 → 막힘, worktree(cwd)에서 화면 고침 → 막힘, 다른 세션 첫 턴 → 통과, 코드 파일을 지우고 테스트 실패 → 막힘. 실제 메인 폴더(남은 HTML 문자 작업)에 대고 → 통과
- 한계: 같은 폴더에서 다른 세션이 같은 시간에 고친 파일도 센다. 사람이 턴 사이에 고친 파일도 다음 턴 변경으로 센다. 지운 파일이 있던 폴더에 다른 작업이 파일을 만들거나 지워도 그 폴더의 시각이 바뀌어, 전에 지운 파일을 이번 턴 변경으로 셀 수 있다

## 막은 뒤 다시 점검하기 (2026-12-19)
- 틀린 일: `stop_hook_active`가 true면 점검 없이 통과하고 기준 시각까지 남겨, 막힌 뒤 고치지 않아도 끝낼 수 있었고 다음 턴에도 그 파일을 보지 않았다
- https://code.claude.com/docs/en/hooks#stop-input : `stop_hook_active`는 풀리지 않을 조건으로 계속 막지 않게 확인하라고 준 값이다. 연속 8번 상한은 Claude가 도구를 부를 때마다 0으로 돌아간다 → 고치며 반복하는 경우에는 이 상한에 기댈 수 없어 훅이 직접 센다
- 공식과 다른 점: https://code.claude.com/docs/en/hooks-guide 의 예시는 true면 바로 통과시킨다. 그대로 쓰면 고친 결과를 확인하지 못해, 횟수 상한으로 끝없이 막기를 피한다
- 실사례: extenda/actions(별 34) `verify-on-stop.sh`는 기본 3번째 실패에 보내 주고, Cerid-AI/cerid-ai(별 3) `stop-verify.sh`는 2번 막고 새 턴에 다시 센다. caelum29/chrome-bookmarks-mcp(별 1) `verify-gate.sh`는 3번 실패하면 보내 준다
- 정한 것: 한 턴에 3번까지 막고, 3번째에는 실패를 사용자에게 알리게 한다(데스크톱 앱은 `systemMessage`를 보여 주지 않는다). 통과하지 못했으면 기준 시각을 남기지 않는다
- 2번째에는 원인부터 확인하고 테스트를 약하게 바꾸지 말라고 안내한다. 실사례: extenda/actions "Fix the code, not the tests", caelum29/chrome-bookmarks-mcp "do not weaken tests". 2번째부터 원인 확인을 시키는 것은 실사례가 아니라 내 판단이다
- 화면 점검은 보고서가 있는지만 봐서 문제가 적혀 있어도 통과했다. `check-ui.mjs`의 `results.json`에서 새로 생긴 '고칠 것'(`added` 중 `error`)이 0건이어야 통과하게 한다. 전체 0건으로 하지 않은 까닭: 실제 보고서에 원래 있던 문제가 남아 있고, verify 스킬은 그것을 고칠지 사용자에게 묻게 한다
- 남은 빈틈: 점검할 화면을 좁혀서 돌린 보고서도 통과한다. 화면 파일마다 어느 화면을 쟀는지는 훅이 대조하지 않는다
- 한글·공백 경로와 턴 안에서 커밋한 변경을 놓쳤다. https://git-scm.com/docs/git-status : `-z`는 경로를 그대로 주고 NUL로 나눈다. https://git-scm.com/docs/git-reflog : reflog는 HEAD가 움직인 때를 남긴다. 직접 만든 커밋(`commit`·`cherry-pick`·`revert`)만 세고 `pull`·`merge`·`checkout`은 뺀다. 커밋을 reflog로 가리는 방법은 실사례가 아니라 내 판단이고, 임시 저장소 시험으로 확인했다
- `check-ui.mjs`도 `git status` 출력 앞의 공백을 잘라 첫 파일 이름이 틀어졌다. 화면 파일 하나만 바꾸면 전·후 비교를 하지 않아, 새로 생긴 것을 가릴 수 없었다. 같은 `-z`로 고쳤다
- 화면을 커밋한 뒤 또 고치면 `check-ui.mjs`가 HEAD와 비교해, 커밋한 문제가 '원래 있던 것'으로 적혔다(Codex 검토에서 찾고 재현함). 비교 기준에 이번 커밋이 들어 있으면 '고칠 것' 전부를 보고, 다시 잴 기준을 알린다
- 남은 빈틈: 커밋한 뒤 다른 브랜치로 옮겨서 끝내면 그 커밋은 보지 않는다(파일이 폴더에 없어 점검할 수 없다). reflog를 끈 저장소도 같다
- 확인 못 한 것: 실제 Claude 세션에서의 동작. 가짜 저장소와 가짜 pnpm으로만 시험했다
