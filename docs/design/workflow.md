# 작업 방식: 도구 지도와 AI 작업 규칙

조사일 2026-12-02. 시니어 디자이너·기획자가 쓰는 도구를 1인 운영에 맞게 옮겼다. 경로는 `design/` 기준.

## 1. 도구 지도
| 하는 일 | 실무에서 많이 쓰는 도구 | 지금 우리 | 구현 단계 |
|---|---|---|---|
| 기획 문서·결정 기록 | Notion(PRD·결정 기록), Linear 프로젝트 문서 | `spec.md` + `STATE.md` + `docs/` (저장소 md) | 그대로 |
| 할 일·이슈 | Linear, Jira | STATE 숙제 | GitHub Issues 또는 Linear |
| 흐름·스토리보드 | FigJam, Miro | Claude Design 캔버스(시안), `mockups/`에 HTML 시안 | 그대로 |
| 디자인 원본 | Figma 변수·컴포넌트 (설문에서 점유율 약 59%) | `DESIGN.md` | Figma는 선택. 쓰면 Figma MCP + Code Connect로 코드와 연결 |
| 토큰 → 코드 | Tokens Studio(작성·Git 동기화) + Style Dictionary(변환) | DESIGN.md YAML이 원본 | `@google/design.md` CLI로 Tailwind 테마 내보내기 |
| 컴포넌트 작업실·문서 | Storybook(+ MCP 애드온, React 한정 미리보기), zeroheight·Supernova | Claude Design 캔버스 아트보드 | Storybook + `@storybook/addon-mcp` |
| 화면 깨짐 검사 | Chromatic(시각 회귀) | 캔버스 눈 검사 | Playwright 스크린샷 비교, 커지면 Chromatic |
| AI 티·쓰기 편함 검사 | impeccable(규칙 62개 자동 검사 + 비평), Vercel Web Interface Guidelines | impeccable 훅이 UI 파일 수정 때마다 자동 검사(impeccable README). `web-design-guidelines` 스킬로 검토 | 같음 + 폰 390×844 화면을 레퍼런스와 나란히 비교(Brian Lovin) |
| 디자인 원본 검사 | `@google/design.md` lint | `npx @google/design.md lint design/DESIGN.md` | 같음 |

## 2. AI 작업 규칙 (화면·컴포넌트를 만들 때)
1. 읽는 순서: `DESIGN.md` → `guides/anti-slop.md` → `guides/card-copy.md`(카드 문구)
2. 색·크기·간격·시간은 토큰 이름으로만. 새 값이 필요하면 DESIGN.md에 먼저 추가하고 이유를 STATE에 한 줄
3. 화면 문구는 `../anti-patterns.md` 금지어 확인
4. impeccable은 검사(자동 훅, `/impeccable critique`·`audit`)에만 쓰고, 디자인 기준은 `DESIGN.md` 하나로 둔다. 그래서 Claude가 스스로 부르지 않게 해 두었다(`.claude/settings.json`). impeccable init·document는 자기 PRODUCT.md·DESIGN.md를 새로 쓰기 때문이다

## 3. 바꿀 때 순서
토큰 변경 → DESIGN.md → 캔버스 아트보드 갱신 → 화면 → 바뀐 결정이면 `STATE.md`에 한 줄.

