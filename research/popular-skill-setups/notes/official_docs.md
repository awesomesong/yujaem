# Anthropic 공식 문서: CLAUDE.md·스킬·규칙·훅 구성 기준

조사일 2026-12-03. 모두 이날 페이지를 직접 열어 확인.

## Best practices (https://code.claude.com/docs/en/best-practices)
- 지시는 두 종류. 비결정적(프롬프트, CLAUDE.md, 스킬: 모델이 따를지 정함) / 결정적(훅, deny 규칙, 관리 설정: 하네스가 매번 실행). "완료" 판정도 나뉨: 증거 요청·/goal·/code-review ↔ 테스트·타입체크·Stop 훅·CI
- 강조를 덧붙여도 계속 놓치는 줄은 훅으로 옮길 신호. 반대로 선호에 불과한 훅은 지운다
- CLAUDE.md는 코드에서 알 수 없는 것만: 작업 확인 명령(테스트·타입체크·린트, 파일 하나 테스트), 코드가 오해를 부르는 곳, 저장소에 없는 결정, 두 번 이상 고친 것
- 타입체크 줄은 명령만 적고, 통과를 강제하려면 Stop 훅. 예: `"command": "pnpm tsc --noEmit 1>&2 || exit 2"`. stderr가 Claude에게 이유로 전달. 도구 호출 없이 8번 연속 막으면 하네스가 끝냄
- 코드 일부에만 해당하는 규칙은 `.claude/rules/`에 `paths:`를 달아 둔다
- 팀 절차는 스킬로(`.claude/skills/<name>/SKILL.md`). 이름·설명만 늘 보이고 본문은 필요할 때 읽음. 부작용 있는 절차는 `disable-model-invocation: true`
- 명세 대조 리뷰는 서브에이전트에 "명세의 요구 사항이 다 구현됐는지, 스타일은 건너뛰라"고 직접 쓴다(리뷰어는 항상 뭔가를 찾아내므로)
- 이제 필요 없는 옛 조언: IMPORTANT·대문자 강조(오히려 과하게 적용), "계속해, 게으르지 마"(과작업), CLAUDE.md에 구조·파일 배치 설명(Claude가 저장소를 읽음), 더 나은 답을 위해 서브에이전트에 넘기기(새 리뷰어만 의미 있음)

## Memory (https://code.claude.com/docs/en/memory)
- CLAUDE.md는 강제 설정이 아니라 맥락. 무조건 막으려면 PreToolUse 훅
- 확인 가능한 구체적 지시: "Run npm test before committing"처럼
- 파일당 200줄 이하 목표. 일부에만 해당하는 지시는 경로 규칙으로. `@import`는 정리만 될 뿐 맥락 비용은 같음
- 제목·글머리로 묶고, 서로 모순되는 지시를 없앤다. `/doctor prompt-audit`로 지시 파일의 낡은·모순된 내용 점검 가능
- `.claude/rules/*.md`에 `paths:` 머리말 → 해당 파일을 읽거나 고칠 때만 로드

## Skills (https://code.claude.com/docs/en/skills)
- 같은 지시·체크리스트·여러 단계 절차를 반복해서 붙여 넣거나, CLAUDE.md 일부가 '사실'이 아니라 '절차'로 커졌을 때 스킬로
- 머리말은 모두 선택, description 권장. 핵심 사용 상황을 앞에, description + when_to_use 합계 1,536자에서 잘림
- `paths:`로 특정 파일 작업 때 활성화. SKILL.md는 500줄 이하, 긴 참고는 별도 파일로
- 본문은 무엇을 할지 쓰고, CLAUDE.md와 같은 간결성 기준 적용

## anthropics/skills skill-creator (https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md)
- description이 주된 호출 장치. 무엇을 하고 언제 쓰는지 둘 다. 모델이 스킬을 덜 부르는 경향이 있어 조금 "pushy"하게
- 3단계 로딩: 이름·설명(항상) → 본문(호출 시, 500줄 이하) → 참고 파일(필요 시)
- ALWAYS·NEVER 대문자나 딱딱한 구조는 경고 신호. 왜 중요한지 설명하는 편이 효과적
