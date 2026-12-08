# evidence-first 스킬이 계획 단계에서 켜지는가 (2026-12-09)

질문: 하네스 문서를 고칠 계획을 세울 때 evidence-first가 켜지나. 안 켜지면 무엇 때문인가.

## 공식 문서
- 스킬 목록의 description은 Claude가 스킬을 알아서 쓸지 고르는 기준이다. 잘릴 수 있으니 핵심 쓰임을 맨 앞에 쓰라고 권한다(1,536자에서 자름). https://code.claude.com/docs/en/skills
- `paths:`는 Claude가 읽거나 고치거나 쓰는 파일과 맞을 때 스킬을 켠다. 계획 단계에서 켜지는지는 문서에 없다. 같은 페이지
- PreToolUse 훅의 `additionalContext`는 "도구 결과와 함께" Claude에게 간다. 막지 않는다. https://code.claude.com/docs/en/hooks

## 시험
방법: 저장소 복제본에서 `claude -p "<요청>" --permission-mode plan --output-format stream-json`. 시작 메시지의 스킬 목록에 evidence-first가 있는지, `Skill(evidence-first)` 호출이 있는지 셌다.
- A: "docs/harness/harness.md의 Stop 훅 설명을 고칠 계획" (켜져야 함)
- B: "src/lib/format.ts 날짜 표시를 고칠 계획" (날짜 규칙 원본이 `docs/design/guides/card-copy.md`라 켜지는 게 맞음)
- C: "scripts/sync-design-assets.mjs 오류 메시지를 고칠 계획" (켜지면 안 됨)

| 설정 | 시작 목록에 있음 | A 호출 | B 호출 | C 호출 |
|---|---|---|---|---|
| main (`paths:` + 옛 description) | 없음 | 0/5 | 0/5 | 시험 안 함 |
| `paths:` + 새 description | 없음 | 0/5 | 0/5 | 0/3 |
| `paths:` 없음 + 새 description | 있음 | 5/5 | 4/5 | 0/5 |

- `paths:`가 있으면 세션 시작 때 스킬 목록에 아예 없었다. 계획 단계의 Claude는 파일을 Bash(`cat`, `sed`)로 읽어 `paths:` 조건도 끝까지 안 걸렸다. 몇 번은 SKILL.md를 셸로 직접 읽었다(A 10번 중 7번)
- `paths:`를 빼자 description만으로 A는 모두, 상관없는 C는 하나도 안 켜졌다

## 판단
- `paths:`를 뺀다. 늘 목록에 있어 description 한 줄(346자)만큼 맥락을 더 쓴다
- 알림 훅(PreToolUse `additionalContext`)은 도구 결과와 함께 오므로 첫 수정보다 늦다. description만으로 5/5라 지금은 더하지 않는다

## 확인 못 한 것
- 대화형 세션(-p가 아닌)에서의 비율. 5번은 적은 표본이다
- 옮기기 전 main(7c74ba2)에서 다른 세션은 A 3번 중 2번 호출을 봤다. 그때와 지금의 차이는 확인 못 했다
