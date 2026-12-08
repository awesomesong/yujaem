# GitHub 스킬·워크플로 프레임워크 비교 (2026-12-03 조사)

1인 창업자가 Claude Code로 아이디어 → 기능 명세 → 스토리보드/UX → 디자인 → 구현 → 검증을 빠르게 돌릴 때, 인기 프레임워크가 실제 파일에서 무엇을 요구하는지 정리했다.
[1차] = 저장소 파일을 `gh api`로 직접 읽음. [2차] = 블로그·요약 기사. 별 수와 최근 push는 2026-12-03 GitHub API 값.

| 저장소 | 별 | 최근 push |
|---|---|---|
| mattpocock/skills | 337.8k | 11-30 |
| obra/superpowers | 331.3k | 11-28 |
| anthropics/skills | 203.6k | 12-01 |
| github/spec-kit | 153.5k | 12-02 |
| addyosmani/agent-skills | 122.1k | 11-24 |
| Fission-AI/OpenSpec | 76.3k | 12-02 |
| bmad-code-org/BMAD-METHOD | 56.1k | 12-02 |
| EveryInc/compound-engineering-plugin | 26.3k | 12-01 |

## 1. obra/superpowers
- **단계**: brainstorming → (using-git-worktrees) → writing-plans → subagent-driven-development 또는 executing-plans(TDD 포함) → requesting-code-review → verification-before-completion → finishing-a-development-branch. [1차] `skills/*/SKILL.md`
- **산출물**: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`(설계), `docs/superpowers/plans/YYYY-MM-DD-<feature>.md`(체크박스 계획). 계획 머리말에 Goal·Architecture·Tech Stack·Spec 경로·Global Constraints·Review Focus를 둔다. [1차] `skills/brainstorming/SKILL.md`, `skills/writing-plans/SKILL.md`
- **관문**: HARD-GATE: 사람이 설계 문서를 승인하기 전에는 아무것도 만들지 않는다. 큰 작업은 승인 전에 새 서브에이전트가 "builder check"로 문서를 읽고, 사람에게 되묻는 질문은 한 번에 묶어서 한다. 계획도 사람이 검토하고 실행 방식(서브에이전트/네이티브)을 고른다. [1차] `skills/brainstorming/SKILL.md`, `skills/writing-plans/SKILL.md`
- **실행 중 정지 조건**: 작업 사이에 멈추지 않는다. 결정은 ledger에 `Ruling: 무엇—왜—틀리면 비용`으로 남긴다. 멈추는 경우는 4가지뿐이다(되돌릴 수 없는 작업, 보안, 워크트리 밖 부작용, 계획 붕괴). [1차] `skills/subagent-driven-development/SKILL.md`
- **UX/디자인**: 화면·흐름·레이아웃이면 텍스트 스케치를 붙이고, 사용자가 직접 골라야 할 "모양"이면 브라우저 visual companion(목업, 나란히 비교, 클릭 가능한 버릴 프로토타입)을 제안한다. 별도 UX 산출물 파일은 없다. [1차] `skills/brainstorming/SKILL.md`
- **검증**: TDD Iron Law "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST"(테스트보다 먼저 쓴 코드는 삭제). verification-before-completion은 "NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE"이고, 5단계 게이트(IDENTIFY→RUN→READ→VERIFY→claim)를 거친다. "Agent completed"는 에이전트 보고가 아니라 VCS diff로 확인한다. 작업마다 리뷰어가 spec 준수와 품질을 보고, 끝에서 가장 강한 모델이 브랜치 전체를 리뷰한다. 마무리 메뉴는 테스트가 녹색일 때만 나온다. [1차] `skills/test-driven-development/SKILL.md`, `skills/verification-before-completion/SKILL.md`, `skills/finishing-a-development-branch/SKILL.md`
- **강제 방식**: 훅은 `SessionStart` 하나뿐이고, `using-superpowers` 부트스트랩을 주입한다. 검증은 프롬프트 규율이지 Stop 훅으로 막지 않는다. [1차] `hooks/hooks.json`
- **사용자 질문량**: 한 번에 하나, 개수 상한 없음. 답이 만들 것을 바꿀 때만 묻는다. 접근법 2~3개를 추천안과 함께 제시한다. "그냥 해" 하면 생략한다.
- **오버헤드**: 서브에이전트 방식은 "costs a fresh context per task and per review". 이슈에 단순 계획이 5시간 토큰 예산을 다 썼다는 보고(#1152), 수정 라운드 컨텍스트가 300k+로 커진다는 보고(#2551)가 있다. 그래서 작업별로 싼 모델을 배정하는 지침을 둔다. [1차] github.com/obra/superpowers/issues/1152, /2551

## 2. github/spec-kit
- **단계**: constitution → specify → clarify → plan → tasks → analyze → implement → converge(+checklist). [1차] `templates/commands/*.md`, `README.md`
- **산출물**: `.specify/memory/constitution.md`, `specs/NNN-feature/spec.md`(사용자 시나리오 P1/P2·Independent Test, FR-xxx, 측정 가능한 Success Criteria), `checklists/requirements.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `tasks.md`(사용자 스토리별 phase, `[P]` 병렬 표시). [1차] `templates/spec-template.md`, `templates/commands/plan.md`
- **관문**: spec 품질 체크리스트(구현 세부 없음, 측정 가능)를 최대 3회 자동 재검증한다. plan은 Constitution Check 위반이 정당화되지 않으면 ERROR. analyze는 읽기 전용이고 constitution 충돌을 CRITICAL로 본다. implement는 체크리스트에 미체크 항목이 있으면 STOP하고 yes/no를 묻는다. converge는 코드를 spec과 대조해 남은 작업을 tasks.md에 추가하고, "Converged"까지 implement↔converge를 반복한다. [1차] `templates/commands/specify.md`, `analyze.md`, `implement.md`, `converge.md`
- **UX/디자인**: clarify 분류표에 "Interaction & UX Flow"(핵심 여정, 오류/빈/로딩 상태, 접근성)가 있다. plan의 contracts 예시에 "UI contracts"가 있다. 시각 디자인·목업 단계는 없다. [1차] `templates/commands/clarify.md`, `plan.md`
- **검증**: "Tests are OPTIONAL"로, spec이나 사용자가 TDD를 요청할 때만 테스트 작업을 만든다. constitution 예시에 "Test-First (NON-NEGOTIABLE)"가 있다. checklist는 "Unit Tests for English"로, 구현이 아니라 요구사항 문장을 검사한다. 확장 훅에 `optional: false`(필수) 훅을 등록할 수 있다. [1차] `templates/commands/tasks.md`, `templates/constitution-template.md`, `checklist.md`, `plan.md`
- **사용자 질문량**: specify의 [NEEDS CLARIFICATION]은 최대 3개. clarify는 세션당 최대 5개를 한 번에 하나씩, 추천 옵션을 맨 위에 두고 객관식 2~5개 또는 5단어 이내 답으로 받는다. [1차] `templates/commands/specify.md`, `clarify.md`
- **경량 모드**: `presets/lean`은 명령마다 파일 하나만 만들고 템플릿 상투구를 뺀다. [1차] `presets/lean/README.md`
- **오버헤드 비판**: Scott Logic(Colin Eberhardt)의 실험에서 agent 33분30초 + 리뷰 3.5시간, markdown 2,577줄로 코드 689줄이 나왔다. 반복 프롬프트 방식은 8분 + 리뷰 약 24분이었다. 결론은 "the fastest path is still iterative prompting and review". [2차] blog.scottlogic.com/2025/11/26/putting-spec-kit-through-its-paces-radical-idea-or-reinvented-waterfall.html. Böckeler: "I'd rather review code than all these markdown files." [2차] martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html

## 3. EveryInc/compound-engineering-plugin (CE)
- **단계**: ce-brainstorm → ce-plan → ce-work(내부에서 단순화·리뷰·커밋·PR까지) → ce-compound. 자율 실행은 `lfg`. 보조로 ce-prototype, ce-test-browser, ce-doc-review, ce-dogfood가 있다. 원칙은 "80% is in planning and review, 20% is in execution". [1차] `README.md`
- **산출물**: 하나의 통합 plan 파일 `docs/plans/YYYY-MM-DD-HHMM-<type>-<topic>-plan.md`가 요구사항(brainstorm)에서 구현 계획(plan)으로 자란다. 배운 점은 `docs/solutions/`에 쌓이고, 다음 ce-plan이 그것을 근거로 읽는다. [1차] `skills/ce-brainstorm/SKILL.md`, `README.md`
- **관문**: brainstorm은 "Ready for Planning Check"를 통과해야 한다. 작업 크기(Lightweight/Standard/Deep)를 먼저 분류하고, Lightweight는 파일 없이 채팅으로 끝낸다. 지속성 있는 plan은 문서 리뷰가 필수다. ce-work의 완료 조건은 "required verification evidence is recorded"와 code-review 영수증이다. [1차] `skills/ce-brainstorm/SKILL.md`, `ce-plan/SKILL.md`, `ce-work/SKILL.md`
- **UX/디자인**: brainstorm 0단계에 "visual or spatial features" tripwire가 있고, 대화 중 visual-probe 게이트가 있다. 비싼 결정은 ce-prototype(버릴 프로토타입)으로 확인한다. 구현 뒤 ce-test-browser가 바뀐 라우트마다 렌더를 확인하고 Pass/Fail/Skip(Skip은 사유 필수)을 낸다. [1차] `skills/ce-brainstorm/SKILL.md`, `ce-prototype/SKILL.md`, `ce-test-browser/SKILL.md`
- **검증**: ce-code-review가 위험도에 맞는 페르소나 리뷰어를 병렬로 띄우고, 다른 모델로 적대적 리뷰를 하고, plan 요구사항과 대조한다. lfg는 리뷰 수정을 커밋하기 전에는 브라우저 테스트나 DONE을 금지한다. [1차] `skills/ce-code-review/SKILL.md`, `skills/lfg/SKILL.md`
- **사용자 질문량**: "one question per turn". 환경에서 알 수 있는 것은 묻지 않는다. 이미 정해진 결정은 다시 묻지 않는다(settled-decisions). lfg에서는 brainstorm에서만 묻는다. [1차] `skills/ce-plan/SKILL.md`, `skills/lfg/SKILL.md`
- **오버헤드**: 등록된 에이전트 본문이 상시 컨텍스트를 약 2k씩 차지한다는 이슈 #860, 스킬별 시간 측정 이슈 #1832가 있다. [1차] github.com/EveryInc/compound-engineering-plugin/issues/860

## 4. bmad-code-org/BMAD-METHOD (v7)
- **단계**: Fast Lane(작은 변경 → `bmad-build`) / Full Depth(Mary 분석 → John PM·PRD → Sally UX → Winston 아키텍처 → Sofia PO가 스토리로 쪼갬 → Amelia가 빌드·검증). [1차] `README.md`, `skills/method/*/SKILL.md`
- **산출물**: `_bmad-output/<initiative>/` 아래 program/initiative/epic/story 티켓 트리("The ticket is the spec"), PRD(`prd`, `prd-epic`), UX 계약 `DESIGN.md`·`EXPERIENCE.md`·`BRAND.md`, 스토리별 `plan-*.md`(frontmatter status: draft→ready-for-dev→in-progress→in-review→done). [1차] `skills/method/bmad-agent-pm/SKILL.md`, `bmad-agent-ux-designer/SKILL.md`
- **관문**: "Ready for Development" 기준은 모든 작업에 파일 경로, AC는 Given/When/Then, TBD 없음이다. 계획 크기는 단일 목표 900~1600 토큰. 열린 질문은 번호를 매겨 한꺼번에 제시하고 HALT한다. CHECKPOINT 1에서 사람이 Approve and continue / Approve and stop / Review plan 중 하나를 고르고, 승인된 의도는 `<frozen-after-approval>` 블록으로 고정한다. [1차] `skills/method/bmad-build/workflow.md`, `step-02-plan.md`
- **UX/디자인**: 프레임워크 중 가장 두텁다. ux-quick(단일 흐름), ux-epic(화면·흐름·상태·목업), ux-system(공유 DESIGN.md 토큰), design-direction(레퍼런스 분석), ux-audit(6차원 점수표). Figma·Google Stitch·Claude Design·v0 결과물을 받아 DESIGN.md로 증류한다. plan의 `context:`에 DESIGN.md·EXPERIENCE.md·목업을 걸어 구현자가 직접 읽게 한다. [1차] `bmad-agent-ux-designer/SKILL.md`, `bmad-build/step-02-plan.md`
- **검증**: plan의 `## Verification` 명령 실패는 미완료로 본다. I/O & Edge-Case Matrix의 각 행에 통과한 테스트가 있는지 감사한다. 리뷰 렌즈(edge-case-hunter, verification-gap)는 세션과 같은 모델 능력으로 병렬 실행한다. 별도 `bmad-qa-generate-e2e-tests`가 있다. [1차] `bmad-build/step-03-implement.md`, `step-04-review.md`
- **사용자 질문량**: 조사 중에는 사람에게 묻지 않고 코드·티켓에서 찾는다. 남는 의도 공백만 Open Questions로 한 번에 묻는다(상한 없음).
- **오버헤드 비판**: 에이전트마다 큰 컨텍스트를 실어 토큰을 많이 쓰고, 작은 변경에는 과하다는 평이 있다. v6에서 step-file 구조와 문서 샤딩으로 줄였다고 한다. [2차] asantos2000.github.io/blog/post-3/

