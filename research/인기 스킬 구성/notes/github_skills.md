# 인기 GitHub 스킬 모음의 구성 (2026-12-03 조사)

모든 수치는 `gh api`로 2026-12-03에 직접 열어 본 값이다. [확인]=파일 열어 봄, [미확인]=추정·표본 밖.

## 1. 대상 저장소 [확인]
| 저장소 | ★ | 마지막 push(UTC) | 스킬 수 | CLAUDE.md / AGENTS.md |
|---|---|---|---|---|
| mattpocock/skills | 337,835 | 2026-11-30 | 40 (engineering·productivity·misc·in-progress 폴더) | 33줄, AGENTS.md는 CLAUDE.md 심링크 |
| obra/superpowers | 331,347 | 2026-11-28 | 15 | AGENTS.md만 121줄(기여 규칙 중심) |
| affaan-m/ECC | 315,243 | 2026-12-01 | `skills/` 328 (호스트별 사본 포함 SKILL.md 1,089) | CLAUDE.md 88줄, AGENTS.md 223줄 |
| multica-ai/andrej-karpathy-skills | 238,053 | 2026-04-20 | 1 | CLAUDE.md 65줄 = 스킬 본문과 같은 내용 |
| anthropics/skills | 203,610 | 2026-12-01 | 19 + template | 없음 (README, spec 링크만) |
| addyosmani/agent-skills | 122,089 | 2026-11-24 | 26 | CLAUDE.md 60줄, AGENTS.md 93줄 |
| ComposioHQ/awesome-claude-skills | 80,868 | 2026-09-18 | 864 (그중 832가 Composio 앱 자동화) | 없음 (CONTRIBUTING 185줄) |
| EveryInc/compound-engineering-plugin | 26,306 | 2026-12-01 | 38 (+ 저장소 전용 1) | 287줄, CLAUDE.md는 AGENTS.md 심링크 |
검색 상위권이어도 단일 도메인(ui-ux-pro-max-skill 157k)이거나 스킬 모음이 아닌 것(dify, cc-switch 등)은 뺐다.

## 2. SKILL.md 관행 (ECC·Composio는 3개 표본, 나머지는 전수) [확인]
| 저장소 | frontmatter 키 | description 형식 | 본문 줄 수(중앙/최대) | 하위 폴더 | 말투 | 끝 점검 섹션 |
|---|---|---|---|---|---|---|
| anthropics | name, description, license(17/20) | 할 일+언제, "밀어붙이게". 'Use'로 시작 4/20 | 139 / 635 | scripts/ 8, references/ 1 | 이유 설명, 대문자 MUST 경계 | 거의 없음(2/20) |
| superpowers | name, description만 | 15/15 "Use when…"로 시작, 트리거만, 중앙 107자 | 205 / 399 | references/ 4, 형제 .md 5 | Iron Law·STOP·변명 표 | Verification Checklist |
| mattpocock | name, description, disable-model-invocation(24/40), argument-hint(4) | 짧음(중앙 131자). 사용자 호출용은 한 줄 요약 | 75 / 170 | 형제 .md(tests.md 등) 13, references/ 0 | 긍정형, 대문자 0건 | 단계마다 완료 기준(원칙) |
| addyosmani | name, description만(검증기가 다른 키 거부) | 3인칭 "Does X. Use when…" 여러 개, 중앙 335자 | 304 / 402 | references/ 13(공용 체크리스트 사본) | 이유+변명 표 | 26/26 `## Verification` 체크박스 |
| EveryInc | name, description, argument-hint(33/39), disable-model-invocation(9), allowed-tools(4) | 고유 동작 1문장 + "Use when" + "use 형제스킬 for…" | 60 / 128 (8,000바이트 상한 테스트) | references/ 34, scripts/ 20 | 조건 서술, 대문자 거의 없음 | 첫머리 `Outcome / Done` |
| ECC | name, description, license, metadata.origin, argument-hint | "Do X… Use when…" | 150~594(표본) | references/ 17, scripts/ 18 / 328 | 규칙·체크리스트형 | verification-loop가 PASS/FAIL 보고서 |
| karpathy | name, description, license | 할 일 + "Use when" | 67 | 없음 | 짧은 명령형 | 없음(CLAUDE.md에 "working if") |
| Composio | name, description, (자동화형) requires.mcp | 기능 요약, "Use when" 없는 경우 많음 | 91~433(표본) | 거의 없음 | 설명·예시형 | 없음 |

