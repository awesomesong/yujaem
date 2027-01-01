# AI에게 원하는 방향대로 일을 맡기는 법: 공식 문서와 실무자 방식

질문: 추론으로 방향이 어긋나는 것을 실무자는 어떻게 막나. 첫 조사(2026-12-04)의 원문 확인일은 아래 ‘공식’과 ‘실무자’ 두 절에 적용한다.

## 공식 (Claude Code best practices) [공식]
- 원하는 것이 아직 흐리면 Claude가 먼저 인터뷰하게 한다. 객관식 질문으로 정해지지 않은 부분을 묻고, 답이 모이면 SPEC.md로 쓴다. 만들기는 새 세션에서 그 스펙으로 시작 ("Brainstorm with Claude first")
- 프롬프트에 파일, 증상, '고쳐진 상태'를 처음부터 쓴다. 두 방법 중 선호가 있으면 미리 말한다. 코드에서 읽을 수 없는 정보라서 ("Write a specific prompt")
- 통과/실패로 답하는 검사를 준다. 없으면 사람이 테스트가 된다. 강도는 프롬프트 → /goal → Stop 훅 → 새 리뷰어 순 ("Give Claude a check to run")
- 스펙 대조 리뷰는 "요구 사항이 다 구현됐는지 보고 스타일은 건너뛰라"고 쓴다. 문제를 찾으라고 하면 리뷰어는 늘 뭔가를 찾는다 ("Review against your spec")
- 어떤 설정도 첫 1분을 지켜보다 어긋나면 Esc로 끊는 것을 대신하지 못한다. 두 번 고쳐도 틀리면 /clear 후 새 프롬프트 ("Steer the session")
- https://code.claude.com/docs/en/best-practices

## 실무자 [관행]
- Harper Reed(2025-02): ① "Ask me one question at a time"으로 아이디어를 다듬어 spec.md ② 추론 모델로 작은 단계 계획(prompt_plan.md, todo.md) ③ 단계마다 실행·테스트, 되면 다음. "aggressively keep track", 계획 문서가 있어야 대조할 수 있다. 친구 개발자들도 비슷하게 한다고 씀(obra 포함). https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/
- GitHub spec-kit(★153k, 2026-12-03 push): specify → plan → tasks → implement → converge, "reviewing each result before continuing". 스펙 단계 규칙: 모르는 부분은 맥락·업계 기준으로 합리적으로 추측하고 Assumptions 칸에 적는다. 질문 표시 `[NEEDS CLARIFICATION]`은 범위·사용자 경험에 크게 영향, 해석이 여럿, 합리적 기본값 없음일 때만, 최대 3개, 우선순위 범위 > 보안·개인정보 > 사용자 경험 > 기술 세부. https://github.com/github/spec-kit (README, templates/commands/specify.md)

- obra/superpowers `brainstorming`(★331k 모음, 모델이 스스로 부름): 기능·컴포넌트·새 계획 등 "creative work" 전에 원하는 것과 이유를 먼저 묻고 설계 문서를 쓴 뒤 구현. "Size the Work": 작은 변경은 한 줄짜리 짧은 설계로 끝냄. https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md
- mattpocock `grill-me`(★337k 모음, 사용자만 부름): 흐린 아이디어를 라운드별 질문으로 다듬음. "이미 정확히 말할 수 있으면 필요 없다". 범위는 사용자가 쥔다. 실패 유형은 수동성: "agreed"만 40번 하면 에이전트가 쓴 계획에 고개만 끄덕인 셈이고 결과가 실제보다 확실해 보임. 계획 모드는 끄고 쓴다. https://github.com/mattpocock/skills/blob/main/docs/productivity/grill-me.md

## 재설계에서 정보가 부족할 때 어디까지 진행하나?