## 5. addyosmani/agent-skills
- **단계**: DEFINE `/spec` → PLAN `/plan` → BUILD `/build` → VERIFY `/test` → REVIEW `/review` → SHIP `/ship`(+`/a11y`, `/webperf`). 스킬 26개. [1차] `README.md`
- **산출물**: `SPEC.md`(Objective, Commands, Structure, Code style, Testing, Boundaries: Always/Ask first/Never), `tasks/plan.md`, `tasks/todo.md`. 여러 기능이 섞인 요청은 먼저 capability map(모듈 표 + 빌드 순서)으로 나눈다. [1차] `skills/spec-driven-development/SKILL.md`, `planning-and-task-breakdown/SKILL.md`
- **관문**: SPECIFY → PLAN → TASKS → IMPLEMENT 각 단계에 Human 게이트가 있다. spec을 쓴 뒤 "STOP YOUR TURN IMMEDIATELY"로 다음 턴의 승인을 기다린다. `/build auto`는 계획을 한 번만 승인하면 끝까지 자동으로 간다. [1차] `skills/spec-driven-development/SKILL.md`, `README.md`
- **UX/디자인**: frontend-ui-engineering(로딩·오류·빈 상태, WCAG, 반응형), browser-testing-with-devtools(Chrome DevTools MCP로 DOM·콘솔·네트워크·시각 확인), accessibility-auditor 에이전트. 스토리보드나 목업 단계는 없다. [1차] `skills/frontend-ui-engineering/SKILL.md`, `agents/`
- **검증**: TDD(테스트 피라미드 80/15/5), incremental-implementation(얇은 수직 슬라이스: 구현→테스트→검증→커밋), test-engineer·code-reviewer·security-auditor 에이전트. 훅은 session-start와 sdd-cache(문서 fetch 캐시)뿐이다. [1차] `skills/test-driven-development/SKILL.md`, `hooks/`
- **사용자 질문량**: 가정(ASSUMPTIONS)을 먼저 나열해 사용자가 고치게 한다. interview-me는 한 번에 하나씩 묻고, 의도 확신도가 약 95%가 될 때까지 진행한다. [1차] `skills/interview-me/SKILL.md`