## 4. 올리기 전 점검 (캔버스·코드 공통)
코드는 `verify` 스킬(`.claude/skills/verify/`)이 띄운 앱에서 재고 문제 위치를 캡처로 보여 준다. 커밋 직전에 저절로 불린다.
- [ ] anti-slop 표 왼쪽 열과 Don't 목록에 걸리는 것 없음
- [ ] impeccable 훅 지적 0건, `web-design-guidelines` 지적 0건 (일부러 둔 것은 impeccable ignores에 이유와 함께)
- [ ] 토큰 밖 색·글꼴 0개 (캔버스 시안과 나란히 놓고 비교)
- [ ] 누르는 것 44px 이상, 한국어 `lang="ko"`
- [ ] Tab 키만으로 누르는 것 모두에 차례대로 닿고, 포커스 테두리가 보임
- [ ] 폭 320·768·1024·1440px에서 잘림·겹침 없음 (E2E는 390·1440만 보므로 나머지는 브라우저 크기를 바꿔 본다)
- [ ] 데이터가 오는 곳마다 로딩·빈·오류 상태가 있음 (`EmptyState`, 오류 아이콘)
- [ ] 한 화면에 `h1` 하나, 제목 단계(h1→h2→h3)를 건너뛰지 않고, 제목이 아닌 글에 제목 태그를 쓰지 않음
- 근거: Agent Skills `frontend-ui-engineering` Verification·Typography(https://github.com/addyosmani/agent-skills/blob/main/skills/frontend-ui-engineering/SKILL.md)

## 5. 시안에서 공통 컴포넌트까지
근거와 설치 기록: `../../research/design-mockup-to-components/report.md`.

1. **시안**: Claude Design 캔버스(Claude Code에서 `/design <브리프>`, 대화창에서는 Output > Design)에 방향이 다른 완성 시안을 아트보드로 나눠 그린다. 브리프와 아트보드에는 아래 컴포넌트 이름을 그대로 쓰고, 요소에 `data-component="이름"`을 단다. 열 문서: https://code.claude.com/docs/en/artifacts#draft-a-design-canvas · https://support.claude.com/en/articles/14604416-get-started-with-claude-design
2. **고르기**: 창업자가 시안 하나를 통째로 고르고 캔버스 댓글로 고칠 점을 남긴다. 고른 아트보드는 PNG로 `mockups/`에 둔다
3. **토큰**: 고른 시안의 색·글꼴·크기·둥글기를 `DESIGN.md` YAML에 옮기고 `pnpm design:tokens`로 Tailwind v4 테마를 만든다. 열 문서: https://github.com/google-labs-code/design.md · https://tailwindcss.com/docs/theme
4. **코드**(스펙 승인 뒤): Export > Handoff to Claude Code로 넘기고 `/impeccable` comp-led build로 아래 이름의 컴포넌트를 만든다. 상호작용 조각은 Radix Primitives 위에, 스타일은 토큰 클래스만. 열 문서: https://www.radix-ui.com/primitives/docs/overview/introduction
5. **게시**: 컴포넌트가 생기면 `claude update`(2.1.334 이상) 뒤 `/design-sync`로 코드 컴포넌트를 Claude Design에 올린다. 이후 바꿀 때는 코드를 고치고 다시 sync한다. 열 문서: https://code.claude.com/docs/en/artifacts#sync-a-design-system-from-your-repository

### 공통 컴포넌트 이름
DESIGN.md `## Components`와 같은 목록이다. 시안의 `data-component`·DESIGN.md·코드 파일명에 같은 이름을 쓴다. 부모 안의 조각(RegionButton·FeedCardTag·AccountPage)은 부모 항목 안에 적는다.

| 이름 | 하는 일 |
|---|---|
| AppHeader | 로고, 지역 버튼, 고객센터(항상), 저장함, 로그인(로그인 뒤에는 계정 버튼) |
| CategoryFilter | 분야 9개 + 전체 고르기. 피드 위에 떠 있는 유리 막대 안에 3D 아이콘 위 + 이름 아래, 고른 칸으로 둥근 네모 표시가 옮겨 감. 휴대폰은 가로로 넘김 |
| RegionPicker | 한 화면에서 시·도(전국 포함) → 시·군·구 고르기, 구·군 이름 검색 |
| FeedList | FeedCard 목록, 아래로 내리면 더 불러오기 |
| FeedCard | 사진·분야·제목·날짜·장소·신청 조건, 누르면 상세 |
| FeedCardTextCover | 사진 없는 항목의 표지. 분야마다 바탕색과 표지를 채우는 동작 사진 한 벌이 정해져 있고 수집한 제목만 들어간다 |
| SaveHeart | 하트 그림 하나(`off` 빈 선, `on` 채움). 카드·상세·머리줄 저장함이 함께 쓴다 |
| SaveButton | 저장 하트, 로그인 전이면 LoginSheet를 연다 |
| LoginSheet | 카카오·구글 로그인, 저장하려던 항목 미리보기 |
| ConsentSheet | 처음 로그인한 사람의 약관 동의(가입). LoginSheet와 같은 틀 |
| AccountMenu | 이름·이메일, 로그아웃 (휴대폰은 내 계정 화면, PC는 머리줄 메뉴) |
| SearchBar | 단어·문장 검색 칸. 피드 맨 위와 검색 결과 맨 위 |
| SearchConditions | 알아들은 조건 딱지, X로 빼기 |
| SearchSuggestions | 문장으로 더 찾기: 추천 문장 가로 줄 |
| DetailInfo | 상세의 정보 줄(날짜·시간·장소·대상) |
| LibraryList | 책 상세의 소장 도서관: 지역 막대로 거르고 이름·시·군·구를 보인다 |
| SourceLink | '○○에서 보기' 원문 버튼 |
| DetailActionBar | 상세의 '무료·기간 / 저장 / 원문' 줄 |
| FeedLoading | 피드·저장함을 처음 불러오는 동안 보이는 회색 자리 화면 |
| EmptyState | 고른 분야·지역이나 검색에 항목이 없을 때 |
| SectionHeader | 목록 위 제목 줄: 제목 + 개수 + 오른쪽 동작 하나. 저장함 머리, 기간이 끝난 항목 |
| WithdrawPage | 회원 탈퇴: 지워지는 것(저장한 항목 개수, 로그인 연결) + 확인 체크 + 취소·탈퇴하기 |
| LegalPage | 이용약관·개인정보 처리방침 문서, 위 탭으로 오가기, 목차 |
| SiteFooter | 피드 맨 아래 문서 링크와 운영자·문의 |
| ConfirmDialog | 되돌리기 어려운 일 앞의 확인 창: 제목 + (설명) + 취소·확인. 로그아웃, 저장함 모두 지우기 |
| Toast | 화면 아래 잠깐 뜨는 한 줄 알림: 저장, 저장함에서 빼기(되돌리기), 저장 실패 |

### AI 티를 막는 스킬
- `learn-taste`(emilkowalski): 창업자가 시안을 고치면 그 교정을 규칙으로 남긴다. 실행할 때 "규칙은 design 폴더의 DESIGN.md, 금지는 `docs/design/guides/anti-slop.md`에"라고 지정
- `prototype`(emilkowalski): 컴포넌트 하나의 변형을 나란히 바꿔 보며 고를 때
- 공식 `frontend-design` 플러그인(프로젝트 범위로 켬): 화면을 만들 때 AI 기본값 군집을 점검한다. 시안에서 정한 방향이 있으면 그대로 따른다
- impeccable: 2절대로 검사에만
