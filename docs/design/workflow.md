# 유잼 화면 만들기

## 1. 어디서 확인하나
- 색상·글자·간격: [디자인 규격](DESIGN.md)
- 버튼·카드 등 개별 부품: 개발 서버의 `/dev/components`
- 휴대폰·PC 화면에서의 배치: 개발 서버의 `/dev/board`

## 2. AI 작업 규칙 (화면·컴포넌트를 만들 때)
1. 읽는 순서: `DESIGN.md` → `guides/anti-slop.md` → `guides/card-copy.md`(카드 문구)
2. 색·크기·간격·시간은 `DESIGN.md`에 이름을 붙여 둔 값(토큰)을 쓴다.
3. 화면 문구는 `../anti-patterns.md` 금지어 확인
4. 새 페이지는 비슷한 실제 화면의 [레이아웃](https://nextjs.org/docs/app/getting-started/layouts-and-pages)과 컴포넌트를 재사용한다. 시안과 다르면 실제 구현을 따른다. 새 규격은 먼저 물어본다. [유잼과 공개 코드 사례](../../research/design-system-reuse/report.md)
5. impeccable은 검사(자동 훅, `/impeccable critique`·`audit`)에만 쓴다.

## 3. 바꿀 때 순서
공통 컴포넌트를 고친 뒤 견본과 보드에서 영향을 받은 화면을 확인한다. 토큰을 바꿀 때는 `DESIGN.md`를 먼저 수정하고 `pnpm design:tokens`로 테마를 다시 만든다.

## 4. 올리기 전 점검 (캔버스·코드 공통)
`verify` 스킬로 실행 중인 앱을 점검하고 결과 화면을 확인한다.
- [ ] anti-slop 표 왼쪽 열과 Don't 목록에 걸리는 것 없음
- [ ] impeccable 훅 지적 0건, `web-design-guidelines` 지적 0건 (일부러 둔 것은 impeccable ignores에 이유와 함께)
- [ ] 토큰 밖 색·글꼴 0개 (캔버스 시안과 나란히 놓고 비교)
- [ ] 누르는 것 44px 이상, 한국어 `lang="ko"`
- [ ] Tab 키만으로 누르는 것 모두에 차례대로 닿고, 포커스 테두리가 보임
- [ ] 폭 320·768·1024·1440px에서 잘림·겹침 없음 (E2E는 390·1440만 보므로 나머지는 브라우저 크기를 바꿔 본다)
- [ ] 데이터가 오는 곳마다 로딩·빈·오류 상태가 있음 (`EmptyState`, 오류 아이콘)
- [ ] 한 화면에 `h1` 하나, 제목 단계(h1→h2→h3)를 건너뛰지 않고, 제목이 아닌 글에 제목 태그를 쓰지 않음
- 근거: Agent Skills `frontend-ui-engineering` Verification·Typography(https://github.com/addyosmani/agent-skills/blob/main/skills/frontend-ui-engineering/SKILL.md)

## 5. 공통 컴포넌트 찾기
견본과 보드에서도 실제 화면의 컴포넌트를 사용한다. 예를 들어 로딩 화면은 `FeedLoading` 하나로 피드와 저장함을 보여 준다.

| 이름 | 하는 일 |
|---|---|
| PageContainer | 피드와 저장함의 본문 너비와 좌우 여백 |
| FeedIntro · FeedResults | 피드 제목과 검색 칸, 결과 개수와 목록 영역 |
| SavedMain · SavedSections | 저장함 본문, 진행 중인 항목과 끝난 항목 |
| ItemDetail | 상세 화면의 표지·정보·하단 버튼 배치 |
| AppHeader | 로고, 지역 버튼, 저장함, 로그인(로그인 뒤에는 계정 버튼) |
| CategoryFilter | 분야 9개 + 전체 고르기. 피드 위에 떠 있는 유리 막대 안에 3D 아이콘 위 + 이름 아래, 고른 칸으로 둥근 네모 표시가 옮겨 감. 휴대폰은 가로로 넘김 |
| RegionPicker | 한 화면에서 시·도(전국 포함) → 시·군·구 고르기, 구·군 이름 검색 |
| FeedList | 카드를 격자로 배치 |
| FeedCard | 사진·분야·제목·날짜·장소·신청 조건, 누르면 상세 |
| FeedCardTextCover | 사진 없는 항목의 표지. 분야마다 바탕색과 표지를 채우는 동작 사진 한 벌이 정해져 있고 수집한 제목만 들어간다 |
| SaveHeart | 하트 그림 하나(`off` 빈 선, `on` 채움). 카드·상세·머리줄 저장함이 함께 쓴다 |
| SaveButton | 저장 여부를 보여 주는 하트 버튼 |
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
| WithdrawHeader · WithdrawContent | 회원 탈퇴 화면의 제목, 삭제 안내, 확인란과 버튼 |
| LegalPage | 이용약관·개인정보 처리방침 문서, 위 탭으로 오가기, 목차 |
| SiteFooter | 피드 맨 아래 문서 링크와 운영자·문의 |
| ConfirmDialog | 되돌리기 어려운 일 앞의 확인 창: 제목 + (설명) + 취소·확인. 로그아웃, 저장함 모두 지우기 |
| Toast | 화면 아래 잠깐 뜨는 한 줄 알림: 저장, 저장함에서 빼기(되돌리기), 저장 실패 |
