# yujaem: 웹 고객센터 '운영자 연결' → 운영자 010 휴대폰에 진짜 전화 울리기

확인 날짜: 따로 적지 않은 링크는 모두 **2026-12-19**에 열어 확인했다. 저장소 파일은 만들거나 고치지 않았다. 실제 가입·결제·통화 시험은 하지 않았다. 지난 조사(`voice-claude-224544.md`, `voice-codex-224600.screen.txt`)에서 가져온 내용은 "(지난 조사)"로 표시했다.

## 한 줄 결론
- **개인(사업자 없이)으로 바로 되는 가장 현실적인 길은 KAT Cloud(한국AI통신) 개인 플랜(월 5,000원+VAT)이다.** 070 번호가 바로 나오고, 공개 API에 **"스트림 발신 걸기"**(`POST /group/{groupId}/media-stream/calls`)가 있다. 운영자 010으로 전화를 걸고, 운영자가 받으면 그 통화 음성을 **우리 서버의 WebSocket(G.711 8kHz)** 으로 넘겨준다. 우리 중계 서버가 이 소켓과 방문자 브라우저 마이크 소켓을 이으면 **방문자 ↔ 운영자 휴대폰 실시간 통화**가 된다. 운영자 화면에는 **국내 070 번호**가 뜬다.
- **"문의 왔다" 전화 알림만** 원하면 KAT의 **AI 발신**(분당 통화료+AI 요금, 첫 마디 AI 고지 강제) 또는 **솔라피 음성메시지**(200원 + 4원/초, VAT 별도)로 된다. 솔라피의 허용 IP 의무는 공지상 **문자 발송 권한 키**에만 걸린다.
- Twilio Voice JS SDK(브라우저→한국 휴대폰 $0.0524/분)도 기술적으로 가장 성숙하지만, 운영자 화면에 해외 번호(+E.164)가 뜨고 국외발신 안내가 붙을 수 있으며 음성이 미국으로 간다.
- **Vercel만으로는 중계 서버를 두기 어렵다.** Vercel WebSocket은 함수 최대 실행 시간(Hobby 300초, Pro 800초)에 끊기고, 두 소켓(브라우저·KAT)이 같은 인스턴스에 있어야 잇기 쉽다. 작은 상시 서버(국내 리전 권장)가 하나 필요하다.

---

## 1. 브라우저 방문자 ↔ 운영자 휴대폰(일반 전화망) 연결

| 구성 | 개인 가입 | 한국 휴대폰 발신 요금 | 운영자 화면 발신번호 | 브라우저 쪽 방식 | 근거 |
|---|---|---|---|---|---|
| **KAT Cloud 스트림 발신 + 우리 중계 서버** | 가능. "사업자가 없는 개인도 본인 명의 번호(일반전화 · 대표번호)는 신청할 수 있습니다." 개인 플랜 5,000원/월, 070 1개, 발신 70분 포함 | 발신 **30원/분**(월 1만 분까지, 1분 올림). 스트림 통화는 "통화료만 붙고 AI 에이전트 분 요금은 붙지 않습니다" | `from`은 "그룹의 KAT 번호(070) 또는 그 번호에 붙인 발신 표시번호" → **국내 070** | KAT는 WebRTC 없음. 우리 서버가 브라우저 오디오(WebSocket 또는 WebRTC)를 받아 μ-law 8kHz로 바꿔 KAT 소켓에 넣음 | https://katcloud.kr/pricing , https://katcloud.kr/faq , https://katcloud.kr/openapi.json , https://katcloud.kr/docs/api |
| **Twilio Voice JavaScript SDK** | 체험 가입은 이메일·개인 휴대폰 인증. 체험은 "verified 번호"에만 걸 수 있음(운영자 본인 010이면 해당). 업그레이드는 결제수단 필요. 개인이 업그레이드 가능한지 공식 문구는 **확인 못 함** | 한국 휴대폰 **$0.0524/분**, 브라우저 구간 $0.0040/분 | `<Dial callerId>`는 "any incoming phone number you have purchased from Twilio" 또는 "any phone number you have verified with Twilio". 한국행 국제 발신 CLI는 "+E.164" | `@twilio/voice-sdk`의 `Twilio.Device` + TwiML App + Access Token. 브라우저가 WebRTC로 바로 붙음 | https://www.twilio.com/en-us/voice/pricing/kr , https://www.twilio.com/docs/voice/twiml/dial , https://www.twilio.com/en-us/guidelines/kr/south-korea-voice-guidelines---twilio , https://www.twilio.com/docs/voice/sdks/javascript , https://www.twilio.com/docs/usage/trials |
| Telnyx / Vonage WebRTC | 이번에 공식 페이지를 열지 않음 → **확인 못 함**. 지난 조사: Telnyx 한국 번호는 사업자 요건 | **확인 못 함** | Vonage 지원문서(제3자 요약): 해외발 한국 착신은 "international telephony carrier's prefix"가 붙어 보임 | — | https://api.support.vonage.com/hc/en-us/articles/360015260932-South-Korea-Voice-Features-and-Restrictions (검색 요약만, 본문 미확인) |
| 국내 기타(NHN Cloud 등) | NHN Cloud 음성 발신 API 문서 **찾지 못함** | — | — | — | https://docs.nhncloud.com/en/AI%20Service/Text%20to%20Speech/en/overview/ (TTS만) |

