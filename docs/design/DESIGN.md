---
version: alpha
name: 유잼
description: 오늘 무료로 할 수 있는 것을 2:3 포스터 피드로 보여 주는 웹앱. 애플·토스·올리브영·지그재그·무신사 공통점을 적용한 시안에서 옮긴 토큰.
colors:
  surface: "#FFFFFF"
  surface-section: "#F5F6F8"
  surface-note: "#FFF6D6"
  on-surface-note: "#5C4B0E"
  on-surface: "#191F28"
  on-surface-secondary: "#4E5968"
  on-surface-muted: "#66717E"
  divider: "#E5E8EB"
  accent: "#D6337A"
  on-accent: "#FFFFFF"
  selected: "#191F28"
  on-selected: "#FFFFFF"
  scrim: "#00000073"
  glass: "#FFFFFFB8"
  glass-edge: "#FFFFFFCC"
  glass-pill: "#191F280F"
  cat-study: "#DCE9F6"
  cat-study-ink: "#16304D"
  cat-book: "#F7D9D4"
  cat-book-ink: "#3A1F1B"
  cat-movie: "#E7DEF4"
  cat-movie-ink: "#2B1D45"
  cat-exhibition: "#FFD6E7"
  cat-exhibition-ink: "#4A1430"
  cat-education: "#DDF0DA"
  cat-education-ink: "#1D3A1A"
  cat-job: "#DADFF8"
  cat-job-ink: "#1F2350"
  cat-cooking: "#FBE6C6"
  cat-cooking-ink: "#4A2C0E"
  cat-sports: "#D3EEE8"
  cat-sports-ink: "#0F3B34"
  cat-travel: "#FFF0B5"
  cat-travel-ink: "#43380A"
typography:
  headline-display: { fontFamily: Pretendard, fontSize: 24px, fontWeight: 700, lineHeight: 1.25, letterSpacing: -0.8px }
  headline-md: { fontFamily: Pretendard, fontSize: 18px, fontWeight: 700, lineHeight: 1.3, letterSpacing: -0.5px }
  title-lg: { fontFamily: Pretendard, fontSize: 16px, fontWeight: 700, lineHeight: 1.3 }
  title-md: { fontFamily: Pretendard, fontSize: 15px, fontWeight: 600, lineHeight: 1.38 }
  title-sm: { fontFamily: Pretendard, fontSize: 14px, fontWeight: 600, lineHeight: 1.38 }
  body-md: { fontFamily: Pretendard, fontSize: 15px, fontWeight: 500, lineHeight: 1.5 }
  body-sm: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 400, lineHeight: 1.45 }
  body-lg: { fontFamily: Pretendard, fontSize: 17px, fontWeight: 500, lineHeight: 1.4 }
  body-lg-strong: { fontFamily: Pretendard, fontSize: 17px, fontWeight: 700, lineHeight: 1.4 }
  text-cover-title: { fontFamily: Pretendard, fontSize: 26px, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.8px }
  label-md: { fontFamily: Pretendard, fontSize: 12px, fontWeight: 600, lineHeight: 1.3 }
  label-sm: { fontFamily: Pretendard, fontSize: 12px, fontWeight: 400, lineHeight: 1.3 }
  label-lg: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 600, lineHeight: 1.3 }
  label-xl: { fontFamily: Pretendard, fontSize: 14px, fontWeight: 600, lineHeight: 1.3 }
  tab: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 500, lineHeight: 1.3 }
  tab-selected: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 700, lineHeight: 1.3 }
  body-strong: { fontFamily: Pretendard, fontSize: 16px, fontWeight: 700, lineHeight: 1.4 }
  rank: { fontFamily: Pretendard, fontSize: 76px, fontWeight: 700, lineHeight: 1, letterSpacing: -3px }
rounded:
  none: 0px
  md: 8px
  lg: 20px
  social: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  gutter: 16px
  gutter-phone: 10px
  margin: 32px
  margin-phone: 16px
  container: 1320px
  touch: 44px