## 6. mattpocock/skills
- **단계**: grill-me / grill-with-docs(GLOSSARY.md·ADR 갱신) → to-spec(인터뷰 없이 대화를 정리) → to-tickets(tracer-bullet 수직 슬라이스, 막는 관계 표시) → implement / implement-spec(준비된 티켓을 서브에이전트가 병렬 처리) → code-review. 보조로 prototype, wayfinder(여러 세션 규모 작업). [1차] `README.md`, `skills/engineering/*`
- **산출물**: 이슈 트래커에 올린 spec(Problem, Solution, 길고 상세한 User Stories, Implementation/Testing Decisions, Out of Scope)과 `ready-for-agent` 라벨. 파일 경로·코드 조각은 넣지 않는다. [1차] `skills/engineering/to-spec/SKILL.md`
- **관문**: grilling은 결정 트리의 frontier가 빌 때까지 진행하고, 사용자가 공유 이해를 확인해야 실행한다. tdd는 테스트 seam을 사용자와 미리 합의한 곳에서만 쓴다. [1차] `skills/productivity/grilling/SKILL.md`, `engineering/tdd/SKILL.md`
- **UX/디자인**: prototype의 UI 분기는 한 라우트에 "radically different" 변형 여러 개를 URL 파라미터로 바꿔 보게 한다. 버리는 코드이고, 검증된 결정만 본 코드에 반영한다. [1차] `skills/engineering/prototype/SKILL.md`
- **검증**: implement는 타입체크와 단일 테스트를 자주 돌리고, 전체 테스트는 마지막에 한 번 돌린 뒤 code-review(Standards + Spec 두 축)를 한다. [1차] `skills/engineering/implement/SKILL.md`
- **사용자 질문량**: 라운드마다 지금 답할 수 있는 질문(frontier)을 번호를 매겨 한꺼번에 묻고, 각 질문에 추천 답을 붙인다("yes"면 추천 채택). 사실 확인은 서브에이전트가 하고 사용자에게 묻지 않는다. [1차] `skills/productivity/grilling/SKILL.md`

