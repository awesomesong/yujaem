# 원자료: 확인한 공식 문서·저장소 (2026-12-07 열람)

## Claude Design (Anthropic 공식)
| 출처 | 확인한 내용 |
|---|---|
| https://claude.com/changelog/claude-design-has-moved-into-claude (2026-12-01) | "Claude Design now lives inside Claude as an artifact type on every plan." claude.ai/design는 2026-12-14 종료. Move to Claude는 되돌릴 수 없고 원본은 읽기 전용. 채팅·댓글은 옮겨지지 않음 |
| https://support.claude.com/en/articles/17440474-move-from-standalone-claude-design-to-claude | 옮긴 디자인 시스템은 파일 유지, 페이지에서 직접 편집은 아직 안 되고 Claude에게 요청해 바꿈. "Set as default"로 조직 기본값. Free~Enterprise 전 플랜 |
| https://support.claude.com/en/articles/14604416-get-started-with-claude-design | 만드는 곳: 대화에서 요청 또는 메시지 창 Output > Design, Artifacts 탭 Design 템플릿, Claude Code `/design`. 다듬기: 채팅·인라인 댓글·캔버스 직접 편집. Export 버튼: zip, PDF, PPTX, Google Slides, standalone HTML, 외부 도구, **Handoff to Claude Code → Send to local coding agent / Send to Claude Code Web**. 버전 기록 없음("save the current project"로 갈래 보관). "a messy codebase or incomplete file shows up in the output" |
| https://support.claude.com/en/articles/14604397-set-up-your-design-system-in-claude-design | 만드는 법 둘: 채팅에서 파일·Figma·로고로(브랜드용), Claude Code `/design-sync`(코드 속 제품 디자인 시스템용, "reads your tokens and components directly"). 구성: 색·타이포·컴포넌트·레이아웃. 파일 형식은 설명 없음 |
| https://code.claude.com/docs/en/commands (`/design`, `/design-sync`, `/design-login`) | `/design [brief]`: 캔버스에 아트보드로 그려 Claude Design 아티팩트로 게시, 아트보드별 PNG·PDF 내보내기, v2.1.265+. `/design-sync [hint]`: "Publish your repo's React design system to claude.ai as a Design System artifact", 아티팩트로 게시는 v2.1.329+. `/design-login`은 standalone용 |
| https://code.claude.com/docs/en/artifacts (Sync a design system / Improve the visual design / Draft a design canvas) | "the artifact's page is read-only after a sync, so edit the code and run `/design-sync` again". 링크는 `.design-sync/artifact.json`에 기록 → 커밋. 첫 동기화는 큰 저장소에서 몇 시간. 요구: v2.1.334+(또는 v2.1.329+와 feature flag), 로컬 세션(클라우드·remote-control 불가), 파일 4,080개·256MiB 이하, 컴포넌트당 파일 최대 2개, 제외는 `.design-sync/config.json`. 아티팩트를 만들 때 Claude는 "looks for an existing design system in your project before choosing its own palette" — CLAUDE.md나 테마 파일에 토큰을 적어 두라고 함. 우선순위: 프롬프트 > 디자인 시스템 > Claude 기본값 |

이 컴퓨터의 Claude Code: 2.1.332 (`claude --version`). `/design`은 되고 `/design-sync` 아티팩트 게시는 2.1.334 미만이라 업데이트 필요.

2차 출처(공식 확인 못 함): wmedia.es(2026-08-25) "React package with a published dist/, or a Storybook"이 `/design-sync` 조건이고 Vue·Svelte 미지원. https://wmedia.es/en/tips/claude-code-design-sync-your-components

## 토큰·컴포넌트
- google-labs-code/design.md README (★29.6k, Apache-2.0, npm 0.4.0): `export --format css-tailwind` = Tailwind v4 `@theme` 블록(`--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--spacing-*` 등). `components:` 섹션에 `backgroundColor`·`textColor`·`typography`·`rounded`·`padding`·`size`·`height`·`width`만 유효, 상태는 별도 항목(`button-primary-hover`). `## Components` 본문에서 `` `@components/button.html` `` 같은 외부 참조로 코드 위치를 가리킬 수 있음. https://github.com/google-labs-code/design.md
- shadcn/ui (★130k, MIT): `npx shadcn@latest init -t next`, `--preset`, `--base` 옵션. 테마·Skills·MCP 문서 있음. https://ui.shadcn.com/docs/installation/next , https://ui.shadcn.com/docs/theming
- Storybook 11.0.2, `@storybook/addon-mcp` 11.0.2 "Help agents automatically write and test stories for your UI components" (npm)
- impeccable `reference/extract.md`(설치본): 디자인 시스템이 없으면 만들지 말고 위치를 먼저 묻는다, 3번 이상 같은 의도로 쓰인 것만 추출("Premature abstraction is worse than duplication")

## 스킬 (gh api, 2026-12-07)
| 저장소 | ★ / 최근 push / 라이선스 | 설치(README 원문) | 크기 |
|---|---|---|---|
| pbakaus/impeccable | 123.0k / 12-06 / Apache-2.0 | `npx impeccable install` (도구 감지, 프로젝트·전역 선택, 훅 제안). 갱신 `npx impeccable update`. 플러그인 `/plugin marketplace add pbakaus/impeccable`. npm 최신 4.13.2(12-04) | 우리 설치본 4.13.2, 68개 파일 2.3MB(실행기 1.7MB) |
| emilkowalski/skills | 63.3k / 12-02 / MIT | `npx skills@latest add emilkowalski/skills` 또는 `/plugin marketplace add emilkowalski/skills` + `/plugin install emil@emilkowalski`(이름 `/emil:…`) | learn-taste 9KB, prototype 16KB(2파일), mobile-native 17KB. 저장소 전체 ~1MB(아이콘 650KB) |
| anthropics/claude-plugins-official `plugins/frontend-design` | 49.3k / 12-06 / Apache-2.0 | `/plugin install frontend-design@claude-plugins-official` 또는 `claude plugin install frontend-design@claude-plugins-official --scope project` | v1.1.1(2026-10-26), SKILL.md 9.4KB. anthropics/skills판과 크기 같음(마지막 수정 2026-09-03 #1713) |
| Leonxlnx/taste-skill | 126.4k / 12-04 / MIT | — | 앞선 조사: 웹사이트용, 판정 비추천 |
| nextlevelbuilder/ui-ux-pro-max-skill | 159.9k / 12-06 / MIT | — | 앞선 조사: 키워드 팔레트, 비추천 |
| Nutlope/hallmark | 67.8k / 11-11 / MIT | — | 테마 50개 중 3개를 골라 페이지를 그 재료로 만듦(README). 자체 미감을 가져옴 |
| vercel-labs/skills (설치 CLI `skills` 1.10.1) | MIT | `-s/--skill`, `-a claude-code`, `-g`, `--copy`, `-y`. 프로젝트 설치는 `.agents/skills/`에 두고 `.claude/skills/`에 링크, `--copy`면 복사 | Node 22.20+ 필요(이 컴퓨터 22.23.2) |

## Claude Code 설정 문서
- https://code.claude.com/docs/en/skills#override-skill-visibility-from-settings : "Plugin skills are not affected by `skillOverrides`. Manage those through `/plugin` instead."
- https://code.claude.com/docs/en/plugins/install : 프로젝트 범위는 `.claude/settings.json`에 기록, 각자 `claude plugin install <name>@<marketplace> --scope project` 한 번