## 3. 스킬 쓰는 법 지침 (핵심 인용, 각 25단어 이하) [확인]
- anthropics skill-creator: "Keep SKILL.md under 500 lines"; "If you find yourself writing ALWAYS or NEVER in all caps… that's a yellow flag". 스킬 있는/없는 실행을 같이 돌려 비교하는 평가 루프와 description 최적화 스크립트 포함. 검증기 허용 키: name, description, license, allowed-tools, metadata, compatibility.
- superpowers writing-skills: description은 "starting with \"Use when...\". It never summarizes the skill's workflow". 스킬도 TDD: "NO SKILL WITHOUT A FAILING TEST FIRST"(서브에이전트 압박 시나리오). 실패 유형별 형식: 규칙 위반엔 금지+변명 표, 출력 모양 문제엔 긍정 레시피.
- mattpocock writing-for-agents: "Prompt the **positive**: state the target behaviour"; "Every step ends on a **completion criterion**"; 환경(package.json 등)을 다시 적은 문서는 "cache"라 보고 지움. 사용자만 부르는 스킬은 `disable-model-invocation: true`.
- addyosmani docs/skill-anatomy.md: 표준 섹션 Overview→When to Use→Process→Common Rationalizations→Red Flags→Verification. "Every verification checkbox requires proof." "If removing it wouldn't change agent behavior, remove it."
- EveryInc ce-skill-work: "Skills in this repository are goals, not state machines." "A line earns its place by stating a falsifiable constraint…". "Conditions, not cases."
- ECC CONTRIBUTING: 템플릿 When to Activate/Core Concepts/Anti-Patterns, "Under 500 lines (800 max)".

## 4. 완료 전 증거(검증) 방식 [확인]
| 저장소 | 방식 | 강제 수단 | 테스트 수정 막기 |
|---|---|---|---|
| superpowers | verification-before-completion: "NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE", 주장별 필요한 증거 표, 회귀 테스트는 수정 되돌려 실패 확인 | 프롬프트 규칙. 훅은 SessionStart에서 using-superpowers 주입뿐 | 명시 규칙 없음. "실패하는 걸 봤는가" 체크로 간접 |
| addyosmani | 모든 스킬 끝 Verification 체크리스트 + references/definition-of-done.md | 프롬프트. session-start 훅은 Claude Code엔 연결 안 함(주석) | constraint-driven-development의 floor: 스킵·삭제 테스트, 빠진 assertion, 낮춘 기준을 diff에서 검사(floor-guard, exit 0/1/2) |
| EveryInc | ce-work `Done`: 단위별 증거 기록, 코드리뷰 "receipt" 없으면 출하 금지 | 프롬프트 + 스킬 가드 테스트(`bun run test:skill-guards`) | "Never weaken or remove a test to make a check pass"(ce-simplify-code), 증거 테스트를 `proof-test:<path>`로 넘겨 손대지 않게 |
| ECC | verification-loop 6단계 PASS/FAIL 보고서, tdd-workflow RED/GREEN 증거 커밋 | 훅 다수: Stop 시 format·typecheck, PreToolUse config-protection(린터 설정 수정 차단, exit 2), 편집 전 사실 확인 강요(gateguard) | AGENTS.md "fix implementation (not tests, unless tests are wrong)". 테스트 파일 잠금 훅은 [미확인] |
| mattpocock | implement: 타입체크·단일 테스트 수시, 끝에 전체 스위트, 이어서 code-review(표준·스펙 두 축 서브에이전트) | 프롬프트. 훅은 git-guardrails(위험 git 명령 차단)뿐 | tdd: 기대값은 독립 출처에서(동어반복 테스트 금지). 테스트 수정 금지 규칙은 없음 |
| anthropics | webapp-testing(Playwright, scripts/with_server.py). 일반 완료 점검 스킬 없음 | 스크립트 | 없음 |
| karpathy | "Define success criteria. Loop until verified." 단계마다 `→ verify:` | 프롬프트 | 없음 |

