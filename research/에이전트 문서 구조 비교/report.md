# 에이전트 문서 구조 비교: 유잼 vs superpowers·agent-skills·pstack

세 저장소 구조는 `research/반복 작업 자동화/report.md` 2절. 공식 기준은 https://code.claude.com/docs/en/memory (CLAUDE.md, AGENTS.md, `.claude/rules/`).

## 1. 역할별 비교

| 역할 | superpowers | agent-skills | pstack | 유잼 |
|---|---|---|---|---|
| 사람용 첫 화면 | `README.md` | `README.md` | `README.md` + `docs/guide/01~10` | **없음** |
| 에이전트 지시 | `CLAUDE.md`, `AGENTS.md` | `AGENTS.md` | 스킬 + `CLAUDE.md` 대응표 | `CLAUDE.md` (+ 읽히지 않는 `AGENTS.md`) |
| 스펙 | `docs/superpowers/specs/` | `SPEC.md` | 플레이북 안 | `venture/04-spec.md` |
| 계획·진행 | `docs/superpowers/plans/` | `tasks/plan.md` | 할 일 목록 | `venture/STATE.md`, `QUESTIONS.md` |
| 코드 규칙 | 스킬 | `references/`, `CONSTRAINTS.md` | `principle-*` 스킬 | `venture/docs/tech/` |
| 스킬·훅 | `skills/`, `hooks/` | `skills/`, `hooks/`, `agents/` | `skills/`, `agents/` | `.claude/skills/`, `.claude/hooks/` |
| 조사 자료 | 없음 | 없음 | 없음 | `research/` 101개 |
| 이름 규칙 | 영어 소문자-하이픈 | 영어 소문자-하이픈 | 영어 소문자-하이픈 | 한국어 + 띄어쓰기, `01`·`04` 번호 |

## 2. 에이전트가 빠르게 파악하는 데 잘 된 점

- `CLAUDE.md`의 '무엇이 원본인가' 표는 agent-skills `using-agent-skills`, pstack `poteto-mode` 색인과 같은 길잡이다. 질문 → 파일이 한 번에 이어진다.
- 문서가 모두 짧다(가장 긴 기획 문서 `DESIGN.md` 182줄). 공식 권장 200줄 이하.
- 스킬·훅은 공식 위치(`.claude/skills/<이름>/SKILL.md`, `.claude/hooks/`)에 있다.

## 3. 문제

1. **`AGENTS.md`가 읽히지 않는다.** 공식 문서 표: `CLAUDE.md`가 있으면 Claude는 `CLAUDE.md`만 읽고, `AGENTS.md`는 `CLAUDE.md`가 `@AGENTS.md`로 불러올 때만 읽는다. 지금 `AGENTS.md`의 Next.js 경고("이 버전은 학습한 Next.js와 다르다, `node_modules/next/dist/docs/`를 먼저 읽어라")가 Claude에게 전달되지 않는다.
2. **사람용 입구가 없다.** 세 저장소 모두 루트 `README.md`에서 무엇인지·어떻게 실행하는지·폴더가 무엇인지 알려 준다. 유잼은 `CLAUDE.md`(에이전트 지시)뿐이라 다른 사람이 처음 열 곳이 없다.
3. **`venture/`는 흔한 이름이 아니다.** `idea-to-revenue` 스킬의 폴더 이름이라 그 스킬을 모르는 사람은 뜻을 알기 어렵다. 파일 번호도 `01`, `04`만 있어 `02`·`03`이 빠진 것처럼 보인다.
4. **코드 규칙이 기획 폴더 안에 있다.** `venture/docs/tech/`(harness, stack, collection)는 코드를 고칠 때 필요한데 표를 거쳐야 찾는다. 공식 `.claude/rules/`는 `paths: src/**`처럼 정해 두면 그 파일을 만질 때만 자동으로 읽힌다.
5. **도구 캐시와 큰 시안이 문서 사이에 섞여 있다.** `venture/.impeccable/`, `venture/design/.impeccable/critique/`, `venture/design/mockups/*.html`(directions.html 611줄). 문서를 검색하면 이 파일들이 함께 걸린다.
6. **`research/`에 지난 기획이 절반쯤 남아 있다.** 101개 중 48개가 한국어 학습 앱 시절 주제(캐릭터, 음성, 대본, 레벨, 말투 등)다. 색인이 없어서 에이전트가 "레퍼런스"를 찾으면 지금 기획과 반대되는 근거가 함께 나온다.
7. **한국어 + 띄어쓰기 폴더 이름.** 에이전트는 읽을 수 있지만 셸 명령에서 따옴표를 빠뜨리면 실패한다. 세 저장소는 모두 영어 소문자-하이픈을 쓴다. 혼자 쓰는 저장소라면 큰 문제는 아니다.

## 4. 고치는 방법 (아직 적용 안 함)

| # | 방법 | 비용 |
|---|---|---|
| 1 | `CLAUDE.md`에 `@AGENTS.md` 한 줄 | 1줄 |
| 2 | 루트 `README.md`: 무엇인지, 실행 명령, 폴더 지도 | 30줄 안팎 |
| 4 | `venture/docs/tech/*`와 `anti-patterns.md` 코드 부분을 `.claude/rules/`로 옮기고 `paths`를 붙임 | 파일 이동 + 링크 수정 |
| 5 | `.impeccable/` 캐시를 `.gitignore`, 다 쓴 시안 정리 | 작음 |
| 6 | `research/README.md` 색인(지금 기획에 쓰는 조사만), 지난 기획 조사는 지우거나 따로 묶음 | 중간 |
| 3·7 | `venture/` → `docs/`, 영어 파일 이름으로 바꾸기 | 큼: `idea-to-revenue`·`plan-change` 스킬, `CLAUDE.md`, 훅의 경로를 모두 고쳐야 함 |

공식 점검 도구: `/doctor prompt-audit`(v2.1.283 이상)가 CLAUDE.md·AGENTS.md·`.claude/`의 없는 파일 참조와 서로 어긋나는 지시를 찾아 준다.
