# 올리브영: 공개 자료 (2026-12-08, 서브에이전트 조사)

oliveyoung.tech 사이트맵 글 210개 본문에서 '좋아요·찜·관심상품·위시·wish' 검색. 찜 서버 구현 글은 없음.

## 찜 관련
- 기획전 상품카드: 좋아요·장바구니 통신을 카드에 두고 react-query `mutate`로 보냄, 실패하면 Recoil 상태로 토스트. 기획전을 JSP → Next.js로: https://oliveyoung.tech/2024-11-01/planshop-renewal/
- 인마이백(React Native, 별도 앱): 상세에서 바꾼 좋아요를 목록에 API 재호출 없이 Redux로 반영: https://oliveyoung.tech/2021-01-05/Why-Alldev-develop-ReactNative/
- 재입고 알림 기능 언급만: https://oliveyoung.tech/2025-08-01/logistics-system/

## 세일 트래픽 대응 사례 (찜 아님)
- 쿠폰 발급 수량을 Redis 먼저, 없으면 DB: https://oliveyoung.tech/2022-09-28/Oliveyoung-Coupon-Count-Moving-Redis/
- 선착순 쿠폰 Redis + 메시지 큐 비동기: https://oliveyoung.tech/2025-12-15/fcfs-coupon/
- 품절: CDC → MSK(Kafka) → Kafka Streams → OpenSearch: https://oliveyoung.tech/2025-12-15/kafka-streams-for-out-of-stock/
- Caffeine 로컬 + ElastiCache 2단 캐시: https://oliveyoung.tech/2024-12-10/present-promotion-multi-layer-cache/

## 스택
- 하이브리드 앱(많은 화면이 WebView): https://oliveyoung.tech/2025-11-06/swiftui-developer-mode/
- Next.js를 ECS standalone + CloudFront로: https://oliveyoung.tech/2024-06-16/next-cdn-standalone/
- 마이크로프론트엔드: https://oliveyoung.tech/2025-07-22/what-is-MFE-part1/
- Java/Spring + Kotlin: https://oliveyoung.tech/2024-12-08/kotlin-advantages/
- 레거시(Spring 4.x, Maven)와 새 구조는 Kafka로 통신: https://oliveyoung.tech/2026-02-23/from-legacy-to-modern-architecture-journey/
- Oracle(OCI) + Aurora, Debezium MSK Connect CDC: https://oliveyoung.tech/2024-03-11/msk-cdc-debezium/

## 확인 못 함
찜 수 집계·저장 DB, 찜 비동기 처리, 세일 때 찜 트래픽 대응, 찜 알림 연결
