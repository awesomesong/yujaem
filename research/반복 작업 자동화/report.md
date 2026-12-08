# 반복 요청을 스킬·훅으로 자동화하는 방법

조사 대상: 이 프로젝트 지난 세션의 사용자 요청 605개(중복 제거), obra/superpowers, addyosmani/agent-skills, pstack(cursor/plugins와 Claude Code 포트). 저장소 파일은 `gh api`로 직접 열어 확인했다. 원자료 요약은 `notes/counts.md`.

## 1. 자주 반복된 요청

| # | 반복된 요청 | 횟수(대략) | 예 |
|---|---|---|---|
| A | 커밋 → PR → 머지 → 브랜치·작업 폴더 정리 | 48 | "PR로 커밋", "머지해줘", "머지한 브랜치 삭제", "작업 폴더도 지우기" |
| B | 근거 조사 요청 ("시니어는 어떻게", "github 스킬", "공식 문서") | 23·23·9 | "시니어 개발자들은 … github에서 찾아줘" |
| C | 레퍼런스 먼저, 추론 금지 | 34·10 | "너가 추론하지 말고 실제로 많이 쓰는 것을 찾아줘" |
| D | 쉽게 설명 / 무슨 뜻이니 | 19 | "더 쉽게 설명해줘", "이건 무슨 말이니?" |
| E | 배포·환경변수 확인 | 26 | ".env.example을 푸시 안 해서 오류", "머지했어, 확인해줘" |
| F | 질문 이어서 받기 | 14 | "다음 질문", "남은 질문도 이어서", "지금 물어봐" |
| G | 기획 변경을 모든 문서에 반영 | 12 | "이것과 관련된 문서를 다 변경해줘" |
| H | 한글로 다시 | 10 | "지금 채팅을 한글로 다시 해석해줘" (대부분 대화 압축 직후) |
| I | 지금 어디까지 했고 다음은 무엇 / 조각 N 시작 | 9·6 | "조각 5 시작" |
| J | 이미지 생성 프롬프트 다시 쓰기 | 11 | 3D 클레이 아이콘 프롬프트 |
| K | AI 티 나는 디자인 비평 | 8 | "impeccable 비평 먼저" |

G는 `plan-change`, K는 `impeccable`·`learn-taste`, B 일부는 `evidence-first`가 이미 맡고 있다.

## 2. 세 저장소의 구조

### obra/superpowers (v7.0.2)
- 구조: `.claude-plugin/plugin.json`·`marketplace.json`, `skills/<이름>/SKILL.md` 15개, `hooks/hooks.json` + `hooks/session-start`. commands·agents 폴더 없음.
- 훅은 `SessionStart`(matcher `startup|clear|compact`) 하나. 시작용 스킬 `using-superpowers` 전문을 `additionalContext`로 넣는다. **압축 직후에도 다시 넣는다.**
- 스킬끼리 이어 부르기: brainstorming의 `<HARD-GATE>`(설계 승인 전 구현 금지) → writing-plans → subagent-driven-development → requesting-code-review → `finishing-a-development-branch`(merge/PR/유지/폐기 고르고 worktree 정리).
- `verification-before-completion`: 새로 돌린 검증 결과 없이는 완료라고 말하지 않음.
- 설치: `/plugin install superpowers@claude-plugins-official`
- https://github.com/obra/superpowers/blob/main/hooks/session-start · https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md

### addyosmani/agent-skills (v0.6.19)
- 구조: `.claude-plugin/plugin.json`, `skills/` 26개(정의→계획→구현→검증→리뷰→출시), `.claude/commands/` 10개, `agents/` 리뷰 페르소나 5개, `references/` 공용 체크리스트 7개, `hooks/`(연결은 직접), `evals/`(스킬이 켜져야 할 때 켜지는지 평가).
- 명령은 얇은 껍데기: 앞머리 `disable-model-invocation: true`, 본문은 "Invoke the agent-skills:<스킬> skill". 사람이 부를 때만 돈다.
- `/build`: 다음 작업 하나만 RED→GREEN→전체 테스트→빌드→커밋→멈춤. `/ship`: 리뷰 페르소나 3개를 병렬로 띄워 GO/NO-GO.
- 훅 예: `sdd-cache-pre/post.sh`(WebFetch로 가져온 공식 문서를 저장해 두고 ETag로 재확인), `session-start.sh`는 일부러 연결하지 않음("스킬 고르는 장치가 둘이 된다").
- SKILL.md 형식: Overview → When to Use → Process → Common Rationalizations 표 → Red Flags → Verification 체크박스. 500줄 이하.
- https://github.com/addyosmani/agent-skills/blob/main/.claude/commands/build.md · https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md

