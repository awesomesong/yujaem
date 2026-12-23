# 결정·승인·구현 진행을 어떻게 기록하나 (조사 보고, 2026-12-18)

모든 내용은 이번에 직접 연 URL과 `gh api`로 확인했다. 인용은 짧게 원문 그대로 옮겼다.

## 1. 한눈에 보는 표

| 방식 | 무엇을 기록 | 승인자 표시 | 구현 진행 표시 | 근거 URL |
|---|---|---|---|---|
| ADR (Nygard 원문) | 결정 하나와 그 이유. 번호를 차례로 붙임 | 따로 칸 없음. 상태 "proposed"(아직 합의 전) → "accepted"(합의됨) | 없음. 뒤집히면 지우지 않고 "superseded"로 표시하고 새 기록을 가리킴 | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions ("Numbers will not be reused", "keep the old one around, but mark it as superseded") |
| adr.github.io | ADR 묶음 = decision log | 언급 없음 | 언급 없음 | https://adr.github.io/ ("captures a single AD and its rationale") |
| MADR 템플릿 | 상태·날짜·결정한 사람·의견 준 사람·알린 사람 | **`decision-makers`** 칸: "list everyone involved in the decision" | **Confirmation** 칸(선택): 결정이 실제로 지켜졌는지 무엇으로 확인하나(리뷰, 테스트) | https://github.com/adr/madr/blob/main/template/adr-template.md |
| Google design doc | 설계와 대안 비교 | 정식 승인 칸 없음. 문서 댓글 또는 리뷰 회의 | 상태 칸 없음. "If the designed system hasn't shipped yet, then definitely update the doc" | https://www.industrialempathy.com/posts/design-docs-at-google/ |
| Rust RFC | 언어 변경 제안 | 팀이 FCP(10일 마지막 의견 기간) 뒤 PR을 **merge**하면 승인. merge 기록이 곧 승인 기록 | RFC 머리에 `Tracking Issue:` 링크. "Every accepted RFC has an associated issue tracking its implementation" | https://github.com/rust-lang/rfcs/blob/master/README.md |
| Python PEP | 언어 변경 제안 | `PEP-Delegate` 칸(결정할 사람), `Resolution:` 칸(승인 발표 글 링크). 최종 권한은 Steering Council | 상태 `Accepted`(승인) ≠ `Final`(구현이 본 저장소에 들어감). "When the reference implementation is complete ... the status will be changed to "Final"" | https://peps.python.org/pep-0001/ |
| Kubernetes KEP | 기능 제안 + 출시 계획 | `kep.yaml`의 **`approvers:`**, `reviewers:` 칸(사람 아이디) | `status:`(provisional/implementable/implemented…), `stage:`(alpha/beta/stable), `milestone:` 버전, README의 **Implementation History** 칸 | https://github.com/kubernetes/enhancements/blob/master/keps/NNNN-kep-template/kep.yaml, 같은 폴더 README.md ("Major milestones in the lifecycle of a KEP should be tracked in this section") |
| PR 본문·이슈 연결 | 이 변경이 무엇을 왜 | GitHub PR 리뷰 승인(도구 기록) | `closes #12`처럼 쓰면 PR이 기본 브랜치에 합쳐질 때 이슈가 자동으로 닫힘 | https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue ("its linked issue is automatically closed") |
| Conventional Commits | 커밋 한 개의 종류와 설명 | 꼬리줄 `Reviewed-by: Z` 가능 | 꼬리줄 `Refs: #123`로 이슈·스펙 연결 | https://www.conventionalcommits.org/en/v1.0.0/ |
| CHANGELOG (keepachangelog) | 사용자에게 의미 있는 변경을 버전별로 | 없음 | 맨 위 `Unreleased` 칸. "Changelogs are _for humans_, not machines", 커밋 로그를 그대로 붓지 말 것 | https://keepachangelog.com/en/1.1.0/ |
| Anthropic 긴 작업 하네스 | 기능 목록(JSON, 기능마다 `passes` 칸), 진행 기록 `claude-progress.txt`, git 커밋 | 없음(사람 승인 단계 언급 없음) | 에이전트는 "edit this file only by changing the status of a passes field". 테스트를 지우거나 고치는 것은 금지 | https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents |
| Claude Code best-practices | `SPEC.md`(인터뷰로 쓰는 명세) | 없음 | 새 세션이 SPEC.md로 구현, 검토 에이전트가 "review ... against SPEC.md, check every requirement is implemented" | https://code.claude.com/docs/en/best-practices |
| GitHub spec-kit | spec-template: `**Status**: Draft`; tasks-template: `- [ ] T001 …` 체크 목록 | 명세 머리 Status 칸만. 승인자 칸 없음 | implement 명령: "For completed tasks, make sure to mark the task off as [X] in the tasks file" | https://github.com/github/spec-kit (templates/spec-template.md, tasks-template.md, commands/implement.md를 `gh api`로 열람) |
| Kiro specs | requirements.md / design.md / tasks.md | 단계마다 Review 버튼으로 댓글. 정식 승인 게이트는 문서에 자세히 없음 | "Tasks are updated as in-progress or completed" | https://kiro.dev/docs/specs/ |

