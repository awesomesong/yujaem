# 설치한 스킬 묶음 세 개(superpowers, agent-skills, pstack)를 작업 단계에 나눠 쓰기

질문: 로그인 보강부터 세 묶음의 스킬을 단계마다 정해 쓸 때, 각 스킬이 실제로 무엇을 하고 이 저장소 규칙과 어디서 부딪히나.
조사일: 2026-12-13. 결정은 [docs/decisions/0003](../../docs/decisions/0003-skill-bundles-by-stage.md).

## 1. 공식 문서 (이번에 연 페이지)
| 무엇 | 확인한 내용 | URL |
|---|---|---|
| 스킬 호출 제한 | `disable-model-invocation: true`면 Claude가 스스로 불러오지 못하고 사람이 `/name`으로 부른다. 서브에이전트에 미리 싣는 것도 막힌다 | https://code.claude.com/docs/en/skills |
| 플러그인 이름 | 플러그인의 구성 요소는 `<플러그인>:<이름>`으로 묶인다(예: `agent-skills:security-auditor`) | https://code.claude.com/docs/en/plugins-reference |
| 계획 모드 | 고치기 전에 Claude가 파일을 읽고 계획을 내놓고, 사람이 승인한다 | https://code.claude.com/docs/en/common-workflows |
| `/security-review` | 현재 브랜치와 origin 기본 브랜치의 **차이**만 본다. origin 원격이 있어야 한다 | https://code.claude.com/docs/en/commands |

## 2. 스킬 원문 (설치본 + GitHub)
| 묶음 · 스킬 | 하는 일 | 파일을 남기나 | 근거 |
|---|---|---|---|
| superpowers:brainstorming | 만들기 전에 사람과 대화로 무엇을 원하는지 정하고, 접근 2~3개를 비교해 고르게 한다. 질문은 앞 답에 이어 하나씩 | 설계 문서를 `docs/superpowers/specs/<날짜>-<주제>-design.md`에 커밋하고 writing-plans로 넘김. 단 "사람의 선호가 둘 다보다 우선" | [SKILL.md@5229860](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md) 281~283줄 |
| superpowers:writing-plans | 계획을 쓴다 | `docs/superpowers/plans/`에 저장 | [SKILL.md@5229860](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-plans/SKILL.md) 16줄 |
| superpowers:test-driven-development | 실패하는 테스트를 먼저 보고 구현 | 테스트 파일 | [SKILL.md@5229860](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/test-driven-development/SKILL.md) |
| superpowers:verification-before-completion | "이 메시지에서 돌리지 않은 명령은 통과라고 말할 수 없다" | 없음 | [SKILL.md@5229860](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md) |
| agent-skills:spec-driven-development | 목표·범위·완료 조건을 명세로 쓰고 사람 승인 뒤 계획 | `SPEC.md`, `tasks/plan.md`, `tasks/todo.md` | 설치본 0.6.19 `skills/spec-driven-development/SKILL.md` 156·191줄 |
| agent-skills:security-and-hardening | OWASP Top 10, 세션 쿠키, 외부 연동, 개인정보 점검 | 없음 | 설치본 `skills/security-and-hardening/SKILL.md` |
| agent-skills:security-auditor (에이전트) | 입력 검사, 리다이렉트 허용 목록, 쿠키 httpOnly·secure·sameSite, 남의 자원 접근(IDOR) 점검 | 없음 | 설치본 `agents/security-auditor.md` Review Scope |
| agent-skills:source-driven-development | 구현 결정을 공식 문서 원문에 대 보고 인용 | 없음 | 설치본 `skills/source-driven-development/SKILL.md` |
| pstack:architect | 코드 전에 바뀌는 시스템을 따라가고 형태(타입·함수·모듈 경계) 두 가지를 그려 고른다 | 없음 | 설치본 0.15.51 `skills/architect/SKILL.md` |
| pstack:interrogate | 여러 모델의 반대 검토자가 변경을 깨 보고, **실행으로 증명된 것만** 보고. 고치지 않음 | 없음 | 설치본 `skills/interrogate/SKILL.md` |
| pstack:blast-radius | 변경이 diff 밖에서 깨뜨릴 것을 찾고, 안전의 근거가 되는 사실 하나를 코드 실행으로 증명 | 없음 | 설치본 `skills/blast-radius/SKILL.md` |
| postgresql (세 묶음 밖, `~/.claude/skills`) | Postgres 스키마·자료형·색인·제약 | 없음 | `~/.claude/skills/postgresql/SKILL.md`(커뮤니티, `risk: unknown`) |

pstack의 architect·interrogate·blast-radius는 셋 다 `disable-model-invocation: true`다. pstack 플러그인의 Claude Code 안내 문서(https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/docs/harness/claude-code.md)는 다른 pstack 스킬을 "Skill 도구가 대부분 거절하니 SKILL.md를 Read해서 따르라"고 한다. 사람이 부를 때는 `/pstack:<이름>`.
interrogate는 `~/.claude/rules/pstack-models.md`의 `interrogate reviewers` 줄로 검토자 모델을 고른다. 이 파일이 지금 없어서 기본값(fable high, opus high, gemini → 세션 모델)으로 돈다.

저장소 별·마지막 푸시(2026-12-13 확인): obra/superpowers 336,820 · 2026-12-12, addyosmani/agent-skills 124,356 · 2026-12-03, cursor/plugins 23,618 · 2026-12-12.

## 3. 이 저장소 규칙과 부딪히는 곳
| 스킬이 말하는 것 | 저장소 규칙 | 어디 |
|---|---|---|
| brainstorming: 설계 문서를 `docs/superpowers/specs/`에 커밋 → writing-plans로 계획 파일 | 계획은 계획 모드로만, 파일로 남기지 않음. 명세는 `docs/04-spec.md` 하나 | `docs/harness/harness.md` 3절, CLAUDE.md "무엇이 원본인가" |
| spec-driven: `SPEC.md`·`tasks/plan.md`·`tasks/todo.md` | 위와 같음. 할 일 목록은 앱의 작업 목록 | 같음 |
| brainstorming: 질문은 하나씩 | AskUserQuestion으로 한 번에 최대 4개 | CLAUDE.md "질문 먼저" |
| TDD 두 개(superpowers, agent-skills)가 모두 설치됨 | 하나만 쓴다 | 이번 결정 |
| TDD: 테스트를 먼저 쓴다 | 있는 테스트·통과선 파일은 사람만 고친다. 새 테스트 파일은 된다 | harness.md 0절, PreToolUse 훅 |
| `/security-review`: 브랜치 차이만 | 이미 main에 있는 코드는 차이에 안 잡힘 → 기존 코드 점검은 security-auditor 에이전트로 | 이번 결정 |

## 4. 확인 못 한 것
- Claude 앱(데스크톱)에서 superpowers가 어디서 설치되는지(`installed_plugins.json`에 없음). 내용은 GitHub 원문으로 확인했다
- pstack interrogate의 여러 모델 검토가 Claude Code에서 gemini 없이 몇 명으로 도는지는 실제로 돌려 봐야 안다