components:
  app-header: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", height: 68px, padding: 32px }
  app-header-phone: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", height: 56px, padding: 16px }
  region-button: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", typography: "{typography.title-md}", rounded: "{rounded.full}", height: 40px, padding: 14px }
  region-button-phone: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", typography: "{typography.label-xl}", rounded: "{rounded.full}", height: 34px, padding: 12px }
  category-bar: { backgroundColor: "{colors.glass}", rounded: "{rounded.lg}", padding: 4px }
  category-tab: { textColor: "{colors.on-surface}", typography: "{typography.tab}", width: 56px, padding: 10px, size: 32px }
  category-tab-selected: { backgroundColor: "{colors.glass-pill}", textColor: "{colors.on-surface}", typography: "{typography.tab-selected}", rounded: "{rounded.lg}" }
  category-tab-phone: { size: 28px }
  feed-card-poster: { rounded: "{rounded.md}" }
  feed-card-text-cover: { backgroundColor: "{colors.cat-book}", textColor: "{colors.cat-book-ink}", typography: "{typography.text-cover-title}", rounded: "{rounded.md}", padding: 16px }
  feed-card-text-cover-movie: { backgroundColor: "{colors.cat-movie}", textColor: "{colors.cat-movie-ink}" }
  feed-card-text-cover-study: { backgroundColor: "{colors.cat-study}", textColor: "{colors.cat-study-ink}" }
  feed-card-text-cover-exhibition: { backgroundColor: "{colors.cat-exhibition}", textColor: "{colors.cat-exhibition-ink}" }
  feed-card-text-cover-education: { backgroundColor: "{colors.cat-education}", textColor: "{colors.cat-education-ink}" }
  feed-card-text-cover-job: { backgroundColor: "{colors.cat-job}", textColor: "{colors.cat-job-ink}" }
  feed-card-text-cover-cooking: { backgroundColor: "{colors.cat-cooking}", textColor: "{colors.cat-cooking-ink}" }
  feed-card-text-cover-sports: { backgroundColor: "{colors.cat-sports}", textColor: "{colors.cat-sports-ink}" }
  feed-card-text-cover-travel: { backgroundColor: "{colors.cat-travel}", textColor: "{colors.cat-travel-ink}" }
  feed-card-title: { textColor: "{colors.on-surface}", typography: "{typography.title-sm}" }
  feed-card-meta: { textColor: "{colors.on-surface-muted}", typography: "{typography.label-sm}" }
  feed-card-tag: { backgroundColor: "{colors.cat-book}", textColor: "{colors.cat-book-ink}", typography: "{typography.label-md}", rounded: "{rounded.full}", padding: 8px }
  feed-card-dday: { backgroundColor: "{colors.selected}", textColor: "{colors.on-selected}", typography: "{typography.label-md}", rounded: "{rounded.full}", padding: 8px }
  feed-card-ended-tag: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface-secondary}", typography: "{typography.label-md}", rounded: "{rounded.full}", padding: 8px }
  save-button: { textColor: "{colors.accent}", size: 44px }
  region-search-field: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.body-lg}", rounded: "{rounded.full}", height: 48px, padding: 16px }
  region-sido-chip: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", typography: "{typography.body-md}", rounded: "{rounded.full}", height: 40px, padding: 16px }
  region-sido-chip-selected: { backgroundColor: "{colors.selected}", textColor: "{colors.on-selected}", typography: "{typography.title-md}" }
  region-sigungu-row: { textColor: "{colors.on-surface-secondary}", typography: "{typography.body-lg}", height: 52px, padding: 16px }
  region-sigungu-row-selected: { textColor: "{colors.on-surface}", typography: "{typography.body-lg-strong}" }
  region-sigungu-cell: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.body-md}", rounded: "{rounded.md}", height: 42px }
  region-sigungu-cell-selected: { backgroundColor: "{colors.selected}", textColor: "{colors.on-selected}" }
  region-panel: { backgroundColor: "{colors.surface}", rounded: "{rounded.lg}", padding: 20px, width: 760px }
  login-sheet: { backgroundColor: "{colors.surface}", rounded: "{rounded.lg}", padding: 20px, width: 420px }
  login-social-button: { typography: "{typography.title-md}", rounded: "{rounded.social}", height: 52px }
  account-menu: { backgroundColor: "{colors.surface}", rounded: "{rounded.lg}", padding: 8px, width: 260px }
  confirm-dialog: { backgroundColor: "{colors.surface}", rounded: "{rounded.lg}", padding: 20px }
  dialog-scrim: { backgroundColor: "{colors.scrim}" }
  section-divider: { backgroundColor: "{colors.divider}", height: 1px }
  search-field: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.body-lg}", rounded: "{rounded.full}", height: 56px, padding: 16px }
  search-condition-chip: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.label-lg}", rounded: "{rounded.full}", height: 34px, padding: 12px }
  search-suggestion: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", typography: "{typography.label-lg}", rounded: "{rounded.full}", height: 36px, padding: 12px }
  detail-poster-panel: { backgroundColor: "{colors.surface-section}", rounded: "{rounded.lg}", padding: 20px, width: 196px }
  detail-action-bar: { backgroundColor: "{colors.surface}", height: 84px, padding: 16px }
  button-primary: { backgroundColor: "{colors.accent}", textColor: "{colors.on-accent}", typography: "{typography.title-md}", rounded: "{rounded.full}", height: 52px }
  button-primary-sm: { backgroundColor: "{colors.accent}", textColor: "{colors.on-accent}", typography: "{typography.title-md}", rounded: "{rounded.full}", height: 40px }
  button-secondary: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.title-md}", rounded: "{rounded.full}", height: 52px }
  toast: { backgroundColor: "{colors.selected}", textColor: "{colors.on-selected}", typography: "{typography.title-md}", rounded: "{rounded.full}", height: 52px }
  support-note: { backgroundColor: "{colors.surface-note}", textColor: "{colors.on-surface-note}", typography: "{typography.label-md}", rounded: "{rounded.lg}", padding: 16px }
---

# 유잼 디자인

## Overview
애플·토스·올리브영·지그재그·무신사의 공통점(`../../research/shared-design-traits-top-apps/report.md`)을 적용한 시안. 시안 캔버스: https://claude.ai/artifact/P5C4Q3fbYG6tFMBnGzgFzM 의 'CommonPC'·'CommonPhone' 아트보드. 포스터 격자는 Fever 웹·서울문화포털·구석구석(`../../research/feed-screen-references/report.md`). 틀은 흰색과 연회색, 글자는 거의 검정과 회색 두 단계. 색은 내용이 낸다: 사진, 사진 없는 항목의 분야 파스텔 표지, 조건 딱지. 행동 색은 진분홍 하나.

