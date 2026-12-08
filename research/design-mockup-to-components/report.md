# 디자인 시안에서 공통 컴포넌트까지: Claude Design·컴포넌트·AI 티 방지 스킬

기준일 2026-12-07. 원자료·인용: [notes/sources.md](notes/sources.md). 앞선 조사: `research/ai-design-tools-and-skills/`, `research/design-without-ai-look/`, `research/design-intent-harness/`. [추론]은 판단, 나머지는 공식 문서·저장소 원문으로 확인.

## 결론
- 원본은 하나만 둔다: 토큰은 `docs/design/DESIGN.md`, 컴포넌트는 저장소 React 코드. Claude Design에서 디자인 시스템을 따로 만들지 않고, 코드가 생긴 뒤 `/design-sync`로 코드를 Claude Design에 게시한다. 공식 문서: sync 뒤 아티팩트 페이지는 읽기 전용이니 코드를 고치고 `/design-sync`를 다시 돌린다. 앞선 조사의 'Claude Design 보류' 이유(동기화 설명 없음)는 해소됐다
- 시안은 Claude Code의 `/design`(또는 Claude 대화의 Output > Design)으로 만들고, 고른 시안은 Export > Handoff to Claude Code나 PNG로 넘겨 impeccable comp-led build로 코드화한다
- 스킬은 impeccable(설치됨, 최신) + emilkowalski의 `learn-taste`·`prototype`을 더하고, 공식 frontend-design 플러그인을 프로젝트 범위로 켠다. taste-skill·ui-ux-pro-max·hallmark는 자기 미감을 가져와 DESIGN.md와 원본이 둘이 되므로 쓰지 않는다
- shadcn/ui는 `init`하지 않는다(자기 테마 변수를 깔아 원본이 둘이 됨). Radix 프리미티브에 DESIGN.md 토큰 클래스만 입힌다. Storybook은 컴포넌트가 15개를 넘거나 `/design-sync`가 요구할 때 넣는다 [추론]

## 지금 저장소 상태
| 항목 | 상태 | 뜻 |
|---|---|---|
| `.claude/settings.json` `"frontend-design": "off"` | 전역 커뮤니티판(`~/.claude/skills/frontend-design`, 282줄)을 끄는 항목 | 그대로 둔다. 공식 문서: "Plugin skills are not affected by `skillOverrides`" |
| 공식 frontend-design 플러그인 v1.1.1 | 캐시에 있으나 `enabledPlugins`에 없어 꺼짐 | 아래 C |
| impeccable | 설치본 4.13.2 = npm 최신(2026-12-04). 훅은 `.claude/settings.local.json`(gitignore)에만 | 이 컴퓨터에서만 훅이 돈다 |
| `docs/design/DESIGN.md` | 없음 | 1단계가 DESIGN.md 작성 |
| Claude Code | 2.1.332 | `/design`(2.1.265+) 가능, `/design-sync` 게시는 2.1.334+ → `claude update` |
| `04-spec.md` | 미승인 | 시안(캔버스)은 지금, 컴포넌트 코드는 승인 뒤 |

## A. Claude Design → 코드 경로
열 문서: https://support.claude.com/en/articles/14604416-get-started-with-claude-design · https://code.claude.com/docs/en/artifacts#draft-a-design-canvas · https://code.claude.com/docs/en/artifacts#sync-a-design-system-from-your-repository
1. 토큰과 컴포넌트 목록을 DESIGN.md에 먼저 쓴다(B-1). 공식 문서: 아티팩트를 만들 때 Claude는 "looks for an existing design system in your project before choosing its own palette", 우선순위는 프롬프트 > 디자인 시스템 > Claude 기본값
2. 시안: 저장소에서 `/design <화면 브리프>`. 브리프에 DESIGN.md 컴포넌트 이름을 그대로 쓰고(예: "피드 화면. FeedCard, CategoryFilter, RegionPicker만 사용"), 방향이 다른 안 3~4개를 아트보드로 나눈다. 대화창에서는 Output > Design
3. 고르기·손보기: 캔버스에서 요소를 골라 직접 수정, 부분 수정은 인라인 댓글. 버전 기록이 없으니 갈래를 바꿀 땐 "현재 프로젝트 저장"을 먼저 요청
4. 넘기기: 고른 아트보드를 PNG로 `docs/design/mockups/`에 둔다(comp-led build의 승인된 시안). Export > Handoff to Claude Code > Send to local coding agent로 작업물을 이어받는다
5. 코드화(스펙 승인 뒤): `/impeccable` comp-led build(설치본 `reference/new-work-comp.md`). 컴포넌트는 B-1 목록 이름·경로로만, 값은 토큰으로만
6. 게시: 컴포넌트가 생기면 `claude update` 후 `/design-sync 유잼`, 생긴 `.design-sync/artifact.json`을 커밋
7. 바꿀 때: 토큰은 DESIGN.md → export → 코드, 컴포넌트는 코드 → `/design-sync`. Claude Design 쪽에서 디자인 시스템을 고치지 않는다

