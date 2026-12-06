# Yujaem (유잼) — Learn Korean by chatting

한국 밖의 성인 K-콘텐츠 팬이 한국에서 실제로 문자로 하는 일과 관계 대화(친구부터 교수님·집주인 같은 어른까지)의 채팅방에서 상대의 성별·나이를 직접 정하고 연재 에피소드를 골라, SVG 일러스트 아바타로 그린 오리지널 성인 캐릭터와 메신저로 주고받으며 상대의 나이·관계에 맞는 한국어를 쓰게 되는 웹앱. 지금 단계와 할 일은 `venture/STATE.md`.

## 무엇이 원본인가
| 질문 | 파일 |
|---|---|
| 무엇을 만들고, 언제 완료인가, 어떤 순서로 만드나 | `venture/04-spec.md` (수용 조건·만드는 순서) |
| 하지 말 것 (화면 말투, 대사, 결제, 코드) | `venture/docs/anti-patterns.md` |
| 도메인 규칙: 높임·호칭, 대화 카탈로그, 안전, 가격 | `venture/docs/product/` (해당 파일만 읽기) |
| 스택·결제·품질 점검 | `venture/docs/tech/` |
| 화면·컴포넌트·캐릭터 연기 | `venture/design/DESIGN.md`에서 시작. 화면 전체 와이어프레임은 `venture/design/mockups/wireframes.html` |
| 사용자에게 확인할 질문, 아직 답 없는 추정 | `venture/QUESTIONS.md` |
| 시장·경쟁·법 근거 | 요약은 `venture/evidence/`, 원문은 `research/<주제>/` (근거가 필요할 때만) |

## 작업 규칙
- `venture/04-spec.md`가 '승인'으로 표시되기 전에는 서비스 코드를 쓰지 않는다.
- 완료라고 말하기 전에 `venture/docs/tech/harness.md`의 지금 단계 점검을 돌리고 결과를 보여 준다.
- 작업 방식 문서와 설정(이 파일, `venture/docs/tech/`, `venture/design/workflow.md`·`guides/`, `.claude/`)은 `evidence-first` 스킬로 쓴다: 공식 문서·GitHub 실사례를 그 자리에서 열어 확인하고, 에이전트가 구현할 때 열 공식 문서 링크를 그 자리에 둔다.
- LLM·음성·결제는 인터페이스 뒤에 두고, 테스트에서는 가짜 구현을 쓴다.
- 배포, 실결제 키, 외부 발송은 사람이 직접 한다.
- 고객 실명은 `venture/private/`에만.

## 질문 먼저
- 사용자가 말하지 않은 것 중 사용자가 보거나 겪는 것(화면, 대사·말투, 캐릭터, 학습 방식, 가격·범위, 디자인)은 쓰기 전에 질문한다. 추정이 문서에 들어가면 다음 작업이 그것을 사실로 따르기 때문이다.
- 질문은 AskUserQuestion으로 한 번에 최대 4개. 질문만 읽어도 이해되게 쓰고, 추천안이 있으면 첫 번째에 둔다. 다른 스킬이 질문 개수를 다르게 말해도 이 저장소에서는 이 줄을 따른다.
- 답을 못 받으면 `venture/QUESTIONS.md`에 올리고 그 부분은 비워 둔다. 이미 문서에 있는 추정은 `venture/QUESTIONS.md` 순서대로 묻는다.
- 사용자에게 보이지 않는 구현 방식(코드 구조, 파일 배치)은 질문하지 않고 정한다.

## 문서 규칙
- Claude가 코드에서 알아낼 수 있는 것(파일 구조, 코드 설명)은 문서에 쓰지 않는다.
- 같은 사실은 한 곳에만 쓰고 다른 곳은 링크한다. 한 파일 200줄 이하: CLAUDE.md 공식 권장(https://code.claude.com/docs/en/memory)을 기획 문서에도 쓴다.
- 돈 계산은 `~/.claude/skills/idea-to-revenue/scripts/unit_economics.py` 결과만 쓴다.
- 문서에는 지금 기획만 쓴다. 바뀐 내용은 폐기·삭제 메모, 날짜·버전 이력 없이 지운다. 지난 기획은 git 기록에서 찾는다.
- 새 조사는 `research/<주제>/`에 저장한다: 최종 보고서는 `report.md`, 원자료는 `notes/`.
- 금지는 두 곳에만 쓴다: 말·대사·결제·코드는 `venture/docs/anti-patterns.md`, 화면 디자인은 `venture/design/guides/anti-slop.md`. 다른 문서는 지금 하는 것을 긍정형으로 쓴다.
- 기획 결정이 바뀌면 `plan-change` 스킬(`.claude/skills/plan-change/`)로 모든 문서·와이어프레임에 반영하고, 옛 흔적 검색 0건을 보여 준 뒤에 완료라고 한다.
