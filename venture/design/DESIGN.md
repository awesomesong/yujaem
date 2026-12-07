---
version: alpha
name: 유잼
description: 오늘 무료로 할 수 있는 것을 2:3 포스터 피드로 보여 주는 웹앱. 애플·토스·올리브영·지그재그·무신사 공통점을 적용한 시안에서 옮긴 토큰.
colors:
  surface: "#FFFFFF"
  surface-section: "#F5F6F8"
  on-surface: "#191F28"
  on-surface-secondary: "#4E5968"
  on-surface-muted: "#6B7684"
  divider: "#E5E8EB"
  accent: "#D6337A"
  on-accent: "#FFFFFF"
  selected: "#191F28"
  on-selected: "#FFFFFF"
  scrim: "#00000073"
  cat-study: "#DCE9F6"
  cat-study-ink: "#16304D"
  cat-book: "#F7D9D4"
  cat-book-ink: "#3A1F1B"
  cat-movie: "#E7DEF4"
  cat-movie-ink: "#2B1D45"
  cat-show: "#FFD6E7"
  cat-show-ink: "#4A1430"
  cat-class: "#DDF0DA"
  cat-class-ink: "#1D3A1A"
  cat-trend: "#FFE3A3"
  cat-trend-ink: "#4A3200"
  cat-space: "#EEE6D8"
  cat-space-ink: "#3B2F1E"
  cat-cook: "#FBE6C6"
  cat-cook-ink: "#4A2C0E"
  cat-outdoor: "#D3EEE8"
  cat-outdoor-ink: "#0F3B34"
  cat-trip: "#FFF0B5"
  cat-trip-ink: "#43380A"
typography:
  headline-display: { fontFamily: Pretendard, fontSize: 32px, fontWeight: 700, lineHeight: 1.25, letterSpacing: -0.8px }
  headline-md: { fontFamily: Pretendard, fontSize: 22px, fontWeight: 700, lineHeight: 1.3, letterSpacing: -0.5px }
  title-lg: { fontFamily: Pretendard, fontSize: 20px, fontWeight: 700, lineHeight: 1.3 }
  title-md: { fontFamily: Pretendard, fontSize: 15px, fontWeight: 600, lineHeight: 1.38 }
  body-md: { fontFamily: Pretendard, fontSize: 15px, fontWeight: 500, lineHeight: 1.5 }
  body-sm: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 400, lineHeight: 1.45 }
  body-lg: { fontFamily: Pretendard, fontSize: 17px, fontWeight: 500, lineHeight: 1.4 }
  text-cover-title: { fontFamily: Pretendard, fontSize: 24px, fontWeight: 700, lineHeight: 1.22, letterSpacing: -0.5px }
  label-md: { fontFamily: Pretendard, fontSize: 12px, fontWeight: 600, lineHeight: 1.3 }
  label-sm: { fontFamily: Pretendard, fontSize: 12px, fontWeight: 400, lineHeight: 1.3 }
  label-lg: { fontFamily: Pretendard, fontSize: 13px, fontWeight: 600, lineHeight: 1.3 }
  rank: { fontFamily: Pretendard, fontSize: 76px, fontWeight: 700, lineHeight: 1, letterSpacing: -3px }
rounded:
  none: 0px
  md: 8px
  lg: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  gutter: 16px
  margin: 32px
  margin-phone: 16px
  container: 1320px
  touch: 44px