정리하면, 큰 프로젝트일수록 **승인(Accepted)과 구현 완료(Final/implemented)를 다른 값으로 나누고**, **승인한 사람을 이름으로 적거나(KEP `approvers`, MADR `decision-makers`, PEP `PEP-Delegate`), 승인 순간의 기록에 링크(PEP `Resolution`, RFC의 merge된 PR)** 를 건다. 구현 진행은 문서 안의 칸(KEP Implementation History, spec-kit `[X]`, Anthropic `passes`)이나 **추적 이슈 링크**(RFC Tracking Issue)로 남긴다.

## 2. 실사례 표 (별 수·마지막 커밋은 2026-12-18 `gh api`로 확인)

| 저장소 | 별 | 마지막 커밋 | 어떤 파일에 어떻게 |
|---|---|---|---|
| kubernetes/enhancements | 3,997 | 2026-12-15 | `keps/sig-node/3673-.../kep.yaml`: `status: implemented`, `approvers: - "@mrunalp"`, `reviewers:`, `milestone: alpha "v1.27" / beta "v1.32" / stable "v1.35"`, `last-updated: 2025-10-09`. README 끝에 `## Implementation History` 아래 `### Alpha` 등 단계별 기록 |
| rust-lang/rfcs | 6,650 | 2026-12-10 | `text/3498-lifetime-capture-rules-2024.md` 머리: `RFC PR: rust-lang/rfcs#3498`, `Tracking Issue: rust-lang/rust#117587`. 승인은 PR merge, 구현은 다른 저장소의 이슈로 |
| python/peps | 5,049 | 2026-12-16 | `peps/pep-0701.rst` 머리: `Status: Final`, `Python-Version: 3.12`, `Resolution: 14-Mar-2023 <토론 글 링크>`. 승인 발표 글에 바로 링크 |
| backstage/backstage (실제 제품) | 35,075 | 2026-12-17 | `docs/architecture-decisions/adr000~adr015`. 상태 칸 대신 제목에 `[superseded]`와 "superseded by ADR014" 알림 상자. 패키지마다 `CHANGELOG.md`(버전 → Patch Changes) |
| adr/madr | 2,736 | 2026-12-11 | 자기 결정을 `docs/decisions/0000~`에 MADR로 기록. 0018 "Use 'Confirmation' as Heading": 결정이 실제 구현됐는지 확인하는 칸을 왜 두는지 |
| github/spec-kit | 156,051 | 2026-12-17 | `templates/spec-template.md`(`**Status**: Draft`), `tasks-template.md`(`- [ ] T001 …`), `commands/implement.md`(끝난 작업은 `[X]`) |

## 3. 이 저장소와 비교

읽은 파일: `docs/04-spec.md`, `docs/decisions/0001~0003`, `docs/STATE.md`, `.github/pull_request_template.md`, `CLAUDE.md`, 최근 커밋 메시지.

**이미 하는 것**
- 결정 기록: `docs/decisions/000N`에 상태·날짜·상황·결정. Nygard ADR과 같은 모양이고, 바뀌면 새 번호와 '대체됨: 000N'(CLAUDE.md) — Nygard·Backstage와 같다.
- 스펙 승인: `04-spec.md` 맨 위 `승인: [x] 승인`, 조각 11처럼 "사람 승인 전" 표시.
- 구현 기록: Conventional Commits + 본문에 "왜", PR 템플릿(이유·바뀐 것·확인·하지 않은 것). keepachangelog·Conventional Commits가 맡기는 일을 커밋·PR이 이미 맡고 있다.
- 진행 상태: `STATE.md` 첫 줄 "조각 0·1·2·3·4·8·5 완료(main 반영)".

