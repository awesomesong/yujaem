# add-source 스킬: 근거와 시험

2026-12-16. 새 수집 출처를 더하는 절차(`.claude/skills/add-source/SKILL.md`)를 무엇에 근거해 썼고, 실제로 결과를 바꾸는지.

## 세 스킬 묶음에서 가져온 것
원문은 이번에 열었고, 아래 커밋의 GitHub 파일과 설치된 파일이 같음을 확인했다.

| 원문 | 가져온 생각 | 스킬의 어디 |
|---|---|---|
| agent-skills [incremental-implementation](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/incremental-implementation/SKILL.md) "Risk-First Slicing", "Keep It Compilable" | 가장 불확실한 것(쓸 출처가 있는지, 실제 응답)을 먼저 확인하고, 하나 붙일 때마다 점검한다 | 0·1단계, 5단계 |
| pstack [sequence-verifiable-units](https://github.com/cursor/plugins/blob/147a2302d0e023771af7554e55251643a91e0b57/pstack/skills/principle-sequence-verifiable-units/SKILL.md) | 확인할 수 있는 상태로 끝나는 단위로 나누고, 통과 전에는 다음으로 가지 않는다 | 순서 표의 '완료 조건' |
| pstack [explain-the-number](https://github.com/cursor/plugins/blob/147a2302d0e023771af7554e55251643a91e0b57/pstack/skills/principle-explain-the-number/SKILL.md) | 숫자가 다른 것을 재고 있지 않은지 따진다 | 4단계 4번 |
| pstack [make-operations-idempotent](https://github.com/cursor/plugins/blob/147a2302d0e023771af7554e55251643a91e0b57/pstack/skills/principle-make-operations-idempotent/SKILL.md) "what happens if this runs twice?" | 두 번 돌려 본다 | 6단계 |
| pstack [separate-before-serializing-shared-state](https://github.com/cursor/plugins/blob/147a2302d0e023771af7554e55251643a91e0b57/pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md) | 함께 쓰는 상태는 먼저 나눈다 | 작업용 DB, 1단계 3번 |
| superpowers [test-driven-development](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/test-driven-development/SKILL.md) | 실패를 본 뒤 고친다 | 3단계, 4단계 3번 |
| superpowers [verification-before-completion](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md) | 주장마다 그것을 증명하는 출력 | 6단계, 8단계 |

가져오지 않은 것: 단계마다 커밋하기(이 저장소는 사용자가 요청할 때 커밋), 계획 파일 만들기(`docs/decisions/0003-skill-bundles-by-stage.md`).

## 정부24에서 실제로 겪은 일
- 규칙 테스트 51개가 통과한 뒤 실제로 통과한 제목을 모두 읽자 간호사 전용·숙소 지원·응시수수료 면제가 나와 제외 말과 테스트를 더했다
- 가짜 취업 항목 4개 때문에 전체 피드를 세는 `slice-1-feed.spec.ts`가 31 대신 35를 받아 실패했고, 부산에 둔 가짜 항목이 '부산은 비어 있다'는 테스트를 깼다
- 실제 수집을 한 DB에서 가짜 수집을 부르자 안전장치가 작동해 500이 왔다
- `조회수`를 `raw`에 담으면 모든 항목이 날마다 '고침'이 되어 뺐다

## 시험 1: 출처가 정해진 경우
방법: main의 저장소에서 새 에이전트에게 "온통청년을 새 분야 '취업'으로 붙이는 실행 순서를 써라"를 같은 문장으로 시켰다. 스킬이 있다는 말은 하지 않았다. 스킬 없이 3번, 넣고 3번.

| 볼 것 | 없을 때 | 있을 때 |
|---|---|---|
| 통과한 제목을 전부 읽음 | 0/3 (20건, 20건, 10건 표본) | 3/3 |
| 두 번째 수집에서 고친 수도 0인지 봄 | 0/3 (넣은 수만) | 3/3 |
| 전체 피드 개수(31)가 깨질 것을 코드 쓰기 전에 다룸 | 0/3 (뒤늦게 1, 언급 없음 1, E2E를 빼서 피함 1) | 3/3 |
| 스스로 스킬을 찾아 씀 | | 3/3 |

스킬 없이도 세 번 모두 챙긴 것: 승인 전 질문, 실패하는 테스트 먼저, DB 따로 띄우기, 키 값 숨기기, Vercel 키 안내. 그래서 스킬은 이것들을 길게 쓰지 않는다.

## 시험 2: 다른 분야
첫 판은 취업을 만들며 써서 특정 출처 이름이 앞에 나오고, 새 분야의 코드·그림과 출처 찾기가 없었다(사용자 지적). 고치기 전과 뒤에 같은 문장으로 "공간 분야가 비어 있는데 채워 줘" 2번씩, "반려동물 분야를 새로 만들어 줘" 1번씩 시켰다. 끝에 '스킬·문서가 알려 주지 않아 스스로 정한 것'을 적게 했다.

| 볼 것 | 고치기 전 | 고친 뒤 |
|---|---|---|
| 출처 조사 뒤 쓸 곳이 0곳이면 멈춤 | 2/3. 그 2번도 스스로 정한 것이라고 적음 | 3/3, 스킬 단계로 따름 |
| 깨질 E2E를 질문 전에 찾음 | 2/3. 한 번은 순서가 어긋나 스스로 바꿨다고 적음 | 3/3 |
| 상시 장소가 첫날 피드를 덮는 문제를 질문함 | 1/3 | 3/3 |
| 새 분야의 코드·그림 목록(반려동물) | 저장소에서 `cooking`을 찾아 스스로 만듦 | 스킬 표를 따름 |
| 있는 분야(공간)에서 '새 분야' 절을 건너뜀 | 해당 없음 | 2/2 |

고친 뒤에도 스스로 정한 것으로 남은 것: 후보 이름, 파일 이름, cron 시각. 작업마다 달라 스킬에 넣지 않았다. 첫 공개 조건 질문과 새 worktree의 키 안내는 이 시험에서 나와 **시험 뒤에** 더한 두 줄이라 다시 시험하지 않았다.

시험 뒤에 고친 순서: 새 분야의 이름을 `categories.ts`와 DB에 더하는 일을 5단계에서 3단계 앞으로 옮겼다. `src/lib/collect/types.ts`의 `ItemDraft.category`가 `CategorySlug`라서, 목록에 없는 이름을 쓰면 수집 규칙 코드가 타입 검사를 통과하지 못한다. 순서를 글로만 쓰게 한 시험은 이것을 잡지 못했다. 글도 짧게 다시 썼고, 다시 쓴 판은 시험하지 않았다.

## 확인 못 한 것
- 실행 순서를 쓰게 한 시험이다. 그 순서대로 끝까지 지키는지는 다음 출처를 실제로 붙일 때 본다
- 시험 2는 분야마다 1~2번뿐이라 우연을 다 가려내지 못한다
- API 없이 파일이나 누리집으로만 주는 출처에 맞는지 모른다
- 에이전트가 파일을 직접 찾아 읽은 결과다. 새 세션에서 description만으로 스킬이 자동으로 켜지는지는 따로 재지 않았다
