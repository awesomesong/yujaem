# CLAUDE.md·스킬·규칙 파일 구성: 공식 문서와 인기 스킬 모음 대조

기준일 2026-12-03. 원자료: [공식 문서 메모](notes/official_docs.md), [GitHub 스킬 모음 조사](notes/github_skills.md).
목적: 이 저장소의 CLAUDE.md, `.claude/skills/`, `venture/docs/tech/harness.md`를 근거에 맞게 짜는 기준을 정한다.

## 공식이 정한 것 [공식]
- 지시 파일(CLAUDE.md·스킬)은 맥락일 뿐 강제가 아니다. 매번 일어나야 하는 것은 훅·권한 규칙으로 (best-practices, memory)
- CLAUDE.md: 파일당 200줄 이하, 코드에서 알 수 없는 것만(확인 명령, 오해를 부르는 곳, 저장소에 없는 결정, 두 번 이상 고친 것). 구조·파일 배치 설명, IMPORTANT·대문자 강조는 옛 조언 (best-practices, memory)
- 2026-12-06 다시 확인: memory 문서 "Size: target under 200 lines per CLAUDE.md file", "Files over 200 lines consume more context and may reduce adherence". 기획 문서(`venture/`)에 대한 공식 줄 수 기준은 없음. 이 저장소는 같은 200줄을 기획 문서에도 쓰기로 함(사용자 결정) [추론: 공식 근거는 CLAUDE.md까지]
- 일부 파일에만 해당하는 지시는 `.claude/rules/*.md` + `paths:`. 일치하는 파일을 Read·Write·Edit할 때 로드됨 (memory)
- `/doctor prompt-audit`: 지시 파일의 낡은 지시, 없는 파일 참조, 서로 모순을 찾아 고칠 안을 보고. v2.1.283+ (memory)
- 스킬: 반복해서 붙여 넣는 절차가 생기면 만든다. description은 무엇+언제, 핵심 사용 상황을 앞에(description + when_to_use 1,536자에서 잘림). SKILL.md 500줄 이하, 긴 참고는 별도 파일. 부작용 있는 절차는 `disable-model-invocation: true` (skills)
- skill-creator: description이 주된 호출 장치라 조금 "pushy"하게. 대문자 ALWAYS/NEVER는 경고 신호, 이유를 설명. 스킬 있이/없이 돌려 비교하는 평가 루프 (anthropics/skills)
- https://code.claude.com/docs/en/best-practices , https://code.claude.com/docs/en/memory , https://code.claude.com/docs/en/skills , https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md

## 인기 스킬 모음이 공통으로 하는 것 (3곳 이상) [관행]
대상: mattpocock/skills, obra/superpowers, affaan-m/ECC, anthropics/skills, addyosmani/agent-skills, EveryInc/compound-engineering-plugin 등 8곳(별·스킬 수는 notes 참고)
1. frontmatter는 name·description이 기본, name은 폴더명과 같은 소문자-하이픈
2. description에 "언제 쓰는지" 트리거를 넣고, 작업 순서는 요약하지 않는다. 요약을 읽은 에이전트가 본문 대신 요약대로 하기 때문 (superpowers, addy, EveryInc)
3. SKILL.md는 짧게, 상세는 `references/`나 형제 파일로 빼고 필요한 지점에서 가리킨다
4. 행동을 바꾸지 않는 줄은 지운다. 환경(설정 파일, 폴더 구조)을 다시 적은 문장은 낡는 사본이라 지운다 (mattpocock "cache", addy, EveryInc)
5. 금지보다 목표 행동을 긍정형으로. 금지는 긍정형으로 못 쓰는 안전장치일 때만 (mattpocock, anthropics, EveryInc)
6. 다른 스킬은 이름으로 가리키고 복사하지 않는다
7. 스킬 끝에 완료 기준·검증 체크를 둔다. 체크마다 증거가 필요 (superpowers, addy, EveryInc, ECC)
8. 완료 증거는 주로 프롬프트 규칙, 훅으로 강제하는 곳은 소수(ECC). 테스트 약화 막기는 "테스트를 약하게 하거나 지워서 통과시키지 않는다" 규칙이나 diff 검사(addy floor-guard, EveryInc)
9. 스킬 자체도 평가로 확인한다(발동해야 할 요청·하지 말아야 할 요청)

## 공식과 관행이 다른 점
- description 길이: anthropics는 "pushy"하게 길게, superpowers·mattpocock은 짧게. 공식 문서는 "핵심 사용 상황을 앞에"만 정함 → 사용 상황을 앞에 두고 작업 순서 요약은 빼는 쪽이 둘 다 만족 [추론]
- 금지문: 공식·대부분은 이유 설명, superpowers는 이미 아는 규칙을 어길 때 일부러 금지문+변명 표 → 지금 규칙 위반 사례가 없으니 이유 설명을 기본으로 [추론]

## 이 저장소에 적용 (2026-12-03)
| 파일 | 확인 | 조치 |
|---|---|---|
| CLAUDE.md | 37줄, 구조 설명 없음, 확인 명령은 아직 없음(코드 전) | 굵은 강조 2곳 제거. "무엇이 원본인가" 표는 어느 문서가 원본인지라는 저장소에 없는 약속이라 유지 [공식·관행 4] |
| CLAUDE.md "문서 규칙" | 지금은 작업 대부분이 문서라 경로 규칙으로 옮겨도 로드가 거의 항상 일어남. 새 research 파일은 처음 쓰기 전에 규칙이 필요 | 서비스 코드를 쓰기 시작할 때 `.claude/rules/`로 옮김 [추론] |
| evidence-first | description이 작업 순서를 요약함 | 사용 상황을 앞에, 순서 요약 제거. 쓰기 기준을 `references/writing-rules.md`로 분리 [공식·관행 2·3] |
| plan-change | 68줄, 끝에 0건 확인 있음 | description을 사용 상황 먼저로 [공식] |
| harness.md 0절 | 테스트 보호 줄 | "기준을 낮춰서"도 실패에 포함 [관행 8] |
- 적용 안 함: AGENTS.md 심링크(Claude Code만 씀), 사용자 전용 스킬(부작용 있는 스킬이 아직 없음), 스킬 평가 자동화(스킬 2개뿐, 바꿀 때 예시 요청으로 확인)

## 확인 못 한 것
ECC·Composio는 스킬 3개씩 표본만 읽음. 스킬 평가가 실제로 발동률을 얼마나 바꾸는지는 공개 수치를 찾지 못함.