### KAT 스트림 발신 세부 (openapi.json에서 직접 확인)
- 필수: `from`, `to`, `streamUrl`. 설명: "상대가 받으면 streamUrl(wss)로 WebSocket 을 열어 통화 음성을 G.711 μ-law 8kHz 로 주고받는다. 접수만 하고 202 를 돌려준다."
- `streamUrl`은 `wss://`만, 공인 IP로 풀려야 함. **KAT가 클라이언트로 우리 서버에 접속**한다. `timeLimit` 10~14400초(기본 3600). 코덱 PCMU/PCMA.
- 메시지: KAT→우리 `connected`·`start`·`media`(20ms마다 160바이트)·`stop`, 우리→KAT `media`·`clear`·`mark`. "소켓을 닫으면 전화가 끊깁니다."
- 동시 통화 개인 10회선. 상태는 `media_stream.call.*` 웹훅 또는 `GET /calls/{callId}`.
- 주의: 문서에 "미디어 스트림 통화에서는 멘트가 끝날 때까지(최대 25초) 통화 음성이 내 서버로 가지 않습니다"가 있다(통화 시작 안내 멘트를 켜 둔 경우로 보임). 안내 멘트를 끄면 바로 이어지는지는 **확인 못 함**(시험 필요).
- 받는 쪽에서 운영자가 **안 받으면** 요금 0원인지: AI 발신은 "받지 않은 통화는 0원"으로 명시. 스트림 발신은 "AI 발신과 같습니다"(체험·국내 번호 규칙)라고만 적혀 있어 요금까지 같은지는 **확인 못 함**.
- KAT 실제 시험 기록 페이지에 "미디어 스트림 → SDK MediaStreamServer → Gemini Live … 성공"(SDK 0.5.0, 2026-12-04 공개 무렵)은 있으나, **휴대폰으로 거는 스트림 발신**의 시험·지연 수치는 없다. https://katcloud.kr/docs/tests
- 공식 SDK: https://github.com/katcloud-kr/kat-sdk (Node SDK `@katcloud/sdk`, 예제 `echo-server.mjs`, `realtime-agent.mjs`, `pbx-trunk.mjs`, `livekit-sip.mjs`; 마지막 push 2026-12-17, ★0 — 회사 공식이지만 사용 사례는 적음)

## 2. 통화 연결 없이 "전화로 알림"만

