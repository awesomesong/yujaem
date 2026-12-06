# 작업 방식: 도구 지도와 AI 작업 규칙

조사일 2026-12-02. 시니어 디자이너·기획자가 쓰는 도구를 우리 단계(1인, 스펙 승인 전)에 맞게 옮겼다. 경로는 `design/` 기준.

## 1. 도구 지도
| 하는 일 | 실무에서 많이 쓰는 도구 | 지금 우리 (P0) | 구현 단계 |
|---|---|---|---|
| 기획 문서·결정 기록 | Notion(PRD·결정 기록), Linear 프로젝트 문서 | `04-spec.md` + `STATE.md` + `docs/` (저장소 md) | 그대로 |
| 할 일·이슈 | Linear, Jira | STATE 숙제 | GitHub Issues 또는 Linear |
| 흐름·스토리보드 | FigJam, Miro | `flow.md` + `mockups/wireframes.html`(웹 화면 전체) | 그대로 |
| 디자인 원본 | Figma 변수·컴포넌트 (설문에서 점유율 약 59%) | `DESIGN.md` + `components/sticker-sheet.html` | Figma는 선택. 쓰면 Figma MCP + Code Connect로 코드와 연결 |
| 토큰 → 코드 | Tokens Studio(작성·Git 동기화) + Style Dictionary(변환) | DESIGN.md YAML이 원본 | `@google/design.md` CLI로 Tailwind 테마 내보내기 |
| 컴포넌트 작업실·문서 | Storybook(+ MCP 애드온, React 한정 미리보기), zeroheight·Supernova | `components/*.md` + 견본 | Storybook + `@storybook/addon-mcp` |
| 화면 깨짐 검사 | Chromatic(시각 회귀) | 캔버스 눈 검사 | Playwright 스크린샷 비교, 커지면 Chromatic |
| AI 티·쓰기 편함 검사 | impeccable(규칙 62개 자동 검사 + 비평), Vercel Web Interface Guidelines | impeccable 훅이 UI 파일 수정 때마다 자동 검사(impeccable README). `web-design-guidelines` 스킬로 검토 | 같음 + 폰 390×844 화면을 레퍼런스와 나란히 비교(Brian Lovin) |
| 디자인 원본 검사 | `@google/design.md` lint | `npx @google/design.md lint design/DESIGN.md` | 같음 |
| 대사·분기 작성 | Ink, Yarn Spinner, articy:draft | `acting/script-format.md`(Ink식 태그) | 같은 형식을 JSON으로 |
| 캐릭터 | Character Creator·MetaHuman(3D 사람), Live2D, Rive(Duolingo) | Claude가 SVG 코드로 그린 일러스트 아바타: 나이대·성별 세트마다 프로필 사진 1장 + 표정 이모티콘 8개 [사용자 결정], 기준은 `acting/art-brief.md` | 그대로 |

**정한 것**: `../STATE.md` "지금 유효한 결정"의 디자인 원본 줄.

## 2. AI 작업 규칙 (화면·컴포넌트·대사를 만들 때)
1. 읽는 순서: `DESIGN.md` → `guides/anti-slop.md` → 해당 guide → 쓰는 컴포넌트 문서 → `components/inventory.md`
2. 색·크기·간격·시간은 토큰 이름으로만. 새 값이 필요하면 DESIGN.md에 먼저 추가하고 이유를 STATE에 한 줄
3. 화면에는 inventory에 있는 컴포넌트만. 새 컴포넌트는 ① 문서 ② 견본 ③ inventory 등록 후에 화면에 쓴다
4. 표정 이모티콘은 `acting/vocabulary.md` 이름만, 학습 반응은 `acting/beats.md` 표만
5. 채팅방은 상대 메시지로 시작하고, 먼저 쓰는 대화(판매글·요청사항)는 쓰기 칸에서 시작 [사용자 결정: `../docs/product/experience.md` G5]
6. 화면 문구는 `../docs/anti-patterns.md` 금지어 확인
7. impeccable은 검사(자동 훅, `/impeccable critique`·`audit`)에만 쓰고, 디자인 기준은 `DESIGN.md` 하나로 둔다. 그래서 Claude가 스스로 부르지 않게 해 두었다(`.claude/settings.json`). impeccable init·document는 자기 PRODUCT.md·DESIGN.md를 새로 쓰기 때문이다

## 3. 바꿀 때 순서
토큰 변경 → DESIGN.md → 견본 HTML 갱신 → 화면 → 바뀐 결정이면 `STATE.md`에 한 줄.
컴포넌트 변경 → 컴포넌트 문서 → 견본 → inventory 상태 → 화면.

## 4. 올리기 전 점검 (캔버스·코드 공통)
- [ ] anti-slop 표 왼쪽 열과 Don't 목록에 걸리는 것 없음
- [ ] impeccable 훅 지적 0건, `web-design-guidelines` 지적 0건 (일부러 둔 것은 impeccable ignores에 이유와 함께)
- [ ] 토큰 밖 색·글꼴 0개 (견본과 나란히 놓고 비교)
- [ ] 누르는 것 44px 이상, 한국어 `lang="ko"`
- [ ] 채팅방 위 줄에 상대 프로필 사진·이름, 말투 2칸, "AI" 표시가 있음(layout.md) [사용자 결정]
- [ ] 표정·beat 이름이 어휘 표 안에 있음