components:
  app-header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    height: 68px
    padding: 32px
  region-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title-md}"
    rounded: "{rounded.full}"
    height: 40px
    padding: 14px
  category-tab:
    backgroundColor: "{colors.surface-section}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.lg}"
    width: 76px
    size: 64px
  category-tab-selected:
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
  section-panel:
    backgroundColor: "{colors.surface-section}"
    rounded: "{rounded.lg}"
    padding: 24px
  feed-card-poster:
    rounded: "{rounded.md}"
  feed-card-text-cover:
    backgroundColor: "{colors.cat-book}"
    textColor: "{colors.cat-book-ink}"
    typography: "{typography.text-cover-title}"
    rounded: "{rounded.md}"
    padding: 16px
  feed-card-title:
    textColor: "{colors.on-surface}"
    typography: "{typography.title-md}"
  feed-card-meta:
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
  feed-card-tag:
    backgroundColor: "{colors.cat-book}"
    textColor: "{colors.cat-book-ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  save-button:
    textColor: "{colors.accent}"
    size: 44px
  region-sido-cell:
    backgroundColor: "{colors.surface-section}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: 46px
  region-sido-cell-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.on-selected}"
  login-sheet:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 20px
  search-field: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.body-lg}", rounded: "{rounded.full}", height: 56px, padding: 16px }
  search-condition-chip: { backgroundColor: "{colors.surface-section}", textColor: "{colors.on-surface}", typography: "{typography.label-lg}", rounded: "{rounded.full}", height: 34px, padding: 12px }
  search-suggestion: { backgroundColor: "{colors.surface}", textColor: "{colors.on-surface}", typography: "{typography.label-lg}", rounded: "{rounded.full}", height: 36px, padding: 12px }
  detail-poster-panel:
    backgroundColor: "{colors.surface-section}"
    rounded: "{rounded.lg}"
    padding: 20px
    width: 196px
  detail-action-bar:
    backgroundColor: "{colors.surface}"
    height: 84px
    padding: 16px
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.title-md}"
    rounded: "{rounded.full}"
    height: 52px
---

# 유잼 디자인

## Overview
애플·토스·올리브영·지그재그·무신사의 공통점(`../../research/애플 토스 올리브영 지그재그 무신사 공통 디자인/report.md`)을 적용한 시안. 시안 캔버스: https://claude.ai/artifact/P5C4Q3fbYG6tFMBnGzgFzM 의 'CommonPC'·'CommonPhone' 아트보드. 포스터 격자는 Fever 웹·서울문화포털·구석구석(`../../research/피드 화면 레퍼런스/report.md`).

틀은 흰색과 연회색, 글자는 거의 검정과 회색 두 단계. 색은 내용이 낸다: 사진, 사진 없는 항목의 분야 파스텔 표지, 조건 딱지. 행동 색은 진분홍 하나.