## 7. anthropics/skills + Claude Code 문서
- **frontend-design**: 두 번에 나눠 작업한다. ① 색 4~6개 hex, 서체, ASCII 와이어프레임을 포함한 레이아웃, 원칙으로 짧은 토큰 체계를 만든다. ② 그 계획을 브리프와 대조해 "generic default"이면 다시 짠다. 그다음 만들고 자기비평한다. AI 생성 디자인의 흔한 클리셰 5가지를 명시한다. [1차] `skills/frontend-design/SKILL.md`
- **webapp-testing**: Playwright 스크립트와 `scripts/with_server.py`로 서버를 띄우고, networkidle → 스크린샷/DOM → 셀렉터 확인 → 동작 순서로 진행한다. [1차] `skills/webapp-testing/SKILL.md`
- **Hooks**: `Stop`, `SubagentStop`, `TaskCompleted`에서 exit 2나 `decision:"block"`을 쓰면 종료·완료를 막고 계속 일하게 한다. `type:"prompt"`/`"agent"` 훅으로 모델이 조건을 판정할 수 있다. [1차] code.claude.com/docs/en/hooks
- **Subagents**: `.claude/agents/*.md`에 정의하고 `tools` 허용목록으로 읽기 전용으로 만든다(Bash를 빼야 엄격해진다). `model: haiku`로 비용을 줄인다. description 합계가 15k 토큰을 넘으면 경고한다. [1차] code.claude.com/docs/en/sub-agents
- **Skills**: description만 상주하고 본문은 쓸 때 로드된다. SKILL.md는 500줄 이하를 권장한다. `disable-model-invocation`, `context: fork`, 스킬 범위 `hooks`를 지원한다. [1차] code.claude.com/docs/en/skills