**빠진 것**
1. **누가, 언제 승인했나.** `[x] 승인`에는 사람·날짜·근거 링크가 없다. ADR 0001~0003도 `상태: 승인 · 날짜`만 있고 결정한 사람이 없다. KEP `approvers`, MADR `decision-makers`, PEP `Resolution`(승인 발표 링크)에 해당하는 칸이 없다. 1인 저장소라 "사람=창업자"는 당연하지만, **AI가 쓴 것인지 사람이 승인한 것인지** 구분이 파일에 남지 않는다(체크박스는 AI도 칠 수 있다).
2. **조각별 승인과 구현 상태가 한곳에 없다.** `04-spec.md` "만드는 순서" 표에는 상태 칸이 없고, 완료 여부는 `STATE.md` 문장 안에만 있다. 조각 11의 승인 대기는 본문 굵은 글씨로만 표시된다. PEP처럼 '승인됨'과 '구현 끝'을 다른 값으로 나누지 않는다.
3. **구현과의 연결.** 조각마다 어떤 PR로 끝났는지 링크가 없다(RFC의 Tracking Issue, KEP Implementation History, GitHub `closes #` 같은 것). 지금은 `git log`를 뒤져야 한다.
4. 결정이 실제로 지켜졌는지 확인하는 칸(MADR Confirmation)이 ADR에 없다 — 다만 이 저장소는 harness 점검이 그 역할을 일부 한다.

## 4. 추천 (1인 + AI 에이전트 저장소에 맞는 가장 작은 방식)

### 추천 1: `04-spec.md` "만드는 순서" 표에 **상태 칸 하나**를 더하고, 승인은 사람 이름·날짜로 쓴다
- 칸 값: `제안` → `승인 (창업자, 2026-12-18)` → `구현 중` → `완료 (#91)`. PEP의 Accepted/Final 구분, KEP의 status + Implementation History를 표 한 칸으로 줄인 것.
- '완료' 옆에는 그 조각을 끝낸 PR 번호만 적는다(RFC Tracking Issue와 같은 역할, 링크 하나라 가볍다).
- 맨 위 `승인: [x] 승인`도 `승인: 창업자, 2026-12-09`처럼 사람과 날짜로.
- 그러면 `STATE.md`의 "조각 … 완료" 문장은 표를 가리키는 링크로 바꿀 수 있다(같은 사실은 한 곳에만 — 이 저장소 규칙과 맞음).
- 이유: 파일 하나에서 "무엇을 하기로 했고, 누가 승인했고, 어디까지 됐나"가 한 줄로 보인다. 별도 도구가 없다.

### 추천 2: **승인 칸은 사람만 바꾼다**는 규칙을 문장 하나로 + 가능하면 검사 하나로
- Anthropic 하네스 글이 기능 목록에서 에이전트가 `passes` 칸만 바꾸게 묶은 것과 같은 생각을 반대로 쓴다: 에이전트는 `구현 중`/`완료 (#PR)`만 바꾸고, `승인 (이름, 날짜)`는 사람이 말했을 때만 쓴다. (CLAUDE.md의 `completion_records.py` "사용자가 말했을 때만 표시"와 같은 원칙.)
- ADR(`docs/decisions/`)은 머리줄에 `결정한 사람:` 한 칸만 더한다(MADR `decision-makers`의 최소형). 나머지 MADR 칸(consulted, informed)은 1인 저장소에는 필요 없다.
- 이유: AI가 문서를 많이 쓰는 저장소에서 가장 헷갈리는 것이 "이게 사람이 정한 건가, AI가 추정한 건가"다. 승인자·날짜 한 칸이 그 구분을 남긴다.

**권하지 않는 것**: CHANGELOG.md 새로 만들기(아직 사용자 0명·버전 없음, keepachangelog의 독자는 사용자이고 지금은 커밋·PR이 같은 일을 함), spec-kit 식 `tasks.md`를 조각마다 따로 두기(이 저장소는 계획을 파일로 남기지 않기로 결정 0003에서 정함), KEP 전체 양식(여러 사람·여러 버전용).

## 5. 확인 못 한 것
- spec-kit README 페이지 본문에는 `spec.md`·`tasks.md` 파일 이름이 나오지 않았다(WebFetch 요약 기준). 대신 저장소의 `templates/` 파일을 `gh api`로 직접 열어 확인했다.
- Kiro: 단계 사이 정식 승인 게이트가 어떻게 동작하는지 문서에 자세히 없다("without approval gates"라는 Quick Spec 설명만 있음). 실제 tasks.md 파일 모양은 열어 보지 못했다.
- Google 사내 design doc 양식(상태·승인자 칸이 있는지): 공개 원문이 없어 확인 못 함. 위 글은 전 Google 엔지니어의 공개 글이다.
- Rust RFC README에는 RFC 머리의 `Tracking Issue` 칸 설명이 없다. 칸이 실제로 쓰이는 것은 RFC 3498 파일에서 확인했다.
- GitHub PR 리뷰 승인(Approve)이 승인 기록으로 남는 방식은 이번에 공식 문서를 따로 열지 않았다.
