# Anthropic 공식 자료: 여러 에이전트로 일 나누기

조사일 2026-12-17. 하위 에이전트가 원문을 열어 모았고, ✔ 표시 인용은 메인 세션이 원문(curl)에서 다시 찾아 확인했다.

## 출처
- [A] Create custom subagents — https://code.claude.com/docs/en/sub-agents
- [B] Orchestrate teams of Claude Code sessions (실험 기능, 기본 꺼짐) — https://code.claude.com/docs/en/agent-teams
- [C] Best practices for Claude Code — https://code.claude.com/docs/en/best-practices
- [D] Common workflows — https://code.claude.com/docs/en/common-workflows
- [E] Building effective agents (2024-12-19) — https://www.anthropic.com/engineering/building-effective-agents
- [F] How we built our multi-agent research system (2025-06-13) — https://www.anthropic.com/engineering/multi-agent-research-system
- [G] Effective harnesses for long-running agents (2025-11-26) — https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- [H] Harness design for long-running application development (2026-03-24) — https://www.anthropic.com/engineering/harness-design-long-running-apps

## 1. 여러 에이전트를 쓸 때와 쓰지 않을 때
- [E] "we recommend finding the simplest solution possible, and only increasing complexity when needed."
- [F] ✔ "multi-agent systems use about 15× more tokens than chats."
- [F] ✔ "most coding tasks involve fewer truly parallelizable tasks than research"
- [B] ✔ "For sequential tasks, same-file edits, or work with many dependencies, a single session or subagents are more effective."
- [C] ✔ "You get parallelism or a fresh pair of eyes out of it, but not a smarter answer." 맡기는 것만으로 답이 좋아지지 않는다.
- [H] ✔ 전체 하네스가 혼자 돌린 것보다 "over 20x more expensive"($200 대 $9), 결과는 확실히 나았다.

## 2. 역할 나누기
- [E] Orchestrator-workers: 중앙 모델이 일을 나눠 맡기고 결과를 합친다.
- [E] Evaluator-optimizer: 하나가 만들고 하나가 평가한다. 평가 기준이 분명할 때 잘 된다.
- [H] Planner → Generator → Evaluator. 만드는 쪽과 평가하는 쪽이 '완료 조건'(sprint contract)을 먼저 합의한다.
- [B] 처음에는 "tasks that have clear boundaries and don't require writing code"(조사·검토)부터.

## 3. 일 맡기는 법과 결과 모으기
- [F] 하위 에이전트에게 목표, 결과 형식, 쓸 도구·출처, 일의 경계를 준다. 없으면 일이 겹치거나 빈다.
- [A] 하위 에이전트는 대화 기록을 모른다. 지켜야 할 규칙은 지시에 다시 쓴다.
- [F] 결과는 바깥(파일 등)에 저장하고 가벼운 참조만 넘긴다. [H] 에이전트끼리 파일로 주고받는다.

## 4. 따로 떨어진 검토자
- [H] ✔ "agents reliably skew positive when grading their own work." ✔ "Separating the agent doing the work from the agent judging it proves to be a strong lever"
- [C] 새 검토자는 내 추론을 보지 않았기 때문에 도움이 된다. 두 번째 세션이 가장 쉬운 독립 검토자다.
- [C] 검토자를 `tools: Read, Grep, Glob`로 묶으면 고치지 못하게 도구 수준에서 막힌다.
- [C] ✔ "A reviewer that's asked to find problems will always find *something*." 무엇을 건너뛸지 알려 주고, 근거를 요구한다.
- 다른 회사 모델: [C] ✔ 하위 에이전트는 기본으로 "same model (or a smaller one)". 다른 회사 모델을 검토자로 쓰는 공식 안내는 찾지 못함.

## 5. 동시 수정과 커밋
- [D]·[C] 동시에 고치면 각자 worktree(`claude --worktree <이름>`)를 쓴다. 새 checkout에는 `.env`·`node_modules`가 없다(`.worktreeinclude`).
- [B] 같은 파일을 둘이 고치면 덮어쓴다. 파일 묶음을 나눠 맡긴다.
- [C] 사람이 남기는 일: 시작하기, 이번 '완료'의 뜻 정하기, 마지막 머지 승인.
- "오케스트레이터만 커밋한다"는 공식 규칙은 찾지 못함.

## 6. 실패하는 경우
- [F] ✔ 초기에는 "spawning 50 subagents for simple queries". 메인 에이전트를 조금 바꿔도 하위 에이전트 행동이 예측 못 하게 바뀐다.
- [G] 전체 일을 너무 일찍 끝났다고 선언한다.
- [B] 메인이 기다리지 않고 직접 구현을 시작하거나, 오래 내버려 두면 낭비가 커진다.

## 확인 못 함
sub-agents 페이지 뒤쪽 약 14%, worktree·headless·세션 간 메시지·비용 페이지는 열지 않았다.