## Colors
바탕은 흰색(`surface`), '지금 인기' 같은 구역 판과 분야 칸은 연회색(`surface-section`). 글자는 `on-surface`, 상세의 책 저자·출판사는 `on-surface-secondary`, 날짜·장소는 `on-surface-muted`. 강조색 `accent`(진분홍, 흰 글자와 4.5:1)는 로그인·확인 같은 주 버튼과 저장된 하트에만 쓴다. 분야 10개는 파스텔 바탕(`cat-*`)과 진한 글자(`cat-*-ink`) 한 쌍을 갖고, 글자 표지 바탕·조건 딱지·분야 이름·글자 표지 위 빈 하트에 쓴다(공부 study, 책 book, 영화 movie, 전시·공연 show, 무료 교육 class, 트렌드 trend, 공간 space, 요리 cook, 운동·야외 outdoor, 여행·나들이 trip). 컴포넌트 표의 `cat-book`은 자리 표시이고 항목의 분야 색으로 바뀐다. 로고의 분홍 공(#F2559B)은 로고 안에서만 쓴다.

## Typography
서비스 화면 글꼴은 Pretendard 하나(OFL, https://github.com/orioncactus/pretendard). npm `pretendard` 패키지의 가변 woff2를 `next/font/local`로 불러온다(https://nextjs.org/docs/app/api-reference/components/font). 굵기는 700(화면 제목·글자 표지·순위 숫자), 600(카드 제목·고른 분야·딱지), 400~500(본문·메타). 메타 글 12px, 본문 13~15px. 로고 시안 페이지 `mockups/logo.html`의 부제·설명은 로고 락업의 일부로 Wanted Sans를 쓴다.

## Layout
- PC: 가운데 최대 1320px, 좌우 32px. 포스터 격자는 `repeat(auto-fill, minmax(220px, 1fr))`, 가로 간격 16px·세로 32px라 폭에 따라 4~5열
- 태블릿: 같은 격자가 3열 안팎으로 줄어든다
- 휴대폰: 좌우 16px, 2열, 분야 줄은 가로로 넘김(칸 52px, 아이콘 36px)
- 분야 줄: 칸 폭 76px, 연회색 64px 칸 안에 아이콘 48px, 아래 이름. 고른 분야는 이름이 굵고 진하며 밑에 18×2px 막대
- 화면 제목은 앞 구절 진하게 + 뒤 구절 회색("오늘 마포구에서 무료로. 돈 안 드는 것만")
- '지금 인기'는 연회색 판(`section-panel`) 안, 순위 숫자가 포스터 왼쪽 아래에 걸친다
- 누르는 것은 44px 이상
- 상세(시안 캔버스 '상세 가'): 휴대폰은 위 `detail-poster-panel`(연회색, 포스터 폭 196px 가운데) → 분야 → 제목(`headline-md`) → 책만 저자·출판사(`body-md`, `on-surface-secondary`) → `feed-card-tag` → `divider` 선 → DetailInfo → 출처 한 줄(`label-sm`), 아래 DetailActionBar 고정. 머리줄은 뒤로 + 로고 + 저장함. PC는 '○○ 피드로' 뒤로 링크 아래 두 칸(5:6, 간격 56px): 왼쪽 `detail-poster-panel`(안쪽 40px, 포스터 최대 380px), 오른쪽 최대 560px에 분야·제목(`headline-display`)·책만 저자·출판사(`body-lg`)·딱지·DetailInfo·'무료 + 저장 + SourceLink' 줄·출처
- 검색: 피드 첫 화면은 제목('오늘 마포구에서 / 무료로 뭐 할까요?', `headline-md`) 아래 `search-field`, 그 아래 분야 줄. 결과 화면은 맨 위 `search-field`(검색어와 지우기 X), 그 아래 조건 딱지 줄(넘치면 줄바꿈), '문장으로 더 찾기' 가로 줄(휴대폰은 오른쪽 끝이 잘려 넘길 수 있음을 보임), '무료 항목 N개', 포스터 격자

## Elevation & Depth
그림자를 쓰지 않는다. 구역은 연회색 판으로 나눈다. 겹침은 로그인 창(아래에서 올라오는 판 + `scrim`) 하나다.

## Shapes
세 단계: 사진·글자 표지·시·도 칸 8px, 연회색 판·분야 칸·아래 판 위쪽 20px, 지역 버튼·주 버튼·조건 딱지는 알약.

## Icons
분야 줄 아이콘은 Microsoft Fluent Emoji 3D(MIT, https://github.com/microsoft/fluentui-emoji) 한 세트: 전체 Card index dividers, 공부 Memo, 책 Open book, 영화 Clapper board, 전시·공연 Artist palette, 무료 교육 Graduation cap, 트렌드 Fire, 공간 Couch and lamp, 요리 Cooking, 운동·야외 Running shoe, 여행·나들이 Camping. 그림 파일은 저장소에 넣어 쓴다(`assets/<이름>/3D/<이름>_3d.png`). 나머지 아이콘(하트, 화살표)은 선 굵기 2px 한 세트.

## Components
이름은 시안의 `data-component`, 아래 코드 경로와 같다. 하는 일은 `workflow.md` 5절 표.
- **AppHeader** → `@components/app-header.tsx`: 로고(`mockups/logo.html`이 그리는 YUJAEM SVG, 글자 #111, 높이 PC 30px·휴대폰 22px), `region-button`, 저장함, 로그인(`button-primary` 작은 크기)
- **CategoryFilter** → `@components/category-filter.tsx`: `category-tab` / `category-tab-selected` 11칸(전체 + 분야 10개)
- **RegionPicker** → `@components/region-picker.tsx`: `region-sido-cell` 3열 18칸 → 시·군·구 알약, `button-primary`로 확인
- **FeedList** → `@components/feed-list.tsx`: 포스터 격자 + 더 불러오기
- **FeedCard** → `@components/feed-card.tsx`: `feed-card-poster`(2:3, 사진이 없으면 `feed-card-text-cover`) 위에 SaveButton, 아래에 분야(분야 진한 색)·`feed-card-title`·날짜·장소·`feed-card-tag`(신청 필요·선착순 30명 등). 줄마다 쓰는 법은 `guides/card-copy.md`. 카드 전체가 상세로 가는 링크
- **FeedCardTextCover** → `@components/feed-card-text-cover.tsx`: 모든 분야가 같은 판(분야 파스텔 바탕, 안쪽 여백 18px)에 같은 자리로 왼쪽 위 분야 이름(13px 700, 70%), 그 아래 큰 제목(800, 줄 간격 1.25, 자간 −0.8px, 분야 진한 색). 표지에는 제목만, 날짜·장소는 카드 아래 글. 아래쪽에 판 밖으로 잘린 흰 반원(흰색 55%)을 깔고, 그 위 오른쪽 아래에 분야 그림 한 장(판 폭 84%, 오른쪽 −5%·아래 −2%로 살짝 잘림). 그림은 유잼 전용 3D 점토 그림 10장, 분야 색으로 만든 것: `assets/covers/`(공부 study 노트+연필, 책 book 쌓인 책+책갈피, 영화 movie 슬레이트+팝콘, 전시·공연 exhibition 이젤 위 그림+입장권, 무료 교육 education 책상 위 노트북+커피, 트렌드 trend SNS 휴대폰+인형, 공간 space 팝업스토어 부스, 요리 cooking 달걀 프라이팬+거품기 그릇, 운동·야외 sports 운동화+나무, 여행·나들이 travel 여행 가방+지도와 핀). 제목 글자 크기는 공백 뺀 길이로 세 단계(12자까지 26px, 22자까지 22px, 그 이상 19px), 40자 제목까지 자르지 않고 그림과 겹치지 않는다. 시안: 캔버스 CategoryCovers
- **SaveButton** → `@components/save-button.tsx`: 저장 전은 선 하트(사진 위 흰색, 글자 표지 위 분야 진한 색), 저장하면 `accent`로 채운 하트
- **LoginSheet** → `@components/login-sheet.tsx`: 카카오·네이버·구글 버튼은 각 회사 로그인 버튼 가이드의 색을 따른다
- **SearchBar** → `@components/search-bar.tsx`: `search-field`, 왼쪽 돋보기(선 2px), 빈 칸 안내 '단어도, 문장도 돼요', 검색어가 있으면 오른쪽 지우기 X. 시안: 캔버스 SearchFlow-1Feed · SearchFlow-3Result
- **SearchConditions** → `@components/search-conditions.tsx`: `search-condition-chip` 알약마다 오른쪽 X. 분야 딱지만 분야 파스텔 바탕 + 진한 글자, 지역·날짜·찾을 말은 `surface-section`. 찾을 말은 작은따옴표로('사진전')
- **SearchSuggestions** → `@components/search-suggestions.tsx`: 제목 '문장으로 더 찾기'(`label-lg`, `on-surface-muted`) 아래 `search-suggestion` 알약 가로 줄. 알약은 `divider` 1px 테두리 + 왼쪽 돋보기 16px, 줄바꿈 없이 옆으로 넘김
- **DetailInfo** → `@components/detail-info.tsx`: 정보 줄 목록. 줄마다 선 아이콘 20px(`on-surface-muted`) + 이름 44px 칸(14px, `on-surface-muted`) + 값(`body-md`). 줄 간격 휴대폰 14px·PC 18px. 출처에 없는 칸은 줄째 뺀다
- **SourceLink** → `@components/source-link.tsx`: `button-primary` 안에 '○○에서 보기'(○○는 sources의 출처 이름) + 바깥 화살표 18px. 원문을 새 창으로 연다
- **DetailActionBar** → `@components/detail-action-bar.tsx`: `detail-action-bar`. 왼쪽 '무료'(16px 700) + 기간 끝(`label-sm`, 예: '12월 28일까지'), 가운데 테두리 알약 SaveButton 52px, 오른쪽 SourceLink가 남은 폭을 채움. 휴대폰 화면 아래 고정, PC는 정보 줄 아래 본문 안
- **EmptyState** → `@components/empty-state.tsx`: 고른 분야·지역이나 검색 결과가 없을 때

금지 규칙은 `guides/anti-slop.md`.
