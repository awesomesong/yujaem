# 결제 준비: Paddle 계정·심사·세금 (사람이 할 일)

코드는 [payments.md](payments.md). 여기 항목은 창업자가 직접 한다(CLAUDE.md: 실결제 키·외부 발송은 사람). 2026-12-02 조사 기준.

## 순서
1. 개인사업자 등록(업종: 응용 소프트웨어 개발·공급 등). 세무사에게 아래 '세금' 확인
2. Paddle **샌드박스** 가입(sandbox-login.paddle.com) → 개발은 전부 여기서. 도메인 심사 없음
3. 사이트 준비(아래 '도메인 심사') → 실계정 가입 → 사업자 인증 → 도메인 심사 신청
4. 정산 계좌 등록(Paddle > Business account > Payouts)
5. 실계정 키 발급 → Vercel 환경 변수 입력 → 출시 전 점검표

## 확인된 것 / 확인 못 한 것
| 항목 | 상태 | 근거 |
|---|---|---|
| 한국 사업자는 Stripe 직접 가입 불가 | 커뮤니티 보고 일관 | Indie Hackers, Shopify 커뮤니티 |
| Paddle 수수료 5% + $0.50 | 확인 | paddle.com/pricing |
| Paddle이 한국 판매자를 받는가 | **가입 때 확인** | 지원 불가 국가 목록 앞부분에 한국 없음. 공식 판매자 국가 목록은 못 찾음 |
| Polar 한국 원화 계좌 정산 | 확인(예비안) | polar.sh/docs/merchant-of-record/supported-countries |

## 도메인 심사 (실계정만)
- 공개 페이지: 이용약관, 개인정보처리방침, **환불 정책**, 연락 이메일
- 사이트에 보이는 가격이 Paddle 카탈로그와 같을 것(가격은 monetization.md)
- 체크아웃을 여는 모든 도메인·서브도메인 승인 필요
- 반려 1순위 사유: 판매 상품이 이용 정책(AUP)에 안 맞음
- **AI 상품 주의**: Paddle은 생성형 AI를 더 엄격히 심사하고, 실존 인물 목소리 흉내·딥페이크를 금지한다. 신청서에 "오리지널 캐릭터, 기성 TTS 음성(실존 인물 복제 아님), 연애·성적 콘텐츠 없음, 18+ 한국어 학습"을 명시. 데모 영상 요구 사례가 있으니 1장 플레이 영상 준비(제3자 보고)
- 약관에 AI 이용 규칙(금지 사용, 사용자 입력 책임)과 AI 고지(safety.md)를 넣는다

## 세금 (세무사 확인 필수)
- Paddle이 판매자라 해외 고객 부가세·판매세는 Paddle이 낸다
- 국내 부가세 **영세율은 원화 정산이면 어렵다**는 사례가 있다. 정산을 **달러로 외화 계좌**에 받는 쪽으로 준비하고, 세무서 사전답변으로 확인
- 종합소득세 수입금액을 정산액(수수료 차감 후)으로 볼지 결제 총액으로 볼지도 함께 확인

## 출시 전 점검표 (Paddle `paddle-onboarding` 스킬 기준)
- [ ] 사업자 인증 `completed`
- [ ] 판매 도메인 전부 `approved`
- [ ] 활성 상품 3개(라이트·스탠다드·프로) + 가격 6개(월·연), 실계정 `pri_…`로 환경 변수 교체
- [ ] 기본 결제 링크(default payment link)가 승인 도메인, localhost 아님
- [ ] 웹훅 대상이 공개 URL(터널 아님), 실계정 비밀키 입력
- [ ] 클라이언트 토큰 `live_…`, Paddle.js 환경 `production`
- [ ] 정산 통화·계좌 설정, 결제 실패 재청구(Retain) 설정 여부 결정
- [ ] 실계정에서 소액 실결제 1건 → 월 메시지 분량 열림 → 포털에서 해지 → 환불까지 직접 확인

## 출처
- Paddle 지원 국가: https://www.paddle.com/help/start/account-verification/which-countries-are-supported-by-paddle
- Paddle 판매 금지: https://www.paddle.com/help/start/account-verification/what-am-i-not-allowed-to-sell-on-paddle , AUP https://paddle.com/support/aup/
- AI 앱 결제 제한 비교: https://freemius.com/blog/payment-platform-restrictions-ai-apps/
- Polar 정산 국가: https://polar.sh/docs/merchant-of-record/supported-countries , 계좌 조건 https://polar.sh/docs/finance/accounts
- 영세율 쟁점: https://www.findsemusa.com/service/consult/consultView.do?qidx=35925 , https://taxdelight.co.kr/blog/14551/
- Paddle 공식 스킬 색인: https://developer.paddle.com/.well-known/skills/index.json
