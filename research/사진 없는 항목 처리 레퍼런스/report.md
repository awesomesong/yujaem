# 사진 없는 카드는 다른 서비스에서 어떻게 보이나

조사일 2026-12-07. 질문: A 포스터형 피드(2:3 격자, 색은 사진만 냄)에서 포스터·사진이 없거나 쓸 수 없는 항목(온라인 강좌, 레시피, 표지를 못 쓰는 책)의 사진 칸을 무엇으로 채울까(`venture/QUESTIONS.md` D1). 실제 페이지·이미지 파일·공개 코드를 열어 확인한 것만 적었고, 못 연 것은 [미확인].

## 사례
| 서비스 | 확인한 곳 | 사진 없을 때 | 격자 |
|---|---|---|---|
| 대한민국 구석구석 | `cdn.visitkorea.or.kr/img/call?cmd=VIEW&id=noimage` | 회색 바탕 + 회색 관광공사 로고·글자, 3:2 | 유지 |
| YES24 | `image.yes24.com/momo/Noimg_L.gif` | 흰 바탕 가운데 회색 "이미지 준비중", 약 7:10 | 유지 |
| 서울문화포털 | 메인 JS, `/resources/culture/img/com/noImg.jpg` | 연회색 + 워드마크. 코드 오타(`srg`)로 실제로는 빈 칸이 보임 | 칸만 남음 |
| Open Library | github.com/internetarchive/openlibrary `templates/covers/book_cover.html`, `OlSnippetCard.js` | 테두리 상자 안에 제목·저자를 글자로 넣은 표지, `aspect-ratio: 2/3` | 유지 |
| Open Library Covers API | https://openlibrary.org/dev/docs/api/covers | 빈 이미지, `?default=false`면 404 | 앱이 처리 |
| Goodreads | 개발자 토론 | API가 `nophoto` 범용 표지 URL을 줌 | 유지 |
| Luma | https://help.luma.com/p/event-cover-images · /p/updating-social-images | 템플릿 갤러리 이미지 수백 개에서 고름. 공유 이미지는 표지·이름·표지 색으로 자동 생성 | 유지 |
| YouTube | https://support.google.com/youtube/answer/72431 | 영상 프레임에서 자동 썸네일 | 유지 |
| Shopify Polaris Thumbnail | https://shopify.dev/docs/api/app-home/polaris-web-components/media-and-visuals/thumbnail | 기본 아이콘 자리표시, 실패하면 alt 글자 | 유지 |
| Atlassian Avatar | https://atlassian.design/components/avatar/examples | 기본 이미지 | 유지 |
| Meetup [검색 요약만] | help.meetup.com 문서 39790436736525 (403) | 이벤트 이미지 → 그룹 사진 → 기본 이미지 순 | 유지 |
| Spotify [커뮤니티 글] | community.spotify.com 5425407 | 첫 곡 4개 앨범 표지로 2×2 모자이크 자동 생성 | 유지 |