하지 않을 것: Claude 대화에서 파일·스크린샷으로 디자인 시스템 새로 만들기, 조직 기본 디자인 시스템 따로 지정, Claude Design 쪽 수정을 코드에 손으로 옮기기. 조건: Pro 이상·claude.ai 로그인, 로컬 세션(클라우드·remote-control은 `/design-sync` 불가), 동기화 한도 파일 4,080개·256MiB.

## B. 공통 컴포넌트화 최소 구성 (1인)
열 문서: https://github.com/google-labs-code/design.md#components · https://tailwindcss.com/docs/theme · https://www.radix-ui.com/primitives/docs/overview/introduction · https://ui.shadcn.com/docs/theming
1. 컴포넌트 목록을 DESIGN.md 안에 둔다. YAML `components:`에 이름별 토큰 묶음(`backgroundColor`·`textColor`·`typography`·`rounded`·`padding`·`size`·`height`·`width`), 상태는 `feed-card-pressed`처럼 별도 항목. 본문 `## Components`에 이름과 코드 위치(``- **FeedCard** → `@components/feed-card.tsx` ``). 이 이름이 와이어프레임·Claude Design 브리프·코드 파일명에 똑같이 쓰인다. 목록에는 화면 3곳 이상에 같은 뜻으로 나오는 것만(impeccable extract: "Premature abstraction is worse than duplication")
2. 토큰 → Tailwind v4: `npx @google/design.md export --format css-tailwind docs/design/DESIGN.md > app/theme.css`, `globals.css`에서 `@import "tailwindcss"; @import "./theme.css";`. 생성 파일은 손으로 고치지 않고 `package.json`에 `design:tokens`·`design:lint`(`designmd lint docs/design/DESIGN.md`)
3. 컴포넌트 코드: `components/ui/`(공통 조각) + 도메인 조각 폴더. Dialog·Popover·Toast·Tabs만 Radix 위에, 스타일은 토큰 클래스만
4. shadcn/ui: `init`하지 않는다. 필요하면 `npx shadcn@latest add <name>` 코드를 참고만 하고 색·반경·그림자를 토큰으로 바꾼다 [추론]
5. Storybook 대신 개발용 견본 페이지 하나에 모든 컴포넌트·상태를 늘어놓고 휴대폰·PC 크기 스크린샷을 시안과 비교 [추론]. 넣을 땐 `npx storybook@latest init` + `@storybook/addon-mcp` — https://storybook.js.org/docs/get-started/frameworks/nextjs-vite
6. 검사: 편집마다 impeccable 훅, 커밋 전 `design:lint`, 화면은 견본 페이지 스크린샷을 시안 PNG와 나란히

## C. AI 티 방지 스킬
| 스킬 | 판정 | 설치 명령(공식 README) | 크기 | 위치 |
|---|---|---|---|---|
| pbakaus/impeccable (★123k, Apache-2.0) | 유지. 검사·comp-led build·live | 설치됨. 갱신 `npx impeccable update` | 68파일 2.3MB | 저장소 `.claude/skills/`, `user-invocable-only` 유지 |
| emilkowalski `learn-taste` (★63k, MIT) | 추가. 창업자 교정을 규칙으로 | `npx skills@latest add emilkowalski/skills --skill learn-taste --skill prototype -a claude-code --copy` | 9KB | 저장소 `.claude/skills/` |
| emilkowalski `prototype` | 추가. 한 조각의 변형 스위처 | 위 명령에 포함 | 16KB | 저장소 `.claude/skills/` |
| 공식 frontend-design 플러그인 v1.1.1 (Apache-2.0) | 켠다. AI 기본값 군집 점검, "Where the brief pins down a visual direction, follow it exactly" | `claude plugin install frontend-design@claude-plugins-official --scope project` | 9.4KB | 프로젝트 범위 플러그인 |
| Vercel web-design-guidelines | 유지 | — | 12KB | 저장소 |
| taste-skill(★126k), ui-ux-pro-max(★160k), Nutlope/hallmark(★68k) | 쓰지 않음 | — | — | — |

설치 메모
- emilkowalski 플러그인 방식은 스킬 20개가 모두 들어오고 이름이 `/emil:…`가 되므로 `skills` CLI로 2개만 받는다. `--copy`가 없으면 `.agents/skills/`에 두고 링크만 만든다(Node 22.20+). 생기는 `skills-lock.json`도 커밋
- `learn-taste`는 기본으로 저장소 루트 DESIGN.md에 규칙을 쓴다. 실행 때 "`docs/design/DESIGN.md`에 쓰고, 금지 규칙은 `docs/design/guides/anti-slop.md`에"라고 지정한다
- impeccable 훅을 클라우드 세션에서도 돌리려면 같은 훅 블록을 `.claude/settings.json`으로 옮긴다 — https://impeccable.style/docs/hooks
- impeccable 텔레메트리 끄기: `npx impeccable telemetry off`(방향 카탈로그도 꺼짐)
- 설치·업데이트 후 새 세션에서 `/skills`로 확인

## 확인 못 한 것
- `/design-sync`의 저장소 조건(dist/ 또는 Storybook 필요 여부는 2차 출처만)
- Claude 대화에서 만드는 디자인이 저장소 DESIGN.md를 읽는지(Claude Code `/design`으로 시작하면 읽음)
- Handoff 묶음 형식, Claude Design 자체의 AI 티 방지 장치, 플랜별 `/design` 한도
