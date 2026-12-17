# 이 저장소의 문서 폴더·파일 이름이 업계 표준과 맞나 (조사 보고, 2026-12-18)

규칙: 원문을 그 자리에서 열었고(WebFetch, `gh api`로 소스 파일 직접 열람), 저장소는 읽기만 했다. 개수는 `rg -F`로 셌다(`.git`, `node_modules`, `research/archive/` 제외).

## 1. 표준별 표

| 표준 | 폴더 | 파일 이름 규칙 | 머리 칸 | URL |
|---|---|---|---|---|
| ADR — Nygard 원문 (2011) | `doc/arch/` | `adr-NNN.md`, 번호는 차례대로, 다시 쓰지 않음 | 제목("short noun phrases") / Context / Decision / **Status**(proposed·accepted·deprecated·superseded) / Consequences | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions ("in the project repository under doc/arch/adr-NNN.md") |
| ADR — adr-tools (npryce, 별 5,808, 마지막 push 2024-04-25) | 기본 `doc/adr` ("If the DIRECTORY is not given, the ADRs are stored in the directory `doc/adr`") | 소스 `src/adr-new`: `printf "%04d"` + 제목을 소문자-하이픈으로 → `0001-record-architecture-decisions.md` | 템플릿 `src/template.md`: `# NUMBER. TITLE` / `Date: DATE` / `## Status` / `## Context` / `## Decision` / `## Consequences`. 첫 기록(`src/init.md`)은 "# 1. Record architecture decisions", Status "Accepted" | https://github.com/npryce/adr-tools (README, src/adr-init, src/adr-new, src/template.md, src/init.md를 `gh api`로 열람) |
| adr.github.io | 정하지 않음 | 정하지 않음 | 정하지 않음. "captures a single AD and its rationale", 모음은 decision log | https://adr.github.io/ |
| MADR (adr/madr, 별 2,736) | `docs/decisions` ("Create folder `docs/decisions` in your project") | `NNNN-title-with-dashes.md` | YAML 머리(모두 선택): `status`(proposed/rejected/accepted/deprecated/superseded by …), `date`(YYYY-MM-DD), `decision-makers`, `consulted`, `informed`. 본문: Context and Problem Statement / Decision Drivers / Considered Options / Decision Outcome / Consequences / Confirmation / Pros and Cons | https://adr.github.io/madr/ , https://github.com/adr/madr/blob/main/template/adr-template.md . 첫 기록: MADR 자체 저장소는 `0000-use-markdown-architectural-decision-records.md`, 다음이 `0001-use-CC0-or-MIT-as-license.md` (`gh api repos/adr/madr/contents/docs/decisions`) |
| log4brains (별 1,620, 마지막 push 2024-12-17) | 예시 설정 `adrFolder: ./docs/adr` | 예시는 날짜형 `20200101-your-first-adr.md`. "No required file numbering schema" | 기본 템플릿은 MADR | https://github.com/thomvaill/log4brains |
| GitHub spec-kit (별 156,051) | `specs/[branch-name]/`, 예 `specs/003-chat-system/`. 원칙 파일은 `memory/constitution.md` | 기능 폴더 안에 `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `contracts/` | `spec-template.md`: `**Feature Branch**`, `**Created**`, `**Status**: Draft`, `**Input**` | https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md , templates/spec-template.md(`gh api`) |
| Rust RFC | `text/` | `0000-template.md`를 `text/0000-my-feature.md`로 복사, "Don't assign an RFC number yet; This is going to be the PR number" → PR 번호로 이름 바꿈 | `Feature Name`, `Start Date`, `RFC PR`, `Tracking Issue` (예: text/3498-…md) | https://raw.githubusercontent.com/rust-lang/rfcs/master/README.md |
| Kubernetes KEP | `keps/<sig>/NNNN-이름/` (예 `keps/sig-node/3673-kubelet-parallel-image-pull-limit/`) | "KEPs are now prefixed with their associated tracking issue number", 폴더 안 `README.md` + `kep.yaml` | `kep.yaml`: `status`, `authors`, `owning-sig`, `reviewers`, `approvers`, `creation-date`, `last-updated`, `stage`, `milestone` | https://github.com/kubernetes/enhancements/blob/master/keps/README.md , 템플릿 `keps/NNNN-kep-template/kep.yaml` |
| README.md | `.github/`, 루트, `docs/` 중 하나. 여럿이면 `.github` → 루트 → `docs` 순으로 보임 | `README.md` | — | https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes |
| CONTRIBUTING.md | 루트, `docs`, `.github` 중 하나 | `CONTRIBUTING.md` (대소문자 무관) | — | https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors |
| CHANGELOG.md | (루트, keepachangelog 예시 기준) | `CHANGELOG.md` | 맨 위 `Unreleased`, 버전별 Added/Changed/… | https://keepachangelog.com/en/1.1.0/ (첫 보고서에서 확인) |

ADR 폴더는 표준 사이에서도 갈린다: `doc/arch`(Nygard), `doc/adr`(adr-tools), `docs/decisions`(MADR), `docs/adr`(log4brains 예시). 파일 이름은 **4자리 번호-영어 소문자-하이픈.md** 가 adr-tools·MADR 공통이다.

## 2. 이 저장소 대조 표

| 파일·폴더 | 지금 | 표준 | 판정 |
|---|---|---|---|
| ADR 폴더 | `docs/decisions/` | MADR `docs/decisions` | **맞음 (MADR)** |
| ADR 파일 이름 | `0001-docs-folder-and-english-paths.md`, `0002-wiggle-cover-art.md`, `0003-skill-bundles-by-stage.md` | `NNNN-title-with-dashes.md` (MADR, adr-tools) | **맞음** |
| 첫 ADR | 0001 = 폴더를 docs/로 옮기는 결정 | adr-tools는 0001 = "Record architecture decisions"(ADR을 쓰기로 한 결정), MADR 저장소는 0000 = "Use Markdown Architectural Decision Records" | **다름**(선택 사항). ADR 쓰기로 한 결정 자체의 기록이 없다 |
| ADR 제목 줄 | `# 0001. 기획 문서 폴더를…` | adr-tools `# NUMBER. TITLE` | **맞음** (adr-tools 모양) |
| ADR 상태·날짜 | 본문 한 줄 `상태: 승인 · 날짜: 2026-12-09` | adr-tools: `Date:` 줄 + `## Status` 칸. MADR: YAML `status`, `date` | **내용은 맞음, 모양은 다름**. 한국어 값 '승인'·'대체됨'은 accepted·superseded에 해당 |
| ADR 결정한 사람 | 없음 | MADR `decision-makers`(선택) | **빠짐** |
| ADR 본문 칸 | 상황 / 결정 / 비교한 선택지 / 감수한 것 / 다시 볼 때 | Nygard: Context / Decision / Status / Consequences. MADR: + Considered Options, Confirmation | **대체로 맞음**: 상황=Context, 결정=Decision, 비교한 선택지=Considered Options, 감수한 것=Consequences(나쁜 쪽만). '다시 볼 때'는 표준에 없는 칸. MADR Confirmation(구현 확인) 칸은 없음 |
| 0002 머리줄 | `· 같은 날 고침: 위글그램 → …` | Nygard·MADR: 결정이 바뀌면 새 번호, 옛 것은 superseded | **다름**. 같은 기록 안에서 고친 이력을 적음(CLAUDE.md 규칙 "결정이 바뀌면 새 번호로"와도 어긋남) |
| 스펙 | `docs/04-spec.md` 한 파일, 안에 "만드는 순서" 조각 표 | spec-kit `specs/NNN-이름/spec.md`(기능마다 폴더), RFC `text/NNNN-이름.md`, KEP `keps/<sig>/NNNN-이름/` | **다름**. 업계 표준은 '기능(제안)마다 파일·폴더 하나 + 번호'. 이 저장소는 제품 전체 스펙 한 파일(결정 0003에서 정함) |
| `01-`·`04-` 번호 | `docs/01-idea-brief.md`, `docs/04-spec.md` (02·03은 없음) | 위 어느 표준에도 없음 | **표준 아님**. 출처: `.claude/skills/idea-to-revenue/SKILL.md` 단계표(1단계 `01-idea-brief.md`, 3단계 `03-decision.md`, 4단계 `04-spec.md`, 5단계 `05-plan.md`)와 `references/phase-1-interrogate.md:77`, `phase-4-spec.md:7`. 결정 0001은 폴더 `venture/`(이 스킬의 폴더 이름)를 `docs/`로 바꿨지만 파일 이름 번호는 그대로 둠 |
| `STATE.md` | `docs/STATE.md` | 업계 표준 이름 아님. 같은 스킬(`SKILL.md:16, :76`, `templates/STATE.md`)이 정한 이름. 가장 가까운 공식 예는 Anthropic 하네스 글의 `claude-progress.txt`(첫 보고서) | **스킬 관례** |
| `QUESTIONS.md`, `anti-patterns.md` | `docs/` | 해당 표준 없음 | 표준 없음(판정 불가) |
| `docs/design/`, `docs/harness/`, `docs/tech/` | 주제별 하위 폴더 | GitHub 문서는 `docs/`를 README·CONTRIBUTING 위치로만 언급. 하위 폴더 표준은 찾지 못함 | 표준 없음 |
| `research/<주제>/report.md` + `notes/` | 58개 폴더, 모두 영어 소문자-하이픈(검사 결과 어긋난 이름 0개), `archive/` 62개 | 해당 표준 없음. 이름 모양은 MADR·adr-tools 파일 이름 관례(소문자-하이픈)와 같음 | 저장소 자체 규칙, 지켜지고 있음 |
| 루트 `README.md` | **없음** (루트·`docs/`·`.github/` 모두 없음) | GitHub가 첫 화면에 보여 주는 파일 | **빠짐** |
| `CONTRIBUTING.md` | 없음. 대신 `CLAUDE.md`, `AGENTS.md`(루트), `.github/pull_request_template.md` | GitHub 관례 | 빠짐(1인 저장소라 필요성 낮음) |
| `CHANGELOG.md` | 없음 | keepachangelog | 빠짐(첫 보고서: 아직 버전·사용자 없음) |

