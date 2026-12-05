# 결제 구현: 우리 프로젝트에만 해당하는 규칙

일반적인 Paddle 사용법(SDK 호출, 환경 변수, 웹훅 서명 검증, 테스트 카드, 시뮬레이터)은 이 문서에 쓰지 않는다. Paddle 공식 Claude Code 플러그인의 스킬(`paddle-checkout-web`, `paddle-webhooks`, `paddle-subscription-sync`, `paddle-customer-portal`, `paddle-sandbox-testing`)을 따른다. 가격은 monetization.md, 계정·심사·세금은 payments-setup.md.

## 월 분량을 주는 규칙 (스펙 수용 조건 13·14)
- 무료 120개 뒤의 대화는 **웹훅으로 DB에 기록된 구독 상태로만** 연다. 체크아웃 완료 이벤트나 성공 URL로 열지 않는다
- 성공 화면은 구독 행이 생길 때까지 "준비 중"을 보여 준다
- 권한 판정은 함수 하나(`hasActiveSubscription(userId)`)에서만 한다

| 구독 상태 | 월 메시지 분량 | 화면 |
|---|---|---|
| active, trialing | 쓸 수 있음 | |
| past_due | 쓸 수 있음 | 카드 갱신 배너(포털 링크) |
| paused, canceled | 쓸 수 없음 | 다시 구독 버튼 |
- 기간 끝 해지 예약(`scheduled_change.action = cancel`)은 상태가 `canceled`로 바뀔 때까지 막지 않는다

## 메시지 묶음 (구독자만)
- 묶음은 결제 주기가 없는 일회성 가격으로 판다. 일회성 가격은 구독 시스템을 거치지 않고 `transaction.completed` 웹훅으로 지급한다(Paddle digital products 문서). 구독에 붙여 저장된 결제 수단으로 청구하는 one-time charge API도 있어, 둘 중 무엇을 쓸지는 구현 첫날 정한다(Paddle subscription charge API)
- 묶음 지급도 웹훅으로 기록된 거래로만 하고, 구매 시각에서 12개월 뒤 만료일을 함께 저장한다

## 사용자 연결
체크아웃에 앱 사용자 id를 custom data로 넘기고 웹훅에서 구독 행의 `user_id`로 저장한다. 필드 표기는 공식 스킬 예시끼리 달랐으니 구현 첫날 Paddle.js 문서로 확인.

## 공급사 교체
결제는 `PaymentProvider` 인터페이스 뒤에 둔다: `checkoutConfig(user, plan)` · `parseWebhook(rawBody, headers)` · `portalUrl(user)`. 구현은 Paddle과 Fake 둘. 화면 코드에서 Paddle SDK를 직접 부르지 않는다. Polar는 Paddle이 반려될 때만 추가.

## 점검 (스펙 "만드는 순서" 조각 2)
- 단위: 상태별 권한 판정, 같은 웹훅 두 번(`event_id`로 거름), `updated`가 `created`보다 먼저 옴(`occurred_at`으로 최신만 반영), 서명 틀림 → 거부, 5초 안에 200 응답(무거운 처리는 뒤로)
- 시뮬레이터: Paddle 웹훅 시뮬레이터로 서명 붙은 구독 시나리오를 보내 위 단위 결과와 같은지
- 샌드박스: 테스트 결제 → 월 메시지 분량 열림, 묶음 테스트 결제 → 충전, 갱신 실패 카드 → past_due 배너, 포털 해지 예약 → 기간 끝까지 열림

## 도구 사용
Paddle 플러그인의 **샌드박스 MCP만** 연결한다. 실계정 MCP는 실제 상품·구독을 바꿀 수 있어 연결하지 않는다(실결제는 사람이 직접).