## 8. 참고: AWS Kiro, OpenSpec
- **Kiro**: Requirements-First(요구사항 → 설계 → 작업) 또는 Design-First. `requirements.md`는 EARS 형식("WHEN … THE SYSTEM SHALL …"), `design.md`는 기술 아키텍처·시퀀스 다이어그램이고 UI 디자인은 다루지 않는다. 승인 게이트 없는 Quick Spec 모드도 있다. [1차] kiro.dev/docs/specs/feature-specs/ 비판: 작은 버그가 사용자 스토리 4개와 AC 16개로 부풀었다("sledgehammer to crack a nut"). [2차] martinfowler.com 위 글
- **OpenSpec**: `/openspec-propose`가 `openspec/changes/<id>/`에 proposal.md, specs/, design.md, tasks.md를 만든다. 이어서 `/openspec-apply-change`, `/openspec-archive-change` 순서로 진행한다. 바뀐 부분(delta)만 다루는 가벼운 SDD다. [1차] github.com/Fission-AI/OpenSpec `README.md`

## 9. 단계별 하네스 체크리스트 (지원 프레임워크)
약칭: SP=superpowers, SK=spec-kit, CE=compound-eng, BM=BMAD, AO=addyosmani, MP=mattpocock, AN=anthropics/Claude Code, KI=Kiro, OS=OpenSpec

**기획**
- [ ] 작업 크기를 먼저 분류해 작은 변경은 문서 없이 바로 처리 — SP(Size the Work), CE(Lightweight tier), BM(Fast Lane/oneshot), KI(Quick Spec)
- [ ] 프로젝트 불변 원칙 문서 하나(constitution/CLAUDE.md), 계획·분석 때 자동 대조 — SK, AO(Boundaries), CE(Compound Packs)
- [ ] 묻기 전에 코드·문서를 먼저 읽고, 사실은 에이전트가 직접 찾음 — SP, CE, BM, MP