| 서비스 | 개인 가능 | 건당 비용(1분 이내 알림 기준) | 고정 IP | 받는 사람이 듣는 것 | 근거 |
|---|---|---|---|---|---|
| **KAT AI 발신** `POST /group/{groupId}/ai-outbound/calls` | 가능(개인 플랜) | 발신 30원 + 음성 모델 분당 10~170원(예시 30원). 받지 않으면 0원. 1분 올림 | 없음. API 키 허용 IP는 "비우면 모든 IP"(국외 IP 문자만 제한) | AI 상담원이 말함. "거는 전화 에이전트는 첫 마디에서 회사 이름과 AI 에이전트라는 사실을 먼저 밝힙니다 … 바꿀 수 없습니다" | https://katcloud.kr/docs/api , https://katcloud.kr/openapi.json |
| KAT 스트림 발신을 알림용으로 | 가능 | 30원(1분) | 없음 | 우리 서버가 미리 만든 음성(TTS)을 `media`로 재생 → 받는 즉시 브라우저와 잇는 것으로 확장 가능 | 위와 같음 |
| **솔라피 음성메시지**(`type: VOICE`) | 개인 계정 가능("개인 또는 사업자 계정 중 상황에 맞게 선택"). 단 `from`은 사전 등록 번호, **`to`와 같을 수 없음** → 운영자 본인 010으로 본인에게 걸 수 없음, 다른 등록 번호 필요 | **200원 + 통화 시간 × 4원/초**(VAT 별도) → 30초면 320원 | 허용 IP 의무는 "API Key 와 API 토큰에 **문자 메시지 발송 권한**을 부여하려면 허용 IP 를 반드시 1개 이상 등록"(2026-11-11 시행). 음성 언급 없음. 국외 IP 차단 공지는 "음성, 팩스는 국외 IP에서도 발송할 수 있습니다" | TTS 본문 최대 980바이트, 머리말·맺음말 각 135자, 0번 상담원 연결(`counselorNumber`) 가능 | https://solapi.com/developers/api/messages-voice , https://solapi.com/pricing , https://solapi.com/notices/20261109-230704 , https://solapi.com/notices/post-a5fh2t , https://solapi.com/guides/start |
| Twilio `<Say>` 발신 | 위 1장과 같음 | $0.0524/분 + 번호 월 요금(**확인 못 함**) | 없음 | 한국어 TTS 음성 지원 여부는 이번에 **확인 못 함** | https://www.twilio.com/en-us/voice/pricing/kr |
| NHN Cloud | 음성 발신 API **찾지 못함** | — | — | — | 위 1장 |

- "솔라피는 2026-11-11부터 허용 IP 필수"는 **문자 발송 권한이 있는 키**에 대한 것으로 확인했다. 음성 전용 키에도 적용되는지는 공지에 언급이 없어 **확인 못 함**(고객센터 문의 필요). Vercel은 고정 IP가 기본이 아니므로(Static IPs는 별도 기능) 솔라피 문자까지 쓸 생각이면 이 점이 걸린다.

## 3. 가입 최소화 / 오픈소스 (Asterisk·FreeSWITCH·LiveKit + 070 SIP)

| 항목 | 내용 | 근거 |
|---|---|---|
| 개인에게 SIP 회선을 주는 국내 070 | **KAT Cloud**: "SIP 직접 연결은 모든 플랜에서 무료". 아웃바운드 트렁크 "「허용 IP」에는 내 PBX의 공인 IP(또는 CIDR)" → **PBX에 고정 공인 IP 필요**. 공식 예제에 LiveKit·Asterisk·FreeSWITCH 트렁크 연결(`examples/pbx`) | https://katcloud.kr/faq , https://github.com/katcloud-kr/kat-sdk |
| 통신사 070(KT·LG U+·SKB) | 개인에게 외부 SIP 계정을 바로 주는지 **확인 못 함**. 크몽 판매자는 "SBC 중계" 1년 190,000원 상품을 팔며 070 기본료는 통신사 별도 청구라고 적음(업체 주장) | https://kmong.com/gig/887450 , https://kmong.com/gig/842663 |
| 브라우저 ↔ PBX | Asterisk/FreeSWITCH가 WebRTC(SIP over WSS)를 받고, KAT 트렁크로 010에 발신하는 구성. Asterisk·FreeSWITCH의 WebRTC 설정 문서는 이번에 열지 않음 → 세부 **확인 못 함** | — |
| 필요한 서버·월 비용 | 고정 공인 IP가 있는 작은 VM 1대. 예: Fly.io `shared-cpu-1x` 256MB "$2.19/month"(iad·ewr 기준, 서울·도쿄 가격과 고정 IP 요금은 **확인 못 함**). 국내 클라우드 요금은 **확인 못 함** | https://docs.fly.io/about/pricing |
| 판단 | 같은 KAT 회선을 쓰면 **스트림 발신(1장)이 PBX 없이 같은 결과**를 낸다. PBX는 SIP·RTP·NAT·고정 IP 운영 부담이 커서 1인 운영에는 과하다. "가입 최소화"는 KAT 1곳 가입으로 이미 충족 | — |

