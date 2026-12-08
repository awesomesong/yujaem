# 지그재그: 공개 자료·JS 번들 (2026-12-08, 서브에이전트 조사)

## 찜 API (zigzag.kr JS 번들: `_app-*.js`, `pages/picks-*.js` 등)
- GraphQL. 추가 `mutation SaveWebUmdProduct(product_ids, folder_id, folder_name) { saveUmdProduct }`, 해제 `RemoveUmdSavedProduct(product_info)`, 찜 여부 `query GetSavedProductIdList(id_list) { saved_product_id_list { catalog_product_id_list } }`, 목록 `ux_saved_product_list_v2(filter:{folder_id, category_id}, page_range:{end_cursor})`(커서), 폴더 `umd_saved_product_folder_list`
- 낙관적 표시: 상품 ID 키 전역 스토어(Zustand 추정)를 먼저 바꾸고 호출, 실패하면 되돌리고 토스트 "찜하기에 실패했습니다. 잠시 후에 다시 시도해주세요." 성공 토스트 "찜한 상품에 추가했어요" / "찜한 상품에서 삭제했어요"
- 찜 여부 묶음 조회: 화면에 보이는 카드 ID를 160ms 디바운스, 최대 100개씩, 스크롤이 바뀌면 AbortController로 이전 요청 취소. 목록 응답에 `is_saved_product`가 있으면 생략
- 비로그인: 서버 `NOT_LOGGED_IN` → 되돌리고 `/auth/login?redirect=`
- 앱 웹뷰: 네이티브 브리지(`window.webkit.messageHandlers.zigzag`, `window.zigzag`)로 `sp`/`rsp`, 결과 콜백 `onSavedProductStatus`. 스토어 즐겨찾기 `abk`/`rbk`
- 분석: Airbridge `addToWishlist`, Braze `web_save_product`
- `/picks` 화면: 하단 탭 '찜', 폴더 탭('기본 폴더' + 사용자 폴더), 카테고리 필터, 빈 화면 "찜한 상품이 없어요 / 하트를 눌러 마음에 드는 상품을 찜해보세요.", 카드에 `sales_status`·`discount_rate`·`final_price`
- 웹 번들에 찜 수 필드 없음

## 공식 글
- 상품은 '찜', 스토어는 '즐겨찾기': https://apps.apple.com/KR/app/id976131101
- 디자인 시스템 `ProductCard.ThumbnailLikeButton`, 찜 로직을 '서비스 컴포넌트' 층에: https://devblog.kakaostyle.com/ko/2024-12-13-1-rebuilding-frontend-design-system/
- 웹뷰 사이 좋아요 상태를 BroadcastChannel로 맞춤(에픽 게시물 사례): https://devblog.kakaostyle.com/ko/2022-10-12-1-sync-data-between-activities/
- 스택(개발팀 소개): 프론트 TypeScript·React·Next.js·Jotai·React Query / 백엔드 Node(TypeScript·NestJS·GraphQL) + Kotlin Spring(GraphQL DGS) / AWS·Kubernetes·Kafka·MongoDB·Couchbase·ElasticSearch: https://devblog.kakaostyle.com/ko/2018-01-23-1-zigzag-devteam-is/
- Thrift → GraphQL, 앱·웹 모두 Apollo 코드 생성: https://devblog.kakaostyle.com/ko/2019-05-22-1-croquis-stack-graphql/
- Redis를 캐시 어댑터로(Kotlin/Spring 헥사고날 예시): https://devblog.kakaostyle.com/ko/2025-03-21-1-domain-driven-hexagonal-architecture-by-example/

## 확인 못 함
찜 저장 DB, 찜 수 집계, 할인·품절 알림, 폴더 만들기 흐름, 앱 네이티브 처리