### pstack (cursor/plugins, Lauren Tan)
- 상류에 Claude Code 판이 자동 생성돼 있다: `cursor/plugins/harness/pstack/claude-code/`. 스킬 60개(일반 36 + `principle-*` 24), `agents/` 2개, 입구 스킬 `poteto-mode`와 `playbooks/` 22개(bug-fix, feature, shipping, opening-a-pr …).
- 원칙 24개는 항상 켜진 규칙이 아니라 `disable-model-invocation` 스킬. `poteto-mode`에 "언제 적용 + 한 줄 규칙" 색인만 두고, 필요한 것만 읽는다.
- 상류에는 훅이 없다. 커뮤니티 포트(ericlitman/open-pstack, michael-denyer/pstack-claude)만 superpowers와 같은 SessionStart 주입을 쓴다.
- 병렬 패턴: swarm(N개 위임 → PASS/ISSUES/BLOCKED), interrogate(에이전트마다 worktree, 실행으로 증명한 결과만 채택).
- 설치: `/plugin marketplace add cursor/plugins` → `/plugin install pstack@cursor-plugins`
- https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md · https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md

### 세 저장소의 공통점
1. 매니페스트 + `skills/<이름>/SKILL.md` + (선택) `hooks/hooks.json`·`agents/`·`commands/`를 한 플러그인으로 묶는다.
2. 사람이 부르는 명령은 `disable-model-invocation: true`로 자동 발동을 막는다.
3. 훅은 적게 쓴다. 쓰는 곳은 거의 SessionStart 맥락 주입 하나.
4. 단계 사이를 파일로 잇는다(SPEC.md → plan.md → 커밋).

## 3. 반복 요청별 자동화 방법

| # | 방법 | 참고한 패턴 | 공식 문서 |
|---|---|---|---|
| A | 프로젝트 스킬 `finish-branch`(사람만 호출): 커밋 → 푸시 → PR → 머지 확인 → 원격·로컬 브랜치와 worktree 정리. 머지는 사용자 확인 뒤. 이미 있는 `/ship`(PR까지 올리고 지켜보기)과 겹치는지 먼저 비교 | superpowers `finishing-a-development-branch` | https://code.claude.com/docs/en/skills |
| H·D | `SessionStart` 훅(matcher `startup\|clear\|compact`)으로 "한국어로, 전문용어는 풀어서" 한 줄을 주입. 압축 직후 언어가 영어로 돌아가는 문제를 막는다 | superpowers `session-start` | https://code.claude.com/docs/en/hooks |
| I | `SessionStart` 훅이 `venture/STATE.md`의 '지금 단계·다음 할 일' 부분만 넣기. 조각 시작은 명령 `/slice N`: 테스트 먼저 → 구현 → 점검 → 커밋 → 멈춤 | agent-skills `/build` | https://code.claude.com/docs/en/hooks |
| F | 명령 `/next-questions`: `venture/QUESTIONS.md` 위에서부터 4개를 AskUserQuestion으로 묻고 답을 문서에 반영 | agent-skills 명령 껍데기 | https://code.claude.com/docs/en/skills |
| B | `evidence-first`를 넓히거나 명령 `/research <주제>`: 공식 문서 + GitHub 별 많은 사례를 열어 보고 `research/<주제>/report.md`에 저장. 가져온 문서는 캐시 훅으로 다시 쓰기 | agent-skills `source-driven-development` + `sdd-cache` 훅 | https://code.claude.com/docs/en/hooks |
| C | 디자인 스킬 맨 앞에 HARD-GATE: 실제 레퍼런스 3개 이상 링크·캡처를 모으기 전에는 시안을 그리지 않음 | superpowers brainstorming `<HARD-GATE>` | https://code.claude.com/docs/en/skills |
| E | ① PR 전 점검 스크립트: 코드에서 쓰는 `process.env.*` 이름과 `.env.example`을 비교(Stop 훅이나 `pnpm check`에 추가). ② 명령 `/verify-deploy`: 배포 주소·Vercel 로그·DB 응답 확인 | pstack `prove-it-works` | https://code.claude.com/docs/en/hooks |
| J | 스킬 `icon-prompt`: 정해진 3D 클레이 기본 문장 + 분야·상황 칸만 바꾸고, 실제 많이 쓰는 아이콘 레퍼런스부터 찾기 | — | https://code.claude.com/docs/en/skills |

훅 vs 스킬 고르는 기준(공식 문서): 꼭 매번 일어나야 하는 일(언어, 상태 주입, 점검)은 **훅**, 판단이 필요한 절차(브랜치 마무리, 조사, 질문)는 **스킬/명령**.

## 4. 통째로 설치할 때 주의

- superpowers와 pstack 포트는 SessionStart에서 "무조건 스킬 먼저"를 주입한다. 이 저장소의 `CLAUDE.md` '질문 먼저' 규칙, `plan-change`·`evidence-first`와 길잡이가 둘이 된다. agent-skills도 같은 이유로 자기 SessionStart 훅을 일부러 연결하지 않았다.
- pstack의 `never-block-on-the-human`(되돌릴 수 있으면 묻지 않고 진행)은 이 저장소의 "사용자에게 보이는 것은 묻는다"와 반대다.
- superpowers TDD 스킬은 "테스트보다 먼저 쓴 코드는 지운다". 이미 있는 `protect-test-files.sh` 훅과는 맞지만, 조각 순서(`04-spec.md`)와 겹치는지 확인이 필요하다.
- 그래서 세 저장소 모두 통째 설치보다 **필요한 패턴만 프로젝트 `.claude/skills/`·`hooks/`로 옮기는** 쪽이 맞다. 설치해서 보고 싶으면 `claude --plugin-dir`로 한 세션만 켜서 비교할 수 있다.