## 5. 공통 관행 (3곳 이상) [확인]
1. 필수 frontmatter는 name·description 두 개, name은 폴더명과 같은 소문자-하이픈 (anthropics 검증기, addy, ECC, superpowers).
2. description에 "Use when…" 트리거를 넣는다 (superpowers, addy, EveryInc, ECC, karpathy, mattpocock 모델 호출형).
3. description에 작업 순서를 요약하지 않는다. 요약하면 본문을 안 읽고 요약대로 함 (superpowers, addy, EveryInc).
4. SKILL.md는 짧게(500줄 또는 8,000바이트), 상세는 references/·형제 파일로 빼고 필요한 지점에서 가리킨다 (anthropics, addy, ECC, EveryInc, superpowers, mattpocock).
5. 행동을 바꾸지 않는 문장은 지운다 (mattpocock no-op, addy token-conscious, EveryInc "line earns its place").
6. 대문자 MUST 대신 이유·긍정형으로 쓴다 (anthropics, mattpocock, EveryInc). 단 superpowers는 규칙 위반형 실패에는 금지문을 일부러 쓴다.
7. 다른 스킬은 이름으로 가리키고 내용을 복사하지 않는다 (addy, mattpocock, EveryInc).
8. 스킬 자체를 평가(eval)로 검증한다 (anthropics with/without 비교, superpowers 압박 시나리오, addy evals/ 발동·침묵 케이스, EveryInc 스킬 eval).
9. 완료 기준/검증 체크를 스킬 안에 둔다 (superpowers, addy, EveryInc, ECC, mattpocock 원칙).
10. 실패하는 테스트 먼저(TDD) (superpowers, addy, mattpocock, ECC, EveryInc).
11. AGENTS.md와 CLAUDE.md를 같이 두고 한쪽을 심링크하거나 둘 다 유지 (mattpocock, EveryInc, addy, ECC).
12. 완료 증거는 주로 프롬프트 규칙으로 강제, 훅 강제는 소수 (superpowers, addy, mattpocock, EveryInc vs ECC).

## 6. 한 곳만 [확인]
- anthropics: description을 "pushy"하게(과소 발동 대응), description 자동 최적화 스크립트.
- superpowers: Iron Law + 변명 표 + Red Flags, 스킬 작성에도 RED-GREEN, SessionStart 훅으로 메타 스킬 주입, AGENTS.md가 "AI 에이전트라면 멈춰라" PR 거절 방지 문서.
- mattpocock: 스킬 절반 이상이 사용자 호출 전용 + 라우터 스킬(ask-matt), 문서 페이지에 "It's working if", em-dash 금지.
- addyosmani: 26개 모두 같은 6섹션 골격, 공용 체크리스트를 스크립트로 각 스킬에 복사(`--check` CI), 테스트 약화 감지 floor-guard.
- EveryInc: Outcome/Done/Intent 머리말, 8,000바이트 래칫 테스트, 리뷰 receipt 게이트, 배운 점을 docs/solutions/로 쌓는 ce-compound.
- ECC: 훅 중심(Stop 타입체크, 설정 파일 보호, 사실 확인 강요), 커버리지 80% 의무.
- karpathy: 스킬 하나를 CLAUDE.md로 그대로 배포.
- Composio: 대부분 MCP 앱 자동화, `requires:` 키.

## 출처
- https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md · .../skills/skill-creator/scripts/quick_validate.py · .../template/SKILL.md
- https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md · .../skills/test-driven-development/SKILL.md · .../skills/writing-skills/SKILL.md · .../skills/writing-skills/references/discovery.md · .../hooks/hooks.json · .../AGENTS.md
- https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md · .../writing-for-agents/SKILL-MECHANICS.md · .../skills/engineering/tdd/SKILL.md · .../skills/engineering/implement/SKILL.md · .../CLAUDE.md
- https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md · .../skills/test-driven-development/SKILL.md · .../skills/constraint-driven-development/SKILL.md · .../references/definition-of-done.md · .../hooks/session-start.sh · .../CLAUDE.md
- https://github.com/EveryInc/compound-engineering-plugin/blob/main/.agents/skills/ce-skill-work/SKILL.md · .../skills/ce-work/SKILL.md · .../skills/ce-work/references/implementation-loop.md · .../skills/ce-simplify-code/SKILL.md · .../AGENTS.md
- https://github.com/affaan-m/ECC/blob/main/skills/verification-loop/SKILL.md · .../skills/tdd-workflow/SKILL.md · .../hooks/hooks.json · .../scripts/hooks/config-protection.js · .../AGENTS.md · .../CONTRIBUTING.md
- https://github.com/multica-ai/andrej-karpathy-skills/blob/main/skills/karpathy-guidelines/SKILL.md · .../CLAUDE.md
- https://github.com/ComposioHQ/awesome-claude-skills/blob/master/CONTRIBUTING.md · .../changelog-generator/SKILL.md