## 3. 표준에 맞추려면 바꿀 것, 그리고 깨질 수 있는 것

### 바꿀 것 (작은 것부터)
1. **ADR 머리에 칸 추가**: `결정한 사람:` (MADR `decision-makers`). 형식을 MADR처럼 YAML(`status`, `date`, `decision-makers`)로 바꿀지는 선택 — 지금 한 줄 형식도 adr-tools의 `Date:`·Status와 내용이 같다.
2. **0002의 "같은 날 고침" 이력**: 표준대로라면 새 번호(0004)로 쓰고 0002를 '대체됨: 0004'로. 또는 저장소 규칙("문서에는 지금 기획만")에 따라 이력 문구만 지움.
3. **(선택) 0000 기록 추가**: "결정을 ADR로 docs/decisions에 남긴다"(MADR·adr-tools의 첫 기록과 같은 역할). 번호를 0000으로 하면 기존 0001~0003은 그대로.
4. **(선택) `01-idea-brief.md` → `idea-brief.md`, `04-spec.md` → `spec.md`**: 번호 접두사는 표준이 아니고 스킬 단계 번호다. 02·03이 비어 있어 처음 보는 사람이 헷갈릴 수 있다.
5. **(선택) 루트 `README.md`**: GitHub 첫 화면. 결정 0001 '상황'에 "README보다 폴더 목록을 먼저 본다"고 적혀 있어 일부러 안 둔 것일 수 있음 — 사용자 확인 필요.
6. 스펙을 spec-kit처럼 `specs/NNN-이름/`으로 쪼개는 것은 결정 0003("명세는 `docs/04-spec.md` 하나")과 반대라, 하려면 새 결정 기록이 필요.