**기능 명세**
- [ ] 질문 상한·형식: 한 번에 하나(SP·CE·SK·AO), 또는 라운드 묶음(MP·BM), 추천 답을 앞에 — SK(최대 5개), MP, SP
- [ ] 명세에 왜/목표/비목표/범위 밖, 측정 가능한 성공 기준, 우선순위별 독립 테스트 가능 스토리 — SK, SP, AO, MP, KI(EARS)
- [ ] 미해결은 [NEEDS CLARIFICATION]/Open Questions로 표시하고 추정으로 채우지 않음 — SK, BM, AO(ASSUMPTIONS)
- [ ] 명세 자체의 품질 체크리스트(구현 세부 없음, 모순 없음) — SK(checklist), CE(Ready for Planning), BM(Ready for Dev)
- [ ] 사람 승인 게이트와 승인 후 동결 — SP(HARD-GATE), AO(STOP), BM(frozen-after-approval), SK(implement STOP)

**스토리보드/UX**
- [ ] 핵심 여정 + 오류/빈/로딩 상태 + 접근성을 명세 단계에서 다룸 — SK(clarify UX Flow), AO, BM(EXPERIENCE.md)
- [ ] 화면 결정은 글이 아니라 보면서: 텍스트 스케치나 브라우저 목업 — SP(visual companion), CE(visual-probe), MP(prototype UI 변형)
- [ ] UX 계약 파일(화면·흐름·상태)을 구현 계획의 context로 연결 — BM만 명시

**디자인**
- [ ] 토큰 체계(색 4~6, 서체, 레이아웃 ASCII)를 먼저 만들고 브리프와 대조한 뒤 코드 — AN(frontend-design), BM(DESIGN.md)
- [ ] "AI 기본값" 클리셰 목록으로 자기비평 — AN, AO(frontend-ui)
- [ ] 외부 디자인 도구(Figma/v0 등) 결과물을 계약 파일로 증류 — BM

**구현**
- [ ] 계획: 파일 경로, 정확한 테스트, 한 행동=한 확인 단계, 수직 슬라이스, 의존 순서 — SP, BM, AO, MP(tracer bullet), SK([P])
- [ ] 테스트 먼저(RED→GREEN), seam은 합의된 공개 경계에서 — SP(Iron Law), MP, AO; SK는 선택
- [ ] 격리된 작업공간(worktree)과 기준선 테스트 녹색 확인 — SP, CE(ce-worktree)
- [ ] 실행 중 결정은 멈추지 않고 기록(Ruling 로그), 정지는 위험 작업만 — SP, CE(lfg), BM

**검증**
- [ ] "완료" 전에 새로 돌린 명령 출력을 증거로 첨부, 에이전트 보고 불신, diff로 확인 — SP, CE(evidence recorded), BM(Verification 섹션)
- [ ] 요구사항↔작업↔코드 대조(커버리지 0인 요구사항 탐지) — SK(analyze, converge), BM(matrix audit), MP(Spec 축)
- [ ] 실제 브라우저 렌더·콘솔·스크린샷 확인 — CE(ce-test-browser), AO(DevTools), AN(webapp-testing)
- [ ] 새 컨텍스트 리뷰어(작업별 + 브랜치 전체, 강한 모델 또는 다른 모델) — SP, CE, BM, AO, MP
- [ ] 기계적 강제: Stop/TaskCompleted 훅 exit 2로 검증 없는 종료 차단 — AN 문서만 제공. 조사한 프레임워크 중 이를 기본 탑재한 곳은 없음(SK는 필수 확장 훅 지원)

**에이전트 운영**
- [ ] 역할별 서브에이전트: 읽기 전용 도구, 역할에 맞는 모델(기계적 작업은 싼 모델) — SP, AN, CE
- [ ] 세션 시작 부트스트랩 훅(스킬 사용 규칙 주입, 압축 후 재주입) — SP, AO
- [ ] 배운 점을 저장소에 축적해 다음 계획이 읽게 함 — CE(docs/solutions), MP(GLOSSARY/ADR)
- [ ] 토큰 예산 관리: 스킬 500줄 이하, 계획 900~1600 토큰, 수정 라운드마다 새 서브에이전트 — AN, BM, SP 이슈 #2551