## 4. 실제 전화는 아니지만 전화처럼 울리는 대안 (참고)

| 방식 | 네이티브 앱 개발 | 내용 | 근거 |
|---|---|---|---|
| **Pushover Emergency(priority=2)** | 불필요(Pushover 앱, 플랫폼별 $4.99 일회, 30일 무료) | "repeated until the notification is acknowledged". `retry` 최소 30초, `expire` 최대 10800초, 최대 50회. 무음·방해금지 우회는 문서상 **확인 못 함** | https://pushover.net/api#priority , https://pushover.net/pricing |
| ntfy priority 5 | 불필요(ntfy 앱) | "Really long vibration bursts, default notification sound with a pop-over notification". 방해금지 우회 **확인 못 함** | https://docs.ntfy.sh/publish/#message-priority |
| Telegram 봇 | 불필요 | 일반 메시지 알림. 이번에 문서 열지 않음 | — |
| Android 전체화면 수신 화면 | 필요 | Android 14부터 `USE_FULL_SCREEN_INTENT`는 "limited to those that provide calling and alarms only" | https://developer.android.com/about/versions/14/behavior-changes-14 |
| iOS CallKit + PushKit | 필요 | VoIP 푸시를 받으면 CallKit에 통화를 보고해야 한다는 규칙의 Apple 원문은 이번에 본문을 못 읽어 **확인 못 함** | https://developer.apple.com/documentation/pushkit/pkpushregistrydelegate/pushregistry(_:didreceiveincomingpushwith:for:completion:) |

## 5. 법규 요점

| 쟁점 | 내용 | 근거 |
|---|---|---|
| 발신번호 변작 금지 (전기통신사업법 제84조의2) | (지난 조사, 조문 원문 확인) 속이거나 위해 목적으로 "송신인의 전화번호를 변작하는 등 거짓으로 표시"하는 것 금지. 통신사는 "국외에서 국내로 발신된 전화에 대한 국외발신 안내" 조치(제3항 제2호) → **해외 CPaaS로 걸면 운영자에게 국외발신 안내가 뜰 수 있음**(실제 표시는 시험 전 **확인 못 함**). 이번에 law.go.kr를 WebFetch로 다시 열었으나 본문이 스크립트로 그려져 읽지 못함 | https://www.law.go.kr/법령/전기통신사업법/제84조의2 |
| 발신번호 등록 (KAT) | 콘솔 「전화번호 › 발신 표시 번호 등록」 + 통신서비스 이용증명원. 자동 확인 실패 시 "영업일 1~2일". **010 휴대폰은 발신번호로 못 씀**: "본인 명의의 휴대폰 번호여도 발신번호로 표시할 수 없습니다." 가입 때 받은 070은 바로 `from`으로 쓸 수 있음 | https://katcloud.kr/faq |
| 발신번호 등록 (솔라피) | `from`은 "사전에 등록된 발신번호만 사용 가능" | https://solapi.com/developers/api/messages-voice |
| 방문자 음성의 국외 이전 (개인정보보호법 제28조의8) | (지난 조사) 처리위탁·보관 시 이전 항목·국가·받는 자를 처리방침에 공개하면 가능. **KAT 경로**: 통신사 구간은 국내. 단 **중계 서버를 해외 리전(예: 도쿄·미국)에 두면 음성이 해외를 거친다** → 국내 리전 권장(판단). **Twilio 경로**: 음성·번호가 미국 사업자로 감 → 처리방침에 적어야 함 | https://www.law.go.kr/법령/개인정보보호법/제28조의8 |
| 통화 연결 전 AI 고지 (AI기본법 제31조) | (지난 조사) 생성형 AI 서비스는 AI 기반임을 "사전에 고지". **웹 대화창 AI 상담**에는 대화 시작 때 고지 필요. **운영자 연결 후 음성 통화**는 사람↔사람이라 그 통화에 AI 고지가 따로 필요하다고 볼 근거는 못 찾음(판단). 알림을 **KAT AI 발신**으로 하면 KAT가 첫 마디 AI 고지를 강제함 | https://www.law.go.kr/법령/인공지능발전과신뢰기반조성등에관한기본법/제31조 , https://katcloud.kr/docs/api |
| 녹음 | 기본은 녹음하지 않는 것이 안전(판단). 녹음하면 연결 전에 방문자에게 알림. 통신비밀보호법 제3조는 "타인간의 대화" 녹음 금지(지난 조사) — 중계 서버 운영자인 우리가 두 사람 통화를 녹음하면 당사자가 아닐 수 있어 **법률 판단 필요(확인 못 함)** | https://www.law.go.kr/법령/통신비밀보호법/제3조 |