## 글자만으로 만든 책 표지 (2026-12-07 브라우저로 열어 봄, 이미지는 저작권 때문에 저장소에 넣지 않음)
| 사례 | 연 곳 | 본 것 |
|---|---|---|
| 위즈덤하우스 위픽 | 알라딘 검색 '위픽' 표지 24개 | 책마다 단색 판 하나(검정·빨강·초록·노랑·하늘·연분홍 등). 제목을 원고지처럼 한 칸에 한 글자씩 격자로 세로·가로 배치, 글자 하나를 작은 그림 기호로 바꿈. 아래쪽 가는 선 밑에 작은 제목·저자, 맨 아래 출판사 |
| 문학과지성 시인선 | 알라딘 검색 '문학과지성 시인선' 표지 16개 | 단색 판에 테두리 띠. 왼쪽 위에 제목(명조, 크지 않음), 그 밑 저자, 가운데 시인 얼굴 선화, 왼쪽 아래 출판사. 색만 바꿔 시리즈를 만듦 |
| Fitzcarraldo Editions | https://www.fontsinuse.com/uses/50700/fitzcarraldo-editions-book-series | 소설은 클라인 블루, 에세이는 흰색 두 가지뿐. 가운데 정렬 대문자 세리프, 넓은 자간, 위 1/3에 제목·가운데 저자·아래 출판사. 장식 없음 |
| Penguin Great Ideas | https://eyemagazine.com/opinion/article/type-only-penguins-sell-a-million-shock-extract | 흰 종이에 제목·본문 글자를 가장자리까지 채움, 단어 중간에서도 줄을 바꿈, 검정 + 빨강 한 색. 기사는 "표지가 없는 책처럼 보여 눈에 띈다"고 함 |
| 민음사 쏜살문고 | 알라딘 검색 '쏜살문고' | 대부분 그림 표지, 글자만인 것은 드묾 → 글자 표지 레퍼런스로는 약함 |
| 앱 스토어 스크린샷 (Letterboxd 등) | https://apps.apple.com/kr/app/letterboxd/id1054271011 | 홍보 화면 6장 모두 포스터가 있는 항목만 보임. 앱 스토어로는 사진 없는 화면을 확인할 수 없음 |

공통점 [관찰]: 아이콘을 가운데 두지 않는다. 시리즈 하나는 글꼴·배치를 고정하고 **바탕색만** 항목마다 바꾼다. 제목은 판 위쪽이나 격자에 두고, 작은 글(저자·출판사)은 아래 가장자리에 붙인다.

## 묶음 [추론]
1. **회색 + 로고·"준비중"** (구석구석, YES24, 서울문화포털, Goodreads): 가장 쉽지만 빈자리·오류처럼 보이고, 반복되면 피드가 칙칙해진다. 원래 사진이 없는 강좌·레시피에 "준비중"은 맞지 않는다
2. **제목 글자 표지** (Open Library): 2:3 유지, 저작권 문제 없음, 흰 바탕·굵은 고딕과 맞는다. 색이 없어 사진 사이에서 약하고, 제목이 카드 아래와 두 번 나온다
3. **데이터로 자동 생성** (Spotify, Luma, YouTube): 항목마다 달라 반복감이 없지만 원재료 이미지가 있어야 해 강좌·레시피에는 못 쓴다
4. **상위 이미지 상속·고정 갤러리** (Meetup, Luma 템플릿): 도서관 행사면 그 도서관 사진처럼 쓸 수 있지만 상위 이미지에도 이용 허락이 필요하고 같은 사진이 반복된다
5. **아이콘 자리표시** (Polaris, Atlassian): 관리 도구 표준. 소비자 포스터 격자에서는 흔해 보인다
6. **빈 칸 실패** (서울문화포털 오타): 대체 경로도 테스트해야 한다

사진 칸을 없애거나 사진 없는 항목을 숨기는 실제 사례는 찾지 못했다.

## 이용 조건
- 알라딘 OpenAPI: 신규 신청 2026-09-04 마감, 기존 키도 2026-10-30 이후 호출 불가(blog.aladin.co.kr/openapi/popup/6695306). 표지 출처로 못 쓴다
- 도서관 정보나루: "도서이미지 URL"을 준다는 말만 있고 표지 이용 조건은 못 찾음
- TourAPI: 사진을 명예훼손·기업 CI·BI 용도로 쓰지 말라는 조항(검색 요약)

## 확인 못 한 것
왓챠피디아·리디·밀리의서재·클래스101·만개의레시피 앱 실제 화면(스토어 홍보 화면에는 없음), Fever, Eventbrite(이미지 없는 이벤트), NOL·인터파크(403), culture.go.kr, 교보문고, 알라딘 검색 화면의 `noimg_b.gif` 사용 여부, Google Books 화면, K-MOOC(500), Coursera, Apple Music·Podcasts, Netflix, Linear, Airbnb, 당근, Material 3·Apple HIG 이미지 지침.