### 바꿀 때 깨질 수 있는 곳 (`rg -F`, 파일 수 / 줄 수)

| 바꾸는 이름 | 쓰는 곳 | 비고 |
|---|---|---|
| `04-spec.md` | 33개 파일 / 47줄 | 문서·스킬 + 코드 주석(`src/lib/search.ts`, `login-notices.ts`, `collect/job-rules.ts`, `sources/gov24.ts`, `sources/youth.ts` 등). 실행 코드가 경로를 읽지는 않음(주석만) |
| `01-idea-brief.md` | 6개 / 8줄 | 대부분 idea-to-revenue 스킬과 그 evals(`evals/interview-notes-to-brief/graders/01-brief-exists.md`가 `docs/01-idea-brief.md` 생성을 채점) — 이름을 바꾸면 스킬 평가가 깨짐 |
| `STATE.md` | 17개 / 26줄 | idea-to-revenue `SKILL.md`가 세션 시작 때 `docs/STATE.md`를 읽음 |
| `QUESTIONS.md` | 11개 / 18줄 | CLAUDE.md, 코드 주석 1곳(`src/components/account-menu.tsx`) |
| `docs/decisions` | 9개 / 10줄 | 코드 주석 2곳(`src/lib/wiggle.ts`, `wiggle.test.ts`), `scripts/gen_wiggle.py` 독스트링 1곳. ADR 폴더 이름은 이미 MADR과 같아 바꿀 이유 없음 |
| `.claude/skills/idea-to-revenue` 자체를 가리키는 곳 | 13개 파일 | 스킬 파일 이름 규칙을 바꾸면 스킬 안 `references/`·`templates/`·`evals/`도 함께 고쳐야 함 |