## 6. 결론: 추천 구성

### 추천 1 (실시간 통화): KAT Cloud 스트림 발신 + 작은 상시 중계 서버
```
방문자 브라우저(마이크) ──WebSocket(PCM)──▶ 중계 서버(국내 리전, 상시)
                                              │  ① POST /media-stream/calls {from:070, to:운영자010, streamUrl:wss://중계/kat/<세션>}
                                              ▼
                              KAT Cloud ──전화망──▶ 운영자 010 (화면에 070 표시)
                              운영자 수신 → KAT가 wss://중계/kat/<세션> 접속 → 중계가 두 소켓을 이음(μ-law 8k ↔ 브라우저 PCM)
```
- 개인 가능: **예**(본인 명의 070, 카드 결제).
- 장점: 국내 번호 표시, 해외 이전 없음(중계 서버를 국내에 둘 때), 가입 1곳, 저렴.
- 약점: 공식 예제·사용 사례가 적음(SDK ★0), 스트림 발신의 실제 휴대폰 시험·지연은 공개 기록 없음 → **첫 단계에서 직접 시험**. 브라우저 오디오 변환(48kHz→8kHz μ-law, 반향 제거는 브라우저 `getUserMedia` 기본값에 의존)을 직접 짜야 함.
- 운영자가 안 받을 때: 상태 웹훅으로 감지 → 대화창에 "지금은 연결이 어려워요, 글로 남겨 주세요" + Slack(기존) 알림.

### 추천 2 (가장 빨리, 알림만): KAT AI 발신 한 통 + 기존 글 상담
- '운영자 연결' → KAT AI 발신이 운영자 010에 "유잼 AI입니다. 고객센터 연결 요청이 왔습니다" → 운영자가 웹 관리 화면에서 대화 이어받기. 서버는 Vercel API 라우트 하나로 충분(WebSocket 불필요).
- 나중에 추천 1로 키울 때 같은 KAT 계정·070을 그대로 씀.

