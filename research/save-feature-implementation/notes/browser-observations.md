# 내장 브라우저로 직접 확인한 것 (2026-12-08, 비로그인, PC 화면)

공개 페이지가 내려보내는 JS 번들과 네트워크 요청만 봤다. 로그인·실제 찜 저장은 하지 않았다.

## 무신사 (https://www.musinsa.com/products/3674341)
- 웹: Next.js(`static.msscdn.net/static/mss-frontend-web/_next/...`), styled-components + Tailwind 클래스, 자체 디자인 시스템 `data-mds="LikeMotion"`(하트 애니메이션 컴포넌트), 상태 jotai(`jotaiAtomCache`), 서버 상태 TanStack Query 모양(`queryKey`, `refetchOnMount:"always"`)
- 찜 전용 서비스 도메인: `like.musinsa.com` (개발 `like.dev.musinsa.com`)
- 찜 수·찜 여부 한꺼번에: `POST /like/api/v2/liketypes/{goods|brand}/counts` body `{relationIds:[...]}` → `{"data":{"success":true,"contents":{"login":false,"items":[{"likeType":"GOODS","relationId":"3674341","count":95569,"liked":false}]}}}`
- 찜 추가/해제: `POST` / `DELETE /like/api/v2/members/liketypes/{likeType}/relations/{relationId}` (같은 주소, 메서드로 구분)
- 찜 폴더: `/api2/like/api/v2/folders`, `/folders/:folderId/contents|name|count`; 정렬: `/like/api/v2/goods/sorted-count`
- 스냅 좋아요는 다른 서비스: `content.musinsa.com/api2/content/snap/v1/profiles/liked-snaps/count`
- GET으로 부르면 405 응답 모양이 `{"timestamp","status","error","path"}` → Spring Boot 기본 오류 응답(백엔드 Spring Boot 추정 근거)
- 화면 쪽은 서버 응답 Map 위에 `useState`로 누른 결과를 덮어씀(낙관적 표시로 추정)
- 비로그인으로 하트: `confirm("로그인 후 이용할 수 있습니다.\n로그인 페이지로 이동하시겠습니까?")`

## 지그재그 (https://zigzag.kr/)
- 웹: Next.js Pages Router(`__NEXT_DATA__`, `pages/_app`), 디자인 시스템 ZDS(`zds4_` 클래스 + emotion `css-`), Sentry
- API: GraphQL, 주소에 작업 이름: `api.zigzag.kr/api/2/graphql/<OperationName>`
- 비로그인으로 상품 카드 하트: 아이콘이 `heart_on`으로 먼저 바뀌고 `SaveWebUmdProduct` 호출 → `/auth/login?redirect=<지금 주소>`로 이동

## 올리브영
### 옛 PC 화면 (메인 https://www.oliveyoung.co.kr/store/main/main.do)
- JSP/`.do`(Spring MVC), jQuery 1.9.1, 대기열 NetFUNNEL
- `common.wish` 객체: 등록 `POST mypage/regWishLstAjax.do`, 해제 `mypage/delWishLstAjax.do`, 내 찜 목록 `mypage/getWishListJson.do` (모두 `async:false` 동기 요청)
- 찜 목록 상품번호를 쿠키 `wishList`(하루)에 저장해 화면의 하트를 켬. 찜이 바뀌면 쿠키를 지우고 다시 받음
- 결과 코드: `000` 성공, `100` 로그인 필요, `200` 성인 인증 필요, `500` "쇼핑 찜은 200개 까지만 담으실 수 있습니다.", `600` 이미 찜
- 성공하면 GA4 `add_to_wishlist`, Amplitude, 추천 엔진(Recobell)에 'like' 전송
- 브랜드 찜은 별도(`regBrndWishLst`, 결과에 `brndCnt`)
### 새 상품 상세 (https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A000000239660)
- Next.js App Router(`cf-static.oliveyoung.co.kr/lavender/.../_next`, `__next_f`), CSS Modules, `aria-pressed` 하트 버튼
- API: `POST discovery/api/v1/wished-products/registration/{goodsNo}` / `.../deregistration/{goodsNo}` (ky 모양 HTTP 클라이언트, zod 스키마)
- TanStack Query `useMutation`: `mutationFn`에서 먼저 `setState(true)` 후 호출(낙관적). 응답 코드 `200` 성공, `3000` 로그인 필요 → 되돌리고 로그인 페이지로, `3004` 이미 찜 → 성공처럼 둠
- 성공하면 분석 이벤트를 한 번에 여러 곳(Amplitude 형식 이벤트, GTM `add_to_wishlist`, AppsFlyer, 앱이면 Firebase, 추천 curation)
- 비로그인으로 하트: 바로 `store/login/loginForm.do?redirectUrl=<상품 주소>`로 이동
