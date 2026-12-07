# 무신사·지그재그·올리브영 찜하기 구현: 공통점과 기술 스택 (2026-12-08)

질문: 세 서비스가 찜(좋아요)을 기술적으로 어떻게 만들었고, 무엇이 같은가.
방법: (1) 내장 브라우저에서 비로그인 상태로 공개 페이지를 열어, 내려받은 JS 번들과 API 요청을 직접 확인했다. (2) 기술 블로그·채용 공고·앱스토어 설명을 읽었다. 로그인이나 실제 찜 저장은 하지 않았다.
원자료: `notes/browser-observations.md`(직접 확인), `notes/musinsa-public-sources.md`, `notes/zigzag-public-sources.md`, `notes/oliveyoung-public-sources.md`.

## 한눈에
| | 무신사 | 지그재그 | 올리브영 |
|---|---|---|---|
| 웹 프론트 | Next.js, TanStack Query, jotai, styled-components + Tailwind, 자체 디자인 시스템(MDS `LikeMotion`) | Next.js Pages Router, Apollo GraphQL, 전역 스토어(Zustand 추정), Jotai·React Query(공식 스택), ZDS | 새 화면: Next.js App Router(`lavender`), TanStack Query, ky, zod, CSS Modules. 옛 PC 화면: JSP + jQuery 1.9 |
| 찜 API | REST, 찜 전용 서비스 `like.musinsa.com` | GraphQL `api.zigzag.kr/api/2/graphql/<작업이름>` | 새: REST `discovery/api/v1/wished-products/...` / 옛: `mypage/regWishLstAjax.do` |
| 추가·해제 | `POST`·`DELETE /like/api/v2/members/liketypes/{type}/relations/{id}` | `SaveWebUmdProduct` / `RemoveUmdSavedProduct` | `POST .../registration/{상품번호}` / `.../deregistration/{상품번호}` |
| 찜 여부 조회 | `POST /like/api/v2/liketypes/{goods\|brand}/counts` `{relationIds:[...]}` → `count`·`liked`·`login` | `GetSavedProductIdList(id_list)`, 화면 카드 ID 모아 160ms 디바운스·100개씩 | 옛: 로그인 시 내 찜 목록을 쿠키 `wishList`에 받아 두고 하트 켜기 |
| 찜 수 보이기 | 보임(상품 95,569 같은 숫자) | 웹 번들에 찜 수 칸 없음 | 상품 찜 수는 확인 못 함, 브랜드 찜 수(`brndCnt`)는 있음 |
| 대상 종류 | 상품·브랜드·스냅(`likeType`) | 상품 '찜' / 스토어 '즐겨찾기' | 상품 찜 / 브랜드 좋아요 |
| 폴더 | 있음(`/like/api/v2/folders`) | 있음('기본 폴더' + 사용자 폴더) | 확인 못 함 |
| 비로그인 하트 | 확인창 "로그인 후 이용할 수 있습니다. 로그인 페이지로 이동하시겠습니까?" | 하트가 먼저 켜졌다가 되돌리고 `/auth/login?redirect=<지금 주소>` | 새: 바로 로그인 페이지(`redirectUrl=<상품 주소>`) / 옛: 서버 코드 `100` 뒤 로그인 확인 |
| 백엔드 | Java·Kotlin·Spring(Boot 오류 응답 모양으로 확인), MySQL·MongoDB·Redis·Kafka, AWS·k8s | Node(NestJS·GraphQL) + Kotlin Spring(GraphQL DGS), Kafka·MongoDB·Couchbase·Redis, AWS·k8s | Java/Spring + Kotlin, Oracle(OCI)·Aurora, Redis(ElastiCache)·MSK(Kafka), AWS ECS |
| 앱 | 안드로이드 Kotlin·MVVM | 네이티브 + 웹뷰, 웹뷰 찜은 네이티브 브리지 `sp`/`rsp` | 하이브리드(많은 화면이 WebView) |