### 대안: Twilio Voice JS SDK
- 브라우저 WebRTC가 완성돼 있어 구현이 가장 쉽다(GitHub: https://github.com/TwilioDevEd/voice-javascript-sdk-quickstart-node , ★66, 2025-02-12 push. `handler.js`에서 `twiml.dial({ callerId })` 후 `dial.number(To)`).
- 그러나 운영자 화면에 해외 번호, 음성 해외 이전, 개인 업그레이드 가능 여부 미확인.

### 월 비용 (하루 연결 요청 5건, 통화 평균 5분, 30일 → 150건·750분 가정. 대략 계산이며 문서에 넣을 때는 `unit_economics.py`로 다시 계산)

| 항목 | 추천 1 (KAT 실시간) | 추천 2 (KAT 알림만) | Twilio 실시간 |
|---|---|---|---|
| 기본료 | 5,000원 | 5,000원 | 번호 월 요금 **확인 못 함** |
| 통화 | 750분 + 1분 올림 여유 약 75분 = 825분, 포함 70분 제외 755분 × 30원 ≈ 22,650원 | 150건 × 1분: 포함 70분 제외 80분 × 30원 = 2,400원 + AI 150분 × 30원(예시) = 4,500원 | 750분 × ($0.0524 + $0.0040) ≈ $42.3 |
| VAT 10% | ≈ 2,770원 | ≈ 1,190원 | 해외 결제 세금 **확인 못 함** |
| 중계 서버 | 상시 VM 1대 (Fly.io 최소 $2.19 기준 ≈ 3,000원, 국내 리전·고정 IP 요금 **확인 못 함**) | 없음(Vercel) | 토큰 발급용 API만(Vercel) |
| **합계(대략)** | **약 3.3만~3.5만원** | **약 1.3만원** | **약 6만원 + 번호** |

- 통화를 안 받은 건은 AI 발신 0원(명시). 스트림 발신은 **확인 못 함**.

### 구현 순서 (추천 1 기준)
1. 사람: KAT 가입·070 발급·결제수단·API 키(허용 IP는 비움 또는 중계 서버 IP).
2. 콘솔에서 운영자 010으로 **스트림 발신 1통 수동 시험**: 안내 멘트 유무에 따른 지연, 운영자 화면 표시, 안 받을 때 요금·웹훅 확인.
3. 중계 서버(국내 리전 상시): `/browser/<세션>`(브라우저 PCM), `/kat/<세션>`(KAT μ-law) 두 소켓 잇기. KAT SDK `examples/node/echo-server.mjs`를 출발점으로.
4. Vercel API: `POST /api/support/connect` → 세션 만들기 → KAT 스트림 발신 요청. 남용 막기(대화 n턴 이상, 하루 한도, 운영 시간, 같은 방문자 재요청 제한).
5. 상태 웹훅 → 대화창 상태 표시(울리는 중/연결됨/안 받음), 안 받으면 글 남기기 + Slack.
6. 처리방침·대화창 문구: 음성 통화 안내, 녹음 여부, (해외 서버를 쓰면) 국외 이전 항목.
7. CLAUDE.md 규칙대로 KAT는 인터페이스 뒤, 테스트는 가짜 구현, 실제 발신은 L1 계약 점검으로.

### 사람이 직접 할 일
- KAT Cloud 가입·본인인증·결제수단 등록, API 키 발급과 Vercel·중계 서버 환경변수 등록(비밀값은 사람이 넣음).
- 운영자 010 번호 결정, 휴대폰 연락처에 070을 "유잼 고객센터"로 저장.
- 중계 서버 호스팅 가입(국내 리전 여부 결정).
- (알림만 쓸 경우) KAT AI 상담원(발신용) 만들고 멘트 승인.
- 녹음 여부·처리방침 문구 승인. 녹음한다면 법률 확인.

## GitHub 실사례
- https://github.com/TwilioDevEd/voice-javascript-sdk-quickstart-node — 브라우저→전화번호 발신 공식 퀵스타트(★66, push 2025-02-12)
- https://github.com/katcloud-kr/kat-sdk — KAT 공식 SDK·예제(에코 스트림 서버, OpenAI Realtime, PBX 트렁크; ★0, push 2026-12-17)
- https://github.com/twilio/media-streams — Twilio 전화 음성을 WebSocket으로 받는 예제(★127, push 2026-04-20). KAT 스트림과 같은 구조라 중계 서버 설계 참고용

## 확인 못 한 것 모음
KAT 스트림 발신의 무응답 요금·안내 멘트 끄기 가능 여부·실제 지연, Twilio 개인 업그레이드 조건·번호 월 요금·한국어 TTS, Telnyx·Vonage WebRTC 조건, 통신사 070의 개인 SIP 제공, 솔라피 허용 IP가 음성 키에도 걸리는지, Pushover·ntfy 방해금지 우회, iOS PushKit 원문, 중계 서버 국내 리전 요금, 중계자 녹음의 통신비밀보호법 해석, 제84조의2 원문 재확인(이번엔 지난 조사 인용).
