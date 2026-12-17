# 0003. 스킬 묶음 세 개를 작업 단계마다 정해 쓰기

상태: 승인 · 날짜: 2026-12-13 · 결정한 사람: awesomesong

## 상황
- superpowers, agent-skills, pstack 세 묶음이 함께 설치되어 같은 일을 하는 스킬이 여럿이다(테스트 먼저 하기 두 개, 명세 쓰기 두 개, 보안 점검 여러 개). 단계마다 무엇을 쓸지 정하지 않으면 세션마다 다른 스킬을 고른다
- 몇몇 스킬은 계획·명세를 파일로 남기고 질문을 하나씩 하라고 한다. 이 저장소는 계획을 파일로 남기지 않고, 명세는 `docs/spec.md` 하나이며, 질문은 한 번에 최대 4개다
- 로그인 보강(탈퇴, 약관, 보안 점검)부터 이 순서로 일한다. 스킬마다 확인한 원문과 저장소 규칙과의 차이: [research/skill-bundle-workflow](../../research/skill-bundle-workflow/report.md)

## 결정
| 단계 | 쓰는 것 | 쓰는 방식 |
|---|---|---|
| 설계 | superpowers:brainstorming, pstack:architect | brainstorming은 사람이 보거나 겪는 것(화면, 문구, 범위)을 묻고 접근을 비교한다. architect는 정해진 기능의 코드 형태(타입, 함수, 모듈 경계) 두 가지를 그려 고른다 |
| 명세 | agent-skills:spec-driven-development | 목표·범위·완료 조건을 `docs/spec.md` "만드는 순서"의 조각과 완료 조건으로 쓴다 |
| 데이터 | postgresql | 테이블·제약·색인·RLS 마이그레이션을 쓸 때 |
| 보안 | agent-skills:security-and-hardening, agent-skills:security-auditor(에이전트), pstack:interrogate, pstack:blast-radius, `/security-review` | 만들 때는 security-and-hardening. 이미 있는 코드 점검은 security-auditor와 interrogate(실행으로 증명된 것만 남김). 고친 diff가 다른 곳을 깨는지는 blast-radius. 브랜치 차이는 커밋 전 `/security-review` |
| 외부 연동 | agent-skills:source-driven-development | Supabase Auth, OAuth 공급자처럼 바깥 서비스 동작은 공식 문서 원문을 열어 맞춘다 |
| 테스트 | superpowers:test-driven-development, `verify`, `api-boundary` | 실패하는 테스트 먼저. 화면을 바꾸면 verify, route·서버 액션·주소 쿼리를 바꾸면 api-boundary |
| 마무리 | superpowers:verification-before-completion | 완료라고 말하기 전에 harness.md의 점검 명령을 그 메시지에서 다시 돌린다 |

저장소 규칙과 부딪힐 때는 저장소 규칙을 따른다(스킬 지시 < CLAUDE.md·harness.md):
- 계획 파일: brainstorming의 `docs/superpowers/specs/` 설계 문서, writing-plans의 `docs/superpowers/plans/`, spec-driven의 `SPEC.md`·`tasks/`는 만들지 않는다. 계획은 계획 모드로 세워 승인받고, 정해진 내용은 `docs/spec.md`·`docs/STATE.md`·`docs/QUESTIONS.md`에 쓴다. brainstorming 원문도 "사람의 선호가 우선"이라고 한다
- 질문 개수: brainstorming의 "하나씩" 대신 AskUserQuestion으로 한 번에 최대 4개(CLAUDE.md "질문 먼저")
- 테스트 파일: 테스트 먼저 쓰기는 새 테스트 파일로 한다. 있는 테스트와 통과선은 고치지 않는다(harness.md 0절)
- 승인 전 코드: brainstorming·spec-driven이 끝나도 `docs/spec.md`의 새 조각을 사람이 승인하기 전에는 그 조각의 코드를 쓰지 않는다

pstack의 architect·interrogate·blast-radius는 Claude가 스스로 부르지 못한다(`disable-model-invocation: true`, https://code.claude.com/docs/en/skills). 사람이 `/pstack:<이름>`을 치거나, 사람이 대화에서 이름을 말하면 Claude가 SKILL.md를 읽고 따른다(pstack 플러그인의 Claude Code 안내 문서).

## 비교한 선택지
| 선택지 | 장점 | 단점 | 판단 |
|---|---|---|---|
| 정하지 않고 description대로 자동 선택 | 설정할 것이 없다 | 같은 일을 하는 스킬이 세션마다 바뀌고, 계획 파일이 생긴다 | 제외 |
| 한 묶음만 쓰기(superpowers) | 지시가 서로 부딪히지 않는다 | 보안 점검·공식 문서 대조·코드 형태 설계가 약하다 | 제외 |
| 단계마다 한 스킬씩 정하고, 부딪히면 저장소 규칙 | 각 묶음의 강한 부분만 쓴다 | 사람이 정한 표를 기억해야 하고, 묶음이 바뀌면 다시 봐야 한다 | 선택 |

## 감수한 것
- agent-skills의 test-driven-development와 spec-driven의 파일 출력, superpowers의 writing-plans는 쓰지 않는다. 같은 일을 두 번 하지 않기 위해서다
- pstack 세 스킬은 사람이 이름을 말해야 돈다. 빠뜨리면 그 점검이 없다
- interrogate의 검토자 모델 설정 파일(`~/.claude/rules/pstack-models.md`)이 없어 기본값으로 돈다. 바꾸려면 사람이 `/pstack:setup-pstack`
- `/security-review`는 브랜치 차이만 봐서, 이미 main에 있는 코드는 security-auditor로 따로 본다

## 다시 볼 때
- 세 묶음 중 하나를 지우거나 크게 판올림할 때
- 스킬 지시와 저장소 규칙이 이 표에 없는 곳에서 다시 부딪힐 때