경로를 하드코딩해 실행하는 스크립트·훅은 찾지 못했다: `scripts/`, `.claude/settings.json`, `.claude/hooks`, `.githooks`, `.github`에서 위 이름이 나오는 곳은 `scripts/gen_wiggle.py` 독스트링 1줄뿐. `scripts/check_docs.py`는 `docs/` 접두사로 줄 수만 검사(70행)하므로 이름 바꾸기에 영향 없음. 즉 깨지는 것은 **문서 링크와 스킬 지시문**이지 프로그램 동작은 아니다. 이름을 바꾸면 CLAUDE.md 규칙대로 `plan-change` 스킬로 옛 이름 검색 0건을 확인해야 한다.

## 4. 확인 못 한 것
- adr-tools README에는 파일 이름 형식이 적혀 있지 않다. 소스(`src/adr-new`의 `printf "%04d"`, slug 규칙)로 확인했다. adr-tools 마지막 push가 2024-04-25로 유지보수가 거의 멈춘 상태다.
- log4brains: 기본 폴더·파일 이름이 문서에 '예시'로만 나온다(필수 규칙 아님). 유지보수 상태는 저장소 페이지에서 확인 못 함(마지막 push 2024-12-17만 확인).
- KEP 폴더 만들기 절차(템플릿 폴더 복사)는 `keps/README.md`에 단계로 나오지 않았다. 이름 규칙은 "prefixed with their associated tracking issue number"와 실제 폴더(`keps/sig-node/3673-…`)로 확인.
- `docs/` 하위 폴더(design·harness·tech)나 `STATE.md`·`QUESTIONS.md`·`anti-patterns.md` 같은 이름에 대한 업계 표준은 찾지 못했다(GitHub 문서는 `docs/`를 README·CONTRIBUTING 위치로만 다룸).
- 루트 README가 없는 것이 결정 0001에서 의도한 것인지는 문서에 직접 적혀 있지 않다(상황 칸의 한 줄로 추정만 가능).