## 공통점
1. **찜은 로그인한 회원 계정에 저장한다.** 세 곳 모두 비로그인 찜을 기기에 남겨 두지 않는다. 하트를 누르면 로그인으로 보내고, 지그재그·올리브영(새)은 돌아올 주소를 붙인다. 로그인 뒤 그 찜을 자동으로 이어서 저장하는지는 세 곳 모두 확인하지 못했다.
2. **찜을 상품 서비스와 따로 둔다.** 무신사는 찜 전용 도메인을 쓰고, 올리브영 새 API는 `discovery` 영역에 있으며, 지그재그는 `Umd`(찜) 전용 작업이 있다. 무신사는 `likeType` + `relationId` 하나의 모양으로 상품·브랜드를 함께 다룬다.
3. **목록 화면에서는 찜 여부를 한 번에 묶어서 묻는다.** 카드마다 따로 부르지 않는다. 무신사는 ID 배열을 POST하고, 지그재그는 보이는 카드를 모아 디바운스로 100개씩 묻고, 올리브영 옛 화면은 내 찜 목록 전체를 쿠키에 캐시한다.
4. **누르면 화면부터 바뀐다(낙관적 표시).** 지그재그와 올리브영(새)은 코드에서 상태를 먼저 바꾸고 실패하면 되돌린다. 무신사는 서버 응답 위에 누른 결과를 `useState`로 덮어쓴다(추정). 올리브영 옛 화면은 글자만 먼저 바꾸고 동기 요청 뒤에 하트를 켠다.
5. **'이미 찜함'을 오류로 보지 않는다.** 올리브영 새 API는 `3004`(이미 찜)를 성공처럼 처리하고, 무신사는 추가 `POST`와 해제 `DELETE`를 같은 주소에 둔다. 두 번 눌려도 결과가 같다.
6. **찜 한 번에 마케팅·추천 이벤트를 여러 곳에 보낸다.** 세 곳 모두 GA4 `add_to_wishlist`나 그에 해당하는 이벤트를 보낸다. 무신사는 그 밖에 자체 로그를, 지그재그는 Airbridge·Braze를, 올리브영은 Amplitude·AppsFlyer·Firebase와 추천 엔진을 쓴다. 찜은 추천과 리타기팅 신호로 쓰인다.
7. **스택이 같은 계열이다.** 웹은 React + Next.js + TanStack(React) Query, 백엔드는 Java/Kotlin Spring에 Redis·Kafka, 인프라는 AWS에 컨테이너(k8s·ECS)다. 지그재그만 API를 GraphQL로 통일했다.

## 서로 다른 점
- 찜 수를 화면에 보이는 곳은 무신사뿐이다. 지그재그 웹은 찜 여부만 다룬다.
- 올리브영은 옛 JSP 화면을 Next.js로 옮기는 중이다. 그래서 한 사이트 안에 찜 방식이 두 가지 있다. 옛 화면은 동기 AJAX, 쿠키 캐시, 200개 한도("쇼핑 찜은 200개 까지만 담으실 수 있습니다.")를 쓴다.
- 지그재그는 앱 웹뷰 안에서 찜을 웹이 직접 부르지 않고 네이티브에 맡긴다.

## 확인 못 한 것
- 찜 수 집계 방식(Redis 카운터인지, Kafka 비동기인지, 배치인지)과 찜을 저장하는 DB. 세 회사 모두 공개 글이 없다. 세일 때 Redis·Kafka를 쓰는 사례(올리브영 쿠폰·품절, 무신사 공고)만 있다.
- 찜한 상품의 할인·재입고 알림이 찜과 연결되어 있는지
- 로그인 뒤 처음 누른 찜이 저장되는지
- 앱(네이티브) 화면의 동작. 이번에는 PC 웹만 봤다.

## 유잼에 견줘 보기
유잼 설계(`venture/docs/tech/stack.md` 로그인 줄, `venture/docs/tech/collection.md` saves)는 1·5번 공통점과 맞는다. 3번(찜 여부 묶어 묻기)과 4번(화면부터 바꾸기)은 스펙에 적혀 있지 않다.
- 1번(계정 저장·로그인 뒤 복귀): 유잼은 여기서 더 나아가 콜백에서 그 항목을 바로 저장한다.
- 5번(같은 찜 두 번이어도 결과가 같음): `saves(user_id, item_id)` PK와 '이미 있으면 그대로'가 같은 방식이다.
- 찜 수 보이기, 폴더, 여러 마케팅 도구로 이벤트 보내기는 유잼 스펙에 없다. 유잼은 저장 이벤트를 PostHog 하나로만 보낸다.