## Colors
바탕은 흰색(`surface`), 상세 포스터 판은 연회색(`surface-section`). 분야 막대만 흰 반투명 유리(`glass` 72%, 테두리 `glass-edge`, 고른 분야 표시 `glass-pill`). 글자는 `on-surface`, 상세의 책 저자·출판사는 `on-surface-secondary`, 날짜·장소는 `on-surface-muted`. 강조색 `accent`(진분홍, 흰 글자와 4.5:1)는 로그인·확인 같은 주 버튼과 저장된 하트에만 쓴다. 분야마다 파스텔 바탕(`cat-*`)과 진한 글자(`cat-*-ink`) 한 쌍을 갖고, 글자 표지 바탕·조건 딱지·분야 이름에 쓴다(공부 study, 책 book, 영화 movie, 전시·공연 show, 교육 class, 취업 job, 요리 cook, 운동·야외 outdoor, 여행·나들이 trip). 컴포넌트 표의 `cat-book`은 자리 표시이고 항목의 분야 색으로 바뀐다. 로고의 분홍 공(#F2559B)은 로고 안에서만 쓴다. 옅은 노랑 `surface-note`(글자 `on-surface-note`)는 운영자 화면의 한 줄 메모 판에만 쓴다(내부 메모를 노란 면으로 두는 관습: Intercom·Zendesk·Help Scout·Gorgias). 누르는 것에는 쓰지 않는다.

## Typography
서비스 화면 글꼴은 Pretendard 하나(OFL, https://github.com/orioncactus/pretendard). npm `pretendard` 패키지의 가변 woff2를 `next/font/local`로 불러온다(https://nextjs.org/docs/app/api-reference/components/font). 굵기는 700(화면 제목·목록 제목·글자 표지), 600(카드 제목·고른 분야·딱지), 400~500(본문·메타). 메타 글 12px, 본문 13~15px, 휴대폰 지역 버튼·정렬·항목 수 같은 작은 조작 글은 14px(`label-xl`). 로고 시안 페이지 `mockups/logo.html`의 부제·설명은 로고 락업의 일부로 Wanted Sans를 쓴다.

## Layout
- PC: 가운데 최대 1320px, 좌우 32px. 포스터 격자는 `repeat(auto-fill, minmax(220px, 1fr))`, 가로 간격 16px·세로 32px라 폭에 따라 4~5열
- 태블릿: 같은 격자가 3열 안팎으로 줄어든다
- 휴대폰: 좌우 16px, 2열(가로 `gutter-phone` 10px·세로 24px), 분야 막대 안은 가로로 넘김(`category-tab-phone`: 아이콘 28px). 머리줄 `app-header-phone` 56px: 왼쪽 16px, 오른쪽 8px, 사이 4px. 320px에서도 로고·지역·고객센터·하트·로그인이 한 줄에 들어가도록 아이콘 버튼은 40px로 그리고 누르는 영역은 `hit-area`로 44px
- 분야 막대: 모서리 20px 유리 막대(`category-bar`, 안쪽 4px) 안에 아이콘 32px, 아래 이름(`tab`, `on-surface`). 탭 폭은 이름 길이에 좌우 10px을 더한 만큼(최소 56px)이라 짧은 이름끼리는 촘촘하고 긴 이름도 고른 표시 안에 들어간다. 막대 높이는 휴대폰 약 66px·PC 약 70px로, iOS 26 떠 있는 탭 막대(높이 62pt, 아이콘 칸 28pt, 이름 10pt: https://github.com/ryanashcraft/fabbar `Constants.swift`)에 맞췄다. 한글 이름은 13px 아래로 줄이지 않는다. 고른 분야는 아이콘과 이름을 함께 감싸는 모서리 20px 둥근 네모(`category-tab-selected`)이고 이름이 굵다. 폭이 달라도 모서리가 같아 어느 분야든 같은 모양으로 보인다. 이름을 회색이 아닌 `on-surface`로 두는 것은 막대 아래로 검은 그림이 지나가도 대비 8.3:1(고른 표시 위 7.5:1)을 지키기 위해서다(회색 `on-surface-muted`는 2.5:1로 떨어진다). 피드를 내리면 막대가 화면 위 8px에 붙어 떠 있고, 카드가 그 뒤로 흐리게 비쳐 지나간다
- 화면 제목은 앞 구절 진하게 + 뒤 구절 회색("오늘 마포구에서 무료로. 돈 안 드는 것만")
- PC는 화면 제목 아래, 격자 바로 위에 고른 분야 이름(`title-lg`) + 항목 수('397건', `label-xl`, `on-surface-muted`). 휴대폰은 화면 제목 아래 바로 격자
- 누르는 것은 44px 이상
- 상세(시안 캔버스 '상세 가'): 휴대폰은 위 `detail-poster-panel`(연회색. 사진은 판 가로를 꽉 채우고 높이는 사진 비율대로, 화면 높이 70%를 넘으면 그 높이에 맞춰 줄이고 남는 양옆은 연회색. 글자 표지는 폭 196px 가운데) → 분야 → 제목(`headline-md`) → 책만 저자·출판사(`body-md`, `on-surface-secondary`) → `feed-card-tag` → `divider` 선 → DetailInfo → 출처 한 줄(`label-sm`), 아래 DetailActionBar 고정. 머리줄은 뒤로 + 로고 + 저장함. PC는 '뒤로' 링크(꺾쇠 + '뒤로', 어디서 왔든 같은 글) 아래 두 칸(5:6, 간격 56px): 왼쪽 `detail-poster-panel`(사진은 휴대폰과 같이 판 가로를 채움, 글자 표지는 안쪽 40px에 최대 380px), 오른쪽 최대 560px에 분야·제목(`headline-display`)·책만 저자·출판사(`body-lg`)·딱지·DetailInfo·'무료 + 저장 + SourceLink' 줄·출처. 사진 포스터를 누르면(`aria-label="사진 크게 보기"`, `@components/poster-viewer.tsx`) 뒤 화면을 `dialog-scrim`(검정 45%)으로 덮고 가운데에 사진을 원래 크기로 띄운다(화면보다 크면 좌우 16px·위아래 56px를 남기고 맞춰 줄임, 둥글기 `md`). 사진 오른쪽 위 바깥에 흰 닫기 X(44px). 바깥 어두운 곳을 누르거나 닫기·Esc로 닫힌다
- 검색: 피드 첫 화면은 제목('오늘 마포구에서 / 무료로 뭐 할까요?', `headline-md`) 아래 `search-field`, 그 아래 분야 줄. 결과 화면은 맨 위 `search-field`(검색어와 지우기 X), 그 아래 조건 딱지 줄(넘치면 줄바꿈), '문장으로 더 찾기' 가로 줄(휴대폰은 오른쪽 끝이 잘려 넘길 수 있음을 보임), '무료 항목 N개', 포스터 격자
- 저장함(시안 캔버스 '저장함 나', 근거 `../../research/save-button-references/report.md`): AppHeader 아래 제목 '저장함'(휴대폰 `headline-md`, PC `headline-display`) + 개수('8개', `title-md`, `on-surface-muted`), 같은 줄 오른쪽에 정렬 '종료 임박순'(이름은 `../../research/sort-labels/report.md`). 정렬 버튼을 누르면 버튼 아래 오른쪽에 맞춘 메뉴(`account-menu`와 같은 흰 판, 줄 44px)가 열리고 '종료 임박순'(기본)·'최근 저장순' 두 줄이 있다. 고른 줄은 굵게 + 체크 20px, 버튼 꺾쇠는 위로(`aria-expanded="true"`). 어느 정렬이든 끝난 항목은 맨 아래 구역(시안 캔버스 Saved-Sort-Phone·Saved-Sort-PC). 그 아래 FeedList와 같은 격자에 진행 중 항목을 끝나는 날 가까운 순으로(끝나는 날이 없는 '상시'는 맨 뒤). 7일 안에 끝나는 카드는 딱지 줄 맨 앞에 `feed-card-dday` 'D-숫자'(오늘 끝나면 'D-day'). 격자 아래 `divider` 선 + '기간이 끝난 항목'(휴대폰 17px 700, PC `title-lg`) + 개수 + 오른쪽 '모두 지우기' 글 버튼(44px), 그 아래 끝난 카드: 포스터 흑백, 분야·제목 `on-surface-muted`, 딱지 자리에 `feed-card-ended-tag` '기간 종료' 하나. 저장 0개면 EmptyState. 저장 흐름(캔버스 '저장 1·2·3'): 하트를 누르면 바로 `on`이 되고 Toast '저장했어요 · 저장함 보기'. 로그인 전이면 LoginSheet(저장 항목 미리보기 포함)를 열고 로그인이 끝나면 그 항목이 저장된다. 저장함에서 하트를 다시 누르면 카드는 제자리에 `off`로 남고 Toast '저장함에서 뺐어요 · 되돌리기', 저장함을 다시 열면 빠져 있다

## Elevation & Depth
깊이는 연회색 판과 겹침으로 나타낸다. 겹침은 여섯이다. 분야 막대는 흐림(`backdrop-filter: blur(22px) saturate(1.8)`) + `glass` 바탕 + `glass-edge` 1px 테두리 + 아래 그림자(0 10px 30px, `on-surface` 12%)로 내용 위에 떠 있고, 위쪽 안에 흰 1px 빛을 둔다. 유리는 이 막대에만 쓴다(애플 Materials: 유리는 탭 막대 같은 조작 층에만 아껴서, https://developer.apple.com/design/human-interface-guidelines/materials). `scrim`을 까는 것: 로그인 창(휴대폰은 아래에서 올라오는 판, PC는 가운데 창), 로그아웃 확인 창(가운데). `divider` 1px 테두리만 두고 scrim 없이 버튼 아래로 펼치는 것: PC 지역 판(`region-panel`), PC 계정 메뉴(`account-menu`). 화면 아래에 잠깐 뜨는 Toast는 scrim 없이 내용 위에 겹친다.

## Shapes
세 단계: 사진·글자 표지·PC 시·군·구 칸 8px, 연회색 판·아래 판 위쪽·PC 지역 판·로그인 창·계정 메뉴·확인 창·분야 막대·고른 분야 표시 20px, 지역 버튼·시·도 알약·지역 검색 칸·주 버튼·조건 딱지·Toast는 알약. 소셜 로그인 버튼만 카카오 가이드대로 `social` 12px.

## Icons
3D 그림은 유잼 전용 클레이 한 세트다. 새 그림은 아래 공통 문장 앞에 소재만 바꿔 만든다: `A cute 3D clay-style icon illustration of <소재>, soft pastel colors with one deep pink accent, soft matte material, chunky rounded shapes, simple readable silhouette at small sizes, gentle studio lighting from the top-left, soft contact shadow, 3/4 front view, a single object, centered with generous padding, isolated on a transparent background, no text, no letters, no logos, no faces, part of one consistent icon set.`
- 분야 줄 10개(`assets/categories/`): 전체 카드 인덱스 상자, 공부 메모장+연필, 책 펼친 책, 영화 클래퍼보드, 전시·공연 팔레트, 교육 펼친 노트북(빈 화면), 취업 면접 정장(분홍 재킷 + 진분홍 넥타이, `job.webp`), 요리 달걀 프라이팬, 운동·야외 운동화, 여행·나들이 텐트
- 글자 표지의 그림은 클레이가 아니라 분야 동작 사진(FeedCardTextCover)
- 빈 상태·오류 5개: EmptyState. 원본 `mockups/error-icons/`
- 그 밖의 아이콘(하트, 화살표)은 선 굵기 2px 한 세트

## Components
이름은 시안의 `data-component`, 아래 코드 경로와 같다. 하는 일은 `workflow.md` 5절 표, 금지 규칙은 `guides/anti-slop.md`.
- **AppHeader** → `@components/app-header.tsx`: 로고(`mockups/logo.html`이 그리는 YUJAEM SVG, 글자 #111, 높이 PC 30px·휴대폰 18px), RegionButton(`region-button`, 휴대폰 `region-button-phone`. 글은 휴대폰 시·군·구 '마포구', PC 시·도 + 시·군·구 '서울 마포구', 누르면 RegionPicker), 오른쪽에 고객센터 → 저장함 → 로그인(로그인 뒤 계정 버튼) 순서. 고객센터는 로그인 전·후 항상 보이고 고객센터 화면을 연다: 휴대폰은 말풍선 아이콘 버튼(`aria-label="고객센터"`), PC는 아이콘 20px + 글자 '고객센터' 버튼(40px, `title-md`, 테두리·진분홍 없음). 저장함 링크(SaveHeart `on`, `aria-label="저장함"`, 로그인 전이면 저장함 대신 LoginSheet를 열고 로그인 뒤 저장함으로). 로그인 전에는 로그인 버튼: PC는 `button-primary-sm`, 휴대폰은 지역 버튼과 같은 높이 34px 진분홍 알약('로그인', `label-xl`). 휴대폰 아이콘 버튼(고객센터·저장함·내 계정)은 40px로 그리고 누르는 영역은 44px. 로그인 뒤에는 계정 버튼: 휴대폰은 저장함 오른쪽 사람 아이콘 버튼(`aria-label="내 계정"`)이 AccountPage로, PC는 로그인 자리의 테두리 알약 40px(사람 24px + 꺾쇠)이 AccountMenu를 연다. PC 계정 버튼과 지역 버튼은 판이 열린 동안 테두리를 `on-surface` 1px로 바꾸고 꺾쇠를 위로 돌린다(`aria-expanded="true"`)
- **CategoryFilter** → `@components/category-filter.tsx`: `category-bar` 안에 `category-tab` 10칸(전체 + 분야 9개), 고른 칸 뒤에 둥근 네모 표시 하나. 막대는 `position: sticky; top: 8px`로 피드 위에 붙는다(조상에 overflow·opacity·filter를 두지 않는다: https://developer.mozilla.org/en-US/docs/Web/CSS/position, https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter). 다른 분야를 누르면 고른 표시가 스프링(강성 420, 감쇠 26)으로 미끄러져 가고, 빠를 때 가로로 최대 1.3배 늘어났다가 도착하면 제 모양으로 돌아온다. 휴대폰은 고른 칸이 막대 가운데로 넘어간다. 동작 줄이기(`prefers-reduced-motion: reduce`)에서는 고른 표시가 바로 옮겨 간다(https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion). 근거: `../../research/glass-tab-bar/report.md`. 시안: `mockups/glass-tabs/index.html` B
- **RegionPicker** → `@components/region-picker.tsx`: 한 화면에서 두 단계를 고른다(알바몬 지역 고르기, `../../research/region-picker-references/report.md`). 휴대폰은 화면을 덮는 판: 머리줄 '지역 고르기'(`title-lg`) + 닫기 X, `region-search-field`(왼쪽 돋보기, 구·군 이름으로 찾기), 시·도 17개(전국 포함. 광주·전남은 2026-07-01 합쳐진 '전남광주' 하나) `region-sido-chip` 가로 줄(옆으로 넘김, 아래 `divider`), 고른 시·도의 `region-sigungu-row` 목록(일반구가 있는 시는 '수원시'처럼 시 한 줄, 세종은 시·도 전체만)('서울 전체'처럼 시·도 전체 줄이 먼저, 고른 줄은 `region-sigungu-row-selected` + 오른쪽 체크 20px), 맨 아래 고정 `button-primary` '확인'. PC는 지역 버튼 바로 아래 `region-panel`: 위 `region-search-field`, 아래 왼쪽 시·도 세로 열(폭 132px, 고른 것은 `selected` 바탕 8px) + `divider` 세로선 + 오른쪽 `region-sigungu-cell` 4열, 아래 오른쪽 닫기(테두리 알약)·확인. 시안: 캔버스 Region-B-OneList · Region-PC-Dropdown
- **FeedList** → `@components/feed-list.tsx`: 포스터 격자 + 더 불러오기
- **FeedCard** → `@components/feed-card.tsx`: `feed-card-poster`(2:3, 사진이 없으면 `feed-card-text-cover`) 위에 SaveButton, 아래에 분야(분야 진한 색)·`feed-card-title`(휴대폰·PC·저장함 모두 2줄까지, 넘치면 '…')·날짜·장소·딱지 줄(FeedCardTag `feed-card-tag`: 신청 필요·선착순 30명 등, 여러 개면 줄바꿈). 줄마다 쓰는 법은 `guides/card-copy.md`. 카드 전체가 상세로 가는 링크. 상태: 사진(자르지 않고 `surface-section` 위에 사진 전체를 줄여 넣음, 상세 포스터·LoginSheet 미리보기도 같게) / 글자 표지, SaveButton `off` / `on`, 7일 안에 끝나면 딱지 줄 맨 앞 `feed-card-dday`, 끝난 항목은 포스터 흑백 + 분야·제목 `on-surface-muted` + 딱지 대신 `feed-card-ended-tag` '기간 종료'
- **FeedCardTextCover** → `@components/feed-card-text-cover.tsx`: 모든 분야가 같은 판(분야 파스텔 바탕: 책은 `feed-card-text-cover`, 나머지는 `feed-card-text-cover-<분야>`, 안쪽 여백 18px)에 같은 자리로 왼쪽 위 분야 이름(13px 700, 80%: 대비 4.5:1 이상), 그 아래 큰 제목(800, 줄 간격 1.25, 자간 −0.8px, 분야 진한 색). 표지에는 제목만, 날짜·장소는 카드 아래 글. 그림은 분야 동작 사진이 판 전체(2:3)를 채운다: 카메라는 고정이고 장면 안에서 한 가지 동작(팬을 튕겨 달걀 뒤집기, 책장 넘기기 등)이 일어나는 6프레임. 원본은 `assets/wiggle/`, 분야별 장면과 동작(주인공 사물 하나 + 소품 둘 이하, 무료로 즐기는 장면, 사람은 손만, 글자·얼굴 없음)은 `assets/wiggle/prompts.json`. 크기는 두 벌(프레임 540×810, 800×1200)이고 `srcset`으로 화면에 맞는 한 벌만 받는다. 주인공은 오른쪽 아래 2/3에 있고 왼쪽 위 약 45%는 분야 색 바탕으로 비어 있어, 분야 이름·제목이 그 자리에 얹힌다. 동작이 진행되며 물건이 제목 자리로 올라올 수 있어, 그림 위 위쪽 절반에 분야 색 가림막(위 80% → 표지 34% 높이 70% → 50% 투명, `coverScrim`)을 깐다. 취업을 뺀 8개 분야 모든 프레임에서 40자 제목(폭 175px, 3줄) 대비 최저 5.3:1, 분야 이름 5.2:1(2026-12-13 실제 화소로 잼). 취업(라벤더 블루 바탕, 옷걸이에 걸린 정장이 흔들리는 장면)은 둘 다 최저 6.2:1(2026-12-16). 표지 제목은 단어 단위로 3줄까지 보이고, 넘으면 들어가는 마지막 단어 뒤에 "…"(끝에 남은 `-`·`,`·`(` 같은 이음표는 지움). 화면에서 폭을 재서 줄이고(`CoverTitle`·`fitWords`), JS 전에는 `line-clamp-3`이 대신한다. 전체 제목은 카드 h3·상세 제목에 그대로 둔다. 평소에는 첫 프레임만 보이고, 표지가 화면에 30% 이상 들어오면 1→6을 한 번(한 장면 165ms, 약 1초) 보여 준 뒤 마지막 장면에 멈춘다. 화면 밖으로 나갔다 다시 들어오면 처음부터 한 번 더 보여 준다. 5초 안에 끝나 멈춤 버튼이 필요 없다(WCAG 2.2.2, https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide). 동작 줄이기(`prefers-reduced-motion: reduce`)에서는 움직이지 않고 첫 프레임만 보인다. 동작 사진이 없는 분야는 아래쪽에 판 밖으로 잘린 흰 반원과 오른쪽 아래 클레이 그림(`assets/covers/`, 판 폭 84%)을 쓴다. 제목 글자 크기는 표지 폭에 비례하고 공백 뺀 길이로 세 단계: 12자까지 폭의 10.5%, 22자까지 9%, 그 이상 7.7%(표지에 `container-type: inline-size`, 글자는 `cqw`, https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries). 폭 246px 표지에서 26·22·19px, 휴대폰 피드 카드(약 175px) 18·16·13px, 휴대폰 상세(196px) 21·18·15px라 어느 크기에서나 같은 모양이다. 그림도 판과 같이 커져 글자와 그림의 비율이 유지된다(Spotify 둘러보기 타일과 같은 방식, `../../research/cover-title-size/report.md`). 40자 제목까지 자르지 않고 주인공 사물과 겹치지 않는다
- **SaveHeart** → `@components/save-heart.tsx`: 하트가 들어가는 모든 곳이 쓰는 그림 하나. 24px, 같은 하트 모양, 선 2px·모서리 둥글게. `off`는 속 빈 `on-surface`(#191F28) 선, `on`은 `accent`로 속까지 채움. 바탕(사진·글자 표지·흰 바탕)에 따라 색을 바꾸지 않는다
- **SaveButton** → `@components/save-button.tsx`: 44px 누름 영역 안에 SaveHeart. 저장 전 `off`(`aria-pressed="false"`, '저장'), 저장하면 `on`(`aria-pressed="true"`, '저장 취소'). 카드는 포스터 오른쪽 위, 상세는 휴대폰·PC 모두 테두리 둥근 52px 하트 버튼(글자 없음)
- **LoginSheet** → `@components/login-sheet.tsx`: 저장 하트와 머리줄 로그인 버튼(휴대폰·PC)이 여는 창(`../../research/login-screen-references/report.md`). 휴대폰은 아래에서 올라오는 판, PC는 가운데 `login-sheet` 420px. 위 닫기 X, 제목 '로그인하고 저장해요'(머리줄 저장함 하트로 열면 '로그인하고 저장함 보기', 머리줄 로그인 버튼으로 열면 '로그인', `headline-md`), 설명 '저장한 항목은 휴대폰에서도 PC에서도 볼 수 있어요'(`body-md`, `on-surface-secondary`), `login-social-button` 두 개를 같은 폭으로 세로 간격 10px(카카오·구글 순, 회사 심볼은 왼쪽 18px에 고정, 글자 가운데), 아래 가운데 약관 한 줄(`label-sm`, '계속하면 만 14세 이상이며 이용약관과 개인정보처리방침에 동의하게 돼요', 두 링크는 굵은 `on-surface-secondary`). 저장 하트로 열면 제목 위에 저장하려던 항목 미리보기(작은 포스터 + 분야 + 제목)를 보이고 로그인이 끝나면 그 항목이 저장된다. 로그인하지 못하고 돌아오면 창을 다시 열어 로그인 버튼 위에 이유 한 줄(`title-md`, `role="alert"`)을 보인다: 직접 취소하면 '로그인을 취소했어요', 오류면 '로그인하지 못했어요. 다시 시도해 주세요'. 저장하려던 항목도 다시 보이고, 창을 닫으면 잊는다. 버튼 색과 문구는 회사 가이드 그대로이고 토큰 밖 색은 이 버튼에만 쓴다: 카카오 #FEE500·검정 85% '카카오 로그인', 구글 흰 바탕·#747775 1px 테두리·#1F1F1F 'Google 계정으로 로그인'. 시안: 캔버스 Login-A-Sheet · Login-PC-Modal
- **AccountMenu** → `@components/account-menu.tsx`: 로그인 뒤 계정 자리. 휴대폰은 AccountPage 화면(머리줄 뒤로 + '내 계정', 연회색 판에 이름 `body-lg-strong` + 이메일 `body-sm` `on-surface-muted`, 56px 줄 '저장한 항목 N개'와 로그아웃. 뒤로 화살표와 연회색 판은 화면 끝에서 16px, 제목·이름·이메일·줄의 글자는 모두 36px에 맞추고, 오른쪽도 36px). PC는 계정 버튼 아래 `account-menu`: 맨 위 이름 `title-md` + 이메일 `body-sm`, `divider`, 로그아웃 44px 줄. 이름과 이메일은 카카오·구글이 준 값이고, 받지 못한 것은 빼고 둘 다 없으면 그 칸을 그리지 않는다. 로그인한 회사는 쓰지 않는다. 저장함은 머리줄 하트로만 간다. 로그아웃은 ConfirmDialog를 거치고 이 기기에서만 로그아웃한다. 회원 탈퇴 줄(로그아웃 아래, 휴대폰 `on-surface-muted`)은 탈퇴 화면으로 간다. 탈퇴 화면은 시안을 고른 뒤 여기에 쓴다(`../spec.md` 만드는 순서 11). 시안: 캔버스 Logout-A-Account · Logout-A-PC-Menu
- **SearchBar** → `@components/search-bar.tsx`: `search-field`, 왼쪽 돋보기(선 2px), 빈 칸 안내 '단어도, 문장도 돼요', 검색어가 있으면 오른쪽 지우기 X. 시안: 캔버스 SearchFlow-1Feed · SearchFlow-3Result
- **SearchConditions** → `@components/search-conditions.tsx`: `search-condition-chip` 알약마다 오른쪽 X. 분야 딱지만 분야 파스텔 바탕 + 진한 글자, 지역·날짜·찾을 말은 `surface-section`. 찾을 말은 작은따옴표로('사진전')
- **SearchSuggestions** → `@components/search-suggestions.tsx`: 제목 '문장으로 더 찾기'(`label-lg`, `on-surface-muted`) 아래 `search-suggestion` 알약 가로 줄. 알약은 `divider` 1px 테두리 + 왼쪽 돋보기 16px, 줄바꿈 없이 옆으로 넘김
- **SearchResultsLoading** → `@components/search-results-loading.tsx`: 검색어·딱지가 바뀌어 다시 찾는 동안 검색 칸 아래 자리(딱지 줄·'문장으로 더 찾기'·개수 줄·격자)에 보이는 회색 자리. 문장 검색은 AI 답(5초까지)이 와야 딱지를 알 수 있어 딱지 줄도 이 안에서 기다리고, 검색 칸만 그대로 둔다. 카드 8장(2:3 포스터 + 글 줄)은 피드 카드와 같은 치수라 결과가 와도 밀리지 않고, 색은 `divider`(`surface-section`은 흰 바탕에서 거의 안 보인다). 1.6초에 한 번 투명도 100% → 50% → 100%로 옅어졌다 돌아오고 움직임 줄이기에서는 멈춘다(`globals.css` `skeleton`). 화면 낭독기에는 '불러오는 중이에요' 한 줄만 읽힌다(`role="status"`). 결과 자리를 `Suspense`로 감싸고 검색 조건이 바뀔 때 `key`를 바꿔 다시 보이게 한다(https://react.dev/reference/react/Suspense#resetting-suspense-boundaries-on-navigation)
- **DetailInfo** → `@components/detail-info.tsx`: 정보 줄 목록. 줄마다 선 아이콘 20px(`on-surface-muted`) + 이름 44px 칸(14px, `on-surface-muted`) + 값(`body-md`). 줄 간격 휴대폰 14px·PC 18px. 출처에 없는 칸은 줄째 뺀다
- **SourceLink** → `@components/source-link.tsx`: `button-primary` 안에 '○○에서 보기'(○○는 원문 링크가 가는 곳: 운영 기관 누리집이면 운영 기관 이름(예: 국립국악원), 출처 누리집이면 출처 이름(예: 서울문화포털). 값은 items `original_site`) + 오른쪽 꺾쇠 18px(`guides/anti-slop.md` 바깥 링크 규칙). 원문을 새 창으로 연다
- **DetailActionBar** → `@components/detail-action-bar.tsx`: `detail-action-bar`. 왼쪽 '무료'(16px 700) + 기간 끝(`label-sm`, 예: '2026.12.28까지', 날짜 형식은 `guides/card-copy.md`), 가운데 테두리 둥근 SaveButton 52px(하트만), 오른쪽 SourceLink가 남은 폭을 채움. 휴대폰 화면 아래 고정, PC는 정보 줄 아래 본문 안
- **Toast** → `@components/toast.tsx`: 화면 아래(좌우 16px, 아래 24px) 잠깐 뜨는 한 줄 `toast`, 왼쪽 글, 오른쪽 44px 글 버튼 하나(15px 700, '저장함 보기 >'·'되돌리기'·'다시 시도'). `role="status"`. 로그인, 저장, 저장함에서 빼기, 저장 실패, 로그아웃 실패에 쓴다. 로그인이 끝나면 버튼 없이 '로그인했어요'를 2초 보이고, 로그인 전에 누른 하트가 저장됐으면 그다음에 '저장했어요 · 저장함 보기'를 보인다(둘을 겹치지 않고 차례로). 실패는 '저장하지 못했어요 · 다시 시도'·'빼지 못했어요 · 다시 시도'이고, 다시 시도를 누르면 같은 저장·빼기를 한 번 더 한다. 로그아웃 요청이 실패하면 '로그아웃하지 못했어요 · 다시 시도'
- **SectionHeader** → `@components/section-header.tsx`: 목록 위 제목 줄 하나. 왼쪽 제목 + 개수(`on-surface-muted`), 오른쪽 동작 칸 하나(44px 글 버튼). 끝난 구역은 위에 `section-divider` 선. 쓰는 곳: 저장함 머리('저장함' + '8개' + 정렬 '종료 임박순'), 끝난 구역(위 `divider` + '기간이 끝난 항목' + 개수 + '모두 지우기'). 크기는 위 저장함 줄을 따른다. 시안: 캔버스 Saved-B-* · Save-3-Unsave · ClearEnded-Confirm
- **ConfirmDialog** → `@components/confirm-dialog.tsx`: 되돌리기 어려운 일 앞에 뜨는 확인 창 하나. 뒤 화면을 `dialog-scrim`(검정 45%)으로 덮고, 가운데 `confirm-dialog`(좌우 24px)에 제목(`title-lg`, 필수), 설명 한 줄(`body-md`, `on-surface-secondary`, 되돌릴 수 없을 때만), `button-secondary` 취소 + `button-primary` 확인 반반. 버튼 글은 늘 '취소'·'확인'. `role="alertdialog"`, 열린 동안 뒤 화면은 누를 수 없고 Esc·취소로 닫힘. 쓰는 곳: 로그아웃('로그아웃할까요?'), 저장함 '모두 지우기'('기간이 끝난 항목 N개를 지울까요?'). 시안: 캔버스 Logout-Confirm · ClearEnded-Confirm
- **EmptyState** → `@components/empty-state.tsx`: 메인 피드와 같은 뼈대(AppHeader, 피드 오류는 CategoryFilter와 화면 제목까지)에서 FeedList 자리에 들어간다. 가운데 정렬로 클레이 아이콘(휴대폰 140px·PC 180px, 아래 20px) → 제목(`title-lg`) → 한 줄 설명(`body-md`, `on-surface-secondary`) → `button-primary` 하나, 필요하면 그 아래 44px 글 버튼(`title-md`, `on-surface-muted`). 아이콘 말고는 휴대폰·PC가 같다. 저장함은 화면 제목 '저장함', 없는 주소는 AppHeader만. 아이콘은 상황마다 하나(`mockups/error-icons/`): 항목 없음(지역·분야·검색 0개) `no-results` 돋보기+X, 저장함 비어 있음 `saved-empty` 빈 폴더, 불러오기·검색 실패와 서버 오류 `load-failed` 경고 삼각형, 인터넷 끊김 `offline` 와이파이+X, 없는 주소·내려간 항목 `page-not-found` 문서+돋보기+X. 끝난 항목(포스터가 보임), 로그인 실패(LoginSheet), 저장 실패(Toast)는 아이콘 없이. 시안: 캔버스 Error-* 아트보드
- **SupportChat** → `@components/support-chat.tsx`: 방문자 고객센터 대화(시안 `mockups/support-mockups.html`). `role="log"`. 휴대폰은 머리줄 뒤로 + '고객센터', PC는 왼쪽 대화 + 오른쪽 360px 판 두 개(전화 상담 번호·운영자 연결 시간, 자주 묻는 질문). 첫 줄은 대본의 웹 첫 줄과 질문 예시 알약(행사 찾기·이용 방법·잘못된 정보 신고, `search-suggestion`). 문구 원본은 `../support/agent-script.md`
- **SupportMessage**: AI 말은 왼쪽 SupportAvatar(32px 원, 앱 아이콘: #FAE9FC 바탕 + U + 분홍 공 둘) + '유잼 AI 상담원'(`label-lg`), 아래 아이콘 너비만큼 들여 쓴 `surface-section` 말풍선(`body-md`, 왼쪽 위 모서리만 작게). AI가 이어서 말하면 첫 말에만 아이콘·이름. 내 말은 오른쪽 `selected` 말풍선(최대 82%, 오른쪽 위 모서리만 작게)
- **SupportEventList**: AI 말풍선 안 행사 목록. `surface-section` 판(안쪽 6px) 안에 흰 줄(SupportEventRow: 분야 표지 44×66 + 제목 `title-sm`·날짜·장소 + 꺾쇠), 줄을 누르면 상세
- **SupportTyping**: AI 말풍선 안 점 세 개. 0.2초 간격으로 차례로 진해지며 3px 떠오름, 1.2초 반복. 움직임 줄이기를 켜면 멈춘 점. 글은 화면 읽기 프로그램에만(`role="status"`). 그동안 보내기 막음
- **SupportSendError**: 한 번 실패하면 내 말풍선 바로 아래 오른쪽 한 줄 '일시적인 오류로 답하지 못했어요' + 44px 글 버튼 '다시 보내기'(되돌리기 아이콘). 같은 질문이 두 번 실패하면 SupportNotice
- **SupportNotice**: AI를 부르지 않는 상태(비용 상한·두 번 실패). AI 말풍선 없이 가운데 안내 줄(`body-sm`, `on-surface-secondary`) + 바로 InquiryForm. 금액은 보이지 않는다
- **SupportComposer**: 대화 아래 고정 입력 칸(`search-field` 모양) + 오른쪽 44px 보내기(입력할 수 있으면 `accent`, 답 기다림·문의 칸이 열린 동안은 `divider` 회색이라 진분홍은 화면에 하나)
- **InquiryForm**: AI가 답하지 못하면 AI 말 안에 열리는 `surface-section` 판. '문의 내용' 칸(방금 한 말로 채움, 흰 바탕) + `button-primary-sm` '문의 보내기'. 연락처는 받지 않는다. 보낸 뒤 InquiryResult(체크 + '문의를 남겼어요') 한 줄만, Toast는 띄우지 않는다
- **OperatorConsole** → `@components/operator-console.tsx`: 운영자만(아니면 EmptyState '운영자만 볼 수 있어요' / '운영자 계정으로 로그인해 주세요.' + '피드로 가기'). 위에서부터 OperatorStatus(`surface-section` 줄, 상태 점 + '상담 가능' + 흰 알약 '자리 비움으로') → '지금 전화'(CallCard: `selected` 판에 '울리는 중'·경과 시간·가린 번호 `headline-md`·용건·'휴대폰에서 1번을 누르면 연결돼요', 없으면 `surface-section` 줄 '지금은 걸려 온 전화가 없어요') → '대기 N명'(CallQueue) → '최근 기록'(SupportHistory, SectionHeader + 줄: 시각·채널 딱지·결과·딱지·꺾쇠). 웹에 전화 받기 버튼은 없다. 휴대폰(1024px 미만)은 흰 바탕에 위 순서로 쌓고 기록을 누르면 SupportRecord 화면으로 넘어간다. 태블릿(768px 안팎)은 같은 흐름에 `surface-section` 바탕 + 흰 판 두 개('지금' 판: 상태·전화·대기, '최근 기록' 판, 바깥 16px·판 안 20px·모서리 `rounded.lg`). 1024px 이상은 한 화면: 같은 바탕에 왼쪽 열(1280px 이상 400px, 1024~1279px 320px)에 두 판, 오른쪽에 고른 기록의 SupportRecord 판(안 24px, 판 안에서 스크롤). 테두리·그림자 없이 면으로만 나눈다
- **SupportRecord**: 상담 기록 상세. 구분선 없이 면으로 나눈다. 딱지 줄(채널·상대 구분은 연한 `surface-section` 딱지: '웹'·'전화'·'API'·'AI 에이전트'(상대가 스스로 AI라고 밝혔을 때만, 사람은 딱지 없음). 처리 상태는 `selected` 딱지 '처리 전') → InquiryTitle(작은 글 '문의 내용'(전화는 '용건') + 내용 `headline-md`) → SupportSummary(`surface-section` 판, AI 아이콘 + 'AI 요약') → '대화록'(SupportTranscript: `surface-section` 대화창 안에 AI는 흰 말풍선, 방문자는 `selected` 말풍선, 말마다 말한 이·시각. AI 구간만). 맨 아래에 SupportNote 마무리 줄을 고정한다(`support-note` 판: 연필 + '한 줄 메모 · 운영자만 봐요', 그 아래 흰 메모 칸 + `button-primary-sm` '처리 완료' 한 줄). 위에서 아래로 읽고 끝에서 메모·처리 완료를 하도록 처리 완료는 여기에만 둔다(Zendesk 답장 칸 옆 'Submit as Solved'와 같은 흐름). 번호 차단은 처리 완료와 떼어 머리줄 오른쪽 글 버튼(전화 기록에만, ConfirmDialog: '010-****-1234 번호를 차단할까요?' / '차단하면 이 번호로 오는 전화는 연결되지 않아요. 차단한 번호는 운영자 화면에서 풀 수 있어요.'). 휴대폰은 마무리 줄을 화면 아래, PC는 상세 판 아래(안 12px)에 고정. 1280px 이상 상세는 InquiryTitle 아래 넓은 열 대화록, 280px 열 AI 요약. 1024~1279px은 휴대폰처럼 한 열