[Claude Code 공식 안내](https://code.claude.com/docs/en/best-practices)는 불명확한 요구사항을 질문으로 구체화하고 결과를 판별할 검사를 정하라고 권한다. 이 프로젝트에서는 원본 조사 중 모의 테스트가 추가됐고, API 잔여 호출량은 공개 명세만으로 알 수 없었다.

| 직접 확인한 사례 | 적용 방식 | 한계 |
|---|---|---|
| [obra/superpowers의 brainstorming](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md) | 사용자가 본 접근법과 설계에 대해서만 승인을 인정한다. | 지시문이므로 도구 실행 자체를 막지는 않는다. |

[Claude Code의 지침 설명](https://code.claude.com/docs/en/memory)에 따르면 문서는 실행을 차단하는 설정이 아니다. 위 사례의 승인 범위 구분을 테스트에도 적용했다. 실제 원본만 사용하는 조건은 외부 도구의 기본 동작이 아니라 사용자가 정한 기준이다.

기본값을 가정하는 spec-kit 사례와 달리, 사용자의 결정이나 계정 상황을 대신 정하면 범위와 비용이 달라진다. 이 구분이 다른 세션에서도 지켜지는지는 아직 확인하지 않았다.

<a id="resume"></a>

## 요구사항을 이어서 처리하고 완료를 확인하는 방법

추가 조사(2027-01-01): 이 절의 표에 있는 자료를 확인했다. 완료 조건을 대화에만 남기면 다음 세션에서 현재 상태와 대조하기 어렵다. 유잼은 [진행 기록](../../docs/STATE.md#work-progress)의 같은 행을 갱신하고, 상세 조건과 관측 결과는 원본으로 연결한다.

| 직접 확인한 자료 | 적용한 점 | 한계 |
|---|---|---|
| [Claude Code 공식 지침](https://code.claude.com/docs/en/best-practices) · [메모리](https://code.claude.com/docs/en/memory) | 시작 지침에는 공통 판단 기준을 두고 중복 설명을 줄인다. | 지시문은 실행을 강제하지 않는다. 자동으로 불러오는 파일을 나누기만 해서는 입력량이 줄지 않는다. |
| [GitHub Spec Kit 구현 절차](https://github.com/github/spec-kit/blob/571736d35db0f0611f2faf90bc0703f2eb632670/templates/commands/implement.md) | 작업별 진행을 갱신하고 마지막에 요구사항 충족 여부를 확인한다. | 유잼의 다섯 항목은 사용자 요구에 따른 형식이다. |
| [pi의 실제 지침](https://github.com/earendil-works/pi/blob/0bf1039d2114805fbbc88d9f5493b70205f55398/AGENTS.md#L136-L157) · [컨텍스트 구성](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/how-pi-works.md#context) | 필요한 시점과 읽을 자료를 함께 명시한다. | 파일 분량은 토큰 수나 맥락 유실의 측정값이 아니다. |
| [GitHub 검토 가이드](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/getting-started/helping-others-review-your-changes) · [PyTorch PR 양식](https://github.com/pytorch/pytorch/blob/main/.github/PULL_REQUEST_TEMPLATE.md) | GitHub는 문제·접근법·결과를 설명하도록 권하고, PyTorch는 성능에 영향을 주는 PR에 벤치마크 결과를 요구한다. | 유잼은 주장에 맞는 증거를 제시하는 원칙만 적용한다. 추가 검사에는 기존 승인 기준이 적용된다. |

문서 검사로 확인하는 링크 유효성과 실제 완료 증거를 구분한다. 예를 들어 방문 분석 후보 검토는 이벤트 수신 확인을 대신하지 않는다. 세션 간 재조사 감소량은 측정하지 않았다.

## 공통점
1. 한 번에 받는 게 아니라, 먼저 질문으로 스펙을 만들고 그 스펙을 한 번에 넘긴다
2. 질문은 영향 큰 것 몇 개만. 나머지는 추측하되 '가정' 목록으로 한곳에 보이게 둔다
3. 작은 단계로 나누고 단계마다 결과를 본다
4. 끝났다는 기준을 검사로 준다
5. 사람이 초반에 지켜보고 어긋나면 바로 끊는다
6. 질문의 양은 일의 크기에 맞춘다. 요청이 이미 구체적이면 묻지 않는다 (superpowers, grill-me, 공식 "구체적인 프롬프트")

## 하네스·스킬을 더할 때 (2026-12-04 추가 확인)
- [공식] 두 지시가 모순되면 Claude가 아무 쪽이나 고를 수 있다. 사용자 수준(~/.claude) 규칙과 프로젝트 규칙도 어느 쪽이 이기지 않는다. 주기적으로 낡은·모순 지시를 지우고 `/doctor prompt-audit`로 찾는다 (memory)
- [공식] 강제(훅·deny)는 작게 유지. 훅이 40개면 대부분 Claude가 판단해도 될 선호다. 강조해도 계속 놓치는 줄만 훅으로, 선호에 불과한 훅은 지운다. CLAUDE.md엔 두 번 이상 고친 것 (best-practices)
- [공식] 가장 단순한 방법을 찾고, 필요할 때만 복잡도를 올린다. https://www.anthropic.com/engineering/building-effective-agents
- [관행] Mitchell Hashimoto(2026-02-05) "Engineer the Harness": 에이전트가 실수할 때마다 다시는 안 하게 고친다. AGENTS.md 줄 하나하나가 실제 나쁜 행동에서 나왔다. 단순한 건 AGENTS.md, 아니면 검사 스크립트를 만들고 AGENTS.md에 알린다. https://mitchellh.com/writing/my-ai-adoption-journey
- [관행] superpowers writing-skills: 스킬 없이 에이전트가 실패하는 걸 먼저 보지 않았다면 스킬이 맞는 걸 가르치는지 모른다(RED→GREEN). 새 스킬과 기존 스킬 수정 모두 해당
- [관행] EveryInc ce-skill-work: "Sediment first" 더하기 전에 기준에 안 맞는 줄부터 뺀다. 줄은 검증 가능한 제약·실제로 관찰된 경향 대응·코드에서 알 수 없는 사실일 때만 남는다. 수정 완료 조건에 "바꾼 내용과 모순되는 것이 남지 않음". description에서 형제 스킬과 구분("Use <형제> for …")
- 공통 순서: ① 실제 실패를 본다 ② 기존 지시에서 같은 주제를 찾는다(겹치면 기존 것을 고침) ③ 더하면서 빼고, 한 곳에만 둔다 ④ 넣은 뒤 효과와 모순을 확인한다
