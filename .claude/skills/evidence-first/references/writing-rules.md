# 지시 파일 쓰는 기준 (AGENTS.md·CLAUDE.md·스킬·규칙·작업 방식 문서)

근거와 출처: `research/popular-skill-setups/report.md`, `research/delegating-by-intent/report.md` 마지막 절. 이 기준도 바꾸기 전에 원문을 다시 연다.

## 더하기 전에 (겹침·충돌 막기)
1. 실제로 틀린 일이 있었는지 본다. 일어날 것 같다는 이유만으로는 더하지 않고 `docs/QUESTIONS.md`에 메모한다
2. 같은 주제가 이미 있는지 찾는다: `rg -n '<핵심 단어>' AGENTS.md CLAUDE.md .claude docs ~/.claude/skills`. 있으면 새로 쓰지 않고 그곳을 고친다. 두 지시가 다르면 Claude가 아무 쪽이나 고를 수 있고, 전역 스킬과 프로젝트 규칙도 어느 쪽이 이기지 않는다
3. 더하는 만큼 뺀다. 행동을 바꾸지 않는 줄, 다른 파일의 사본, 바뀐 내용과 모순되는 줄을 지운다
4. 규칙은 한 곳에만 쓰고, 다른 곳에서는 파일·스킬 이름으로 가리킨다
5. 전역 스킬(`~/.claude/skills/`)과 부딪히면 전역 파일은 고치지 않고, 이 저장소에서 어느 쪽을 따를지 AGENTS.md에 한 줄로 적거나 사용자에게 `skillOverrides`로 끌지 묻는다

## 어디에 둘까
- 매번 반드시 일어나야 함 → 훅·권한 규칙. 지시 파일은 맥락일 뿐 강제가 아니다
- 숫자로 지킬 기준(줄 수, 위반 0건) → 검사 스크립트·테스트
- 모든 작업에 필요한 사실·약속 → AGENTS.md(Claude Code에만 해당하면 CLAUDE.md)
- 특정 경로 파일을 다룰 때만 필요한 지시 → `.claude/rules/<이름>.md` + `paths:`
- 여러 단계 절차, 반복해서 붙여 넣게 되는 체크리스트 → `.claude/skills/<이름>/SKILL.md`
- 계획 단계부터 켜져야 하는 스킬에는 `paths:`를 두지 않는다. `paths:`가 있으면 맞는 파일을 Read·Edit 도구로 열기 전까지 스킬 목록에 보이지 않는다(셸로 읽으면 끝까지 안 켜진다). 언제 쓰는지는 description 맨 앞에 쓴다. 근거: `research/skill-trigger-test/report.md`
- 스킬의 긴 참고·표·예시 → 같은 스킬 폴더의 `references/`, 본문에서 필요한 지점에 링크

## AGENTS.md·CLAUDE.md·규칙 파일
- 200줄 이하. 코드·설정에서 찾을 수 있는 것(구조, 파일 배치, 스크립트 목록)은 쓰지 않는다
- 쓰는 것: 확인 명령, 오해를 부르는 곳, 저장소에 없는 결정·약속, 두 번 이상 고친 것
- 강조(IMPORTANT, 대문자, 굵은 경고) 대신 목표 행동과 이유를 쓴다

## 스킬
- 폴더명 = `name`, 소문자-하이픈. 본문 500줄 이하
- description: 사용 상황과 트리거 말을 앞에, 무엇을 하는지는 한 줄. 작업 순서는 요약하지 않는다(요약만 보고 본문을 건너뜀). description + when_to_use 1,536자 안
- 배포·외부 발송처럼 부작용 있는 절차는 `disable-model-invocation: true`
- 단계마다 끝났다는 조건, 끝에 완료 기준을 둔다

## 끝내기 전
- `python3 scripts/check_docs.py`: 파일 사이 같은 문장, 줄 수, 없는 파일을 가리키는 링크 0건
- 사용자에게 `/doctor prompt-audit <경로>`를 요청한다(낡은 지시·모순 점검, v2.1.283+)
- 서비스 코드를 쓰기 시작하면 AGENTS.md "문서 규칙"을 `.claude/rules/`(`paths: docs/**, research/**`)로 옮길지 다시 본다
