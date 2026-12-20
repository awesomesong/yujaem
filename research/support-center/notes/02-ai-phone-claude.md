# yujaem 고객센터 전화: AI가 먼저 받고, 사람이면 운영자 휴대폰으로 연결

확인 날짜: 따로 적지 않은 링크는 모두 2026-12-19에 열어 확인했다. 법 조문은 국가법령정보센터 본문을 브라우저로 열어 그대로 옮겼다. 저장소 파일은 만들거나 고치지 않았다(브라우저 도구가 저장소에 만든 임시 로그 폴더 `.playwright-mcp/`는 지웠고 `git status` 깨끗함). 지난 조사(`cs-claude-222758.md`: 웹 문의 창구·Slack 알림)는 반복하지 않는다.

## 한 줄 결론
- **한국에서 걸 수 있는 번호가 가장 큰 걸림돌이다.** 해외 CPaaS(Twilio·Telnyx)의 한국 유선·전국·수신자부담 번호는 **사업자등록증 + 한국 주소 + 사업자등록번호(KR-BRN)** 가 있어야 받는다. 개인은 받을 수 없다.
- **AI 음성 쪽은 이미 다 된다.** Vapi·Retell·ElevenLabs·OpenAI Realtime(SIP)·LiveKit 모두 "전화번호로 넘기기"가 있고, 한국어 STT·TTS 공급자도 있다.
- **"거는 쪽이 AI인지"를 확실히 가르는 기술은 없다.** 다만 Google(Gemini)은 통화 첫마디에 AI라고 밝히고, 지금은 **미국 사업자에게만** 건다. 한국 번호로 AI 전화가 오는 일은 당분간 드물다. 그래서 **"언제든 '상담원'이라고 말하면 연결"** 을 기본으로 두고, AI 판별은 보조로 쓴다.
- **AI라는 사실은 첫 인사에서 알려야 한다**(AI기본법 제31조 제1항, 위반 시 3천만원 이하 과태료).

---

## 1. 한국에서 걸 수 있는 번호를 어디서 받나

| 방법 | 받을 수 있는 사람·서류 | AI 플랫폼 연결 | 근거 |
|---|---|---|---|
| **Twilio 한국 번호** | 유선(+822)·전국·수신자부담(+8280): **사업자만**. 사업자등록증, 한국 주소(사서함 안 됨), KR-BRN, SK 기업서비스 신청서, 법인인감증명서 또는 대표자 신분증. 휴대폰 번호: 개인도 신분증·여권으로 가능 | Vapi·Retell·ElevenLabs가 Twilio 번호를 바로 가져다 씀 | https://www.twilio.com/en-us/guidelines/kr/regulatory — "unable to provide Resellers and ISVs with South Korea Local numbers" (우리는 직접 쓰는 사업자라 해당 없음) |
| Twilio 한국 휴대폰 번호 | 개인 가능 | **음성 수신 가능 여부는 확인 못 함**(규정 페이지에 번호별 음성·문자 기능 표시 없음) | 위 링크 |
| **Telnyx 한국 번호** | 유선: 서울 주소 사업자만. 전국·수신자부담: 사업자 신원 확인. 유선 월 $6부터 | Vapi(Telnyx 전송비 $0.0055/분), Retell, ElevenLabs가 지원 | https://support.telnyx.com/en/articles/5467053-south-korea-did-requirements , https://telnyx.com/phone-numbers/south-korea |
| **국내 통신사 070 인터넷전화** | 통신사 가입(사업자 명의) | 통신사가 일반 고객에게 SIP 계정을 바로 주는지는 **확인 못 함**. 외주 업체 사례는 "통신사 직접 연동이 어렵고 중간 장비(SBC)가 필요"하다고 적음(업체 주장) | https://kmong.com/gig/842663 , https://kmong.com/gig/887450 |
| 국내 전국대표번호(15xx·16xx) | 통신사 기업 상품. LG U+는 "사장님 휴대전화로 연결"하는 착신전환을 제공 | SIP 연결 조건·월 기본료는 **확인 못 함** | https://www.lguplus.com/biz/all/telecom/lines/domestic/B000000024 |
| 통신사 AI 전화 상품(KT AI통화비서, LG U+ AI비즈콜) | 매장·사무실 전화 가입자 | **우리 피드·FAQ를 붙일 API가 없음**(KT: 영업시간 안내·메모·착신전환, LG U+: 통화 요약·착신전환). 원하는 동작에 안 맞음 | https://product.kt.com/static/prodetail/1453/mobile/itemForte/html/forte_20230703113812.html (2023년 자료), https://www.lguplus.com/biz/all/telecom/lines/biz-call/B000000130 — "회사의 유선전화는 LG유플러스 인터넷전화(고급형 센트릭스 또는 DCS)여야 가입이 가능합니다" |

- 050 번호: 이번 조사에서 공식 자료를 찾지 못함(**확인 못 함**).
- NHN Cloud 등 국내 클라우드의 음성 API: 공식 자료를 찾지 못함(**확인 못 함**).
- 국내 번호를 해외 AI 플랫폼에 잇는 일반 구조: 통신사 SIP 트렁크 → SBC → 플랫폼 SIP 주소. ElevenLabs는 "SIP 트렁크 정보(SIP URI, 인증 정보)를 등록하고 에이전트나 번호에 트렁크를 할당"하는 순서를 설명한다: https://elevenlabs.io/ko/agents/integrations/sip-trunking

## 2. AI 음성 에이전트 플랫폼 비교

| 플랫폼 | 분당 비용(공식) | 한국어 | 사람 휴대폰으로 넘기기 | 자체 번호·SIP | 근거 |
|---|---|---|---|---|---|
| **Vapi** | 호스팅 $0.05 + STT·LLM·TTS 따로. 1,000분 예시 합계 $82–129 | 공급자(Deepgram·ElevenLabs 등)에 따름 | `transferCall` 도구. 기본은 바로 넘기기(blind). **요약을 말해 주고 넘기기(warm)는 Twilio 번호에서만** | Twilio·Telnyx·Vonage·SIP 트렁크 | https://vapi.ai/pricing , https://docs.vapi.ai/tools/transfer-call , https://docs.vapi.ai/tools/transfer-call/warm-transfer — "These five warm-transfer modes are supported on Twilio calls." |
| **Retell AI** | 음성 $0.055 + LLM(Tell-1) $0.035 + 미국 전화 $0.015 = $0.105. SIP 연결은 전화비 없음 | **ko-KR: TTS 7곳, STT 4곳(Deepgram·Azure·Soniox·AssemblyAI)** | 바로 넘기기(SIP REFER) / 기다렸다 넘기기 / AI가 먼저 운영자에게 설명하고 넘기기. 울림 시간·시간 초과 시 동작 설정 | Retell 번호, 가져온 번호, SIP | https://www.retellai.com/pricing , https://docs.retellai.com/build/language-support , https://docs.retellai.com/build/single-multi-prompt/transfer-call |
| **ElevenLabs Agents** | $0.08/분 + LLM 토큰 | TTS Flash v2.5·Multilingual v2에 한국어 있음 | `transfer_to_number`: 회의 방식(기본) 또는 SIP REFER. Twilio에서 요약 후 넘기기 | Twilio, SIP 트렁크 | https://elevenlabs.io/pricing/api , https://elevenlabs.io/docs/overview/capabilities/text-to-speech , https://elevenlabs.io/docs/agents-platform/customization/tools/system-tools/transfer-to-human |
| **OpenAI Realtime (SIP)** | 이번에 요금 페이지는 안 봄(**확인 못 함**) | 모델이 한국어 음성을 다루나 공식 문구는 **확인 못 함** | `POST /v1/realtime/calls/{call_id}/refer` 에 `tel:+82...` | SIP 트렁크를 `sip:$PROJECT_ID@sip.api.openai.com;transport=tls`로. 들어오는 전화는 웹훅 `realtime.call.incoming` | https://developers.openai.com/api/docs/guides/realtime-sip — "OpenAI returns 200 OK once the REFER is relayed to your SIP provider." (같은 페이지에 새 GPT-Live SIP 흐름도 있어, 만들 때 어느 API인지 확인) |
| **Twilio ConversationRelay** | $0.07/분 + 일반 음성 요금, LLM은 직접 | STT는 Google·Deepgram. Google STT 자체는 ko-KR 지원. **Twilio 문서에서 ko-KR 명시는 확인 못 함** | `<Connect action>`으로 세션 끝난 뒤 TwiML `<Dial>` | Twilio 번호 | https://twilio.com/en-us/products/conversational-ai/pricing , https://www.twilio.com/docs/voice/twiml/connect/conversationrelay , https://docs.cloud.google.com/speech-to-text/v2/docs/speech-to-text-supported-languages?hl=ko |
| **LiveKit Agents** | 오픈소스 + 자체 서버·클라우드 | 공급자에 따름 | 바로 넘기기(SIP REFER), 기다렸다 넘기기 지원 | **LiveKit 전화번호는 미국만**. 한국 번호는 SIP 트렁크로 | https://docs.livekit.io/agents/start/telephony/ — "local and toll-free numbers in the United States" |

- **응답 지연**: 공식 측정치를 비교한 자료를 찾지 못함(**확인 못 함**). 업체 홍보 수치는 옮기지 않았다. 실제 한국 번호로 시험 통화해서 재야 한다.
- **지식 연결**: 모든 플랫폼이 "도구 호출(함수/웹훅)"을 지원하므로 우리 `/api` (피드 검색, FAQ)를 도구로 붙이는 방식이 공통. Vapi는 통화 중 번호를 웹훅으로 정하는 동적 넘기기도 있다(https://docs.vapi.ai/calls/transfer-calls-with-api-lookup).

## 3. 거는 쪽이 AI인지 사람인지

| 근거 | 내용 |
|---|---|
| Gemini(Google) 대신 걸기 | "Gemini starts every call by disclosing that it's an AI assistant from Google calling on a recorded line on your behalf." 미국 Google 인증 사업자에게만, 미국 전화번호로만 건다. 사업자는 거부 설정 가능. https://support.google.com/gemini/answer/18961634?hl=en |
| Google 자동 전화(영업시간 확인 등) | 통화 중 "Please stop calling my business"라고 하거나 비즈니스 프로필 고급 설정에서 끈다. 특정 지역·언어에서만. https://support.google.com/business/answer/7690269?hl=en |
| ChatGPT(Dots) 대신 걸기 | 2026-12 소수 사용자 시험 중, "AI라고 밝힌다", 거부 페이지 chatgpt.com/stopcalls — **언론 보도만 확인, OpenAI 공식 문서는 확인 못 함**. https://thebayareabrief.com/articles/chatgpt-dots-phone-calls-test-openai-samir-ahmed-announce-ai-agent-dotmail-dec-2026 |
| 한국 AI 전화 대행 서비스(통신사 앱 등)가 사업자에게 걸 때 밝히는지 | **확인 못 함** |

추천 설계(근거가 아니라 위 사실에서 나온 판단):
1. 첫 인사: "유잼 AI 상담원입니다. 사람 상담원을 원하시면 언제든 '상담원 연결'이라고 말씀해 주세요." → AI 고지(5장)와 사람 연결 안내를 한 번에.
2. 거는 쪽이 "AI assistant / AI 비서 / 자동 전화 / on behalf of"라고 밝히면 AI 모드: 끝까지 AI가 답하고 넘기지 않는다.
3. 그 밖에는 사람으로 보고 응대하다가 ① "상담원·사람" 요청 ② AI가 답 못 하는 질문(환불·신고·제휴 등) ③ 같은 질문 반복이면 넘긴다.
4. 판별이 틀려도 문제가 없게: 사람은 언제든 요청으로 넘어가고, AI가 넘겨져 와도 운영자가 끊으면 된다.

## 4. 운영자 한국 휴대폰으로 실시간 넘기기

| 항목 | 내용 | 근거 |
|---|---|---|
| 해외 플랫폼 → 한국 휴대폰 | 가능. 넘기는 구간은 발신 통화로 과금. Twilio 한국 휴대폰 착신 $0.0524/분, 유선 $0.0552/분 | https://www.twilio.com/en-us/voice/pricing/kr |
| 운영자 화면에 뜨는 번호 | Vapi `callerId`: E.164 번호, `{{customer.number}}`(고객 번호), `{{phoneNumber.number}}`(우리 번호). Telnyx·Vonage는 무시. Retell은 "Retell 번호" 또는 "고객 번호", 지원 안 하면 넘기기 실패 | https://docs.vapi.ai/tools/transfer-call , https://docs.retellai.com/build/single-multi-prompt/transfer-call |
| 국외 발신 표시 | 통신사는 "국외에서 국내로 발신된 전화에 대한 국외발신 안내" 조치를 해야 한다(전기통신사업법 제84조의2 제3항 제2호). 플랫폼이 해외에서 한국 휴대폰으로 걸면 운영자에게 국제전화 안내가 뜰 수 있다. **실제로 어떻게 보이는지는 시험 통화 전엔 확인 못 함** | 5장 |
| 운영자가 안 받을 때 | Vapi: 기본 넘기기는 통화가 끝남. 되돌아오려면 "어시스턴트 방식 warm transfer + `fallbackPlan`" 필요. Retell: 울림 시간 설정, AI 넘기기는 시간 초과 시 취소하고 원래 AI로 돌아옴 | https://docs.vapi.ai/tools/transfer-call/warm-transfer — "The original assistant leaves the call when the transfer starts, so these modes can't return the caller to it." |
| 음성메시지·요약 → Slack | 넘기기 실패 시 AI로 돌아와 "용건을 남겨 주세요" → 통화 종료 웹훅(통화 요약·녹취)을 받아 기존 Slack 웹훅으로 보냄. 각 플랫폼의 통화 종료 웹훅 형식은 이번에 열지 않음(**확인 못 함**) | — |
| 지연 | **확인 못 함**(시험 통화로 잴 것) | — |

## 5. 한국 법규 (조문 원문 확인)

| 법 | 조문 | 우리에게 뜻하는 것 |
|---|---|---|
| **AI기본법** 제31조 제1항 | "인공지능사업자는 고영향 인공지능이나 생성형 인공지능을 이용한 제품 또는 서비스를 제공하려는 경우 … 해당 인공지능에 기반하여 운용된다는 사실을 이용자에게 사전에 고지하여야 한다." | 첫 인사에서 AI 상담원임을 말한다. 우리는 남의 AI를 써서 서비스하는 "인공지능이용사업자"(제2조 제7호 나목) |
| 같은 법 제31조 제3항 | 실제와 구분하기 어려운 가상의 음향은 "이용자가 명확하게 인식할 수 있는 방식으로 고지 또는 표시" | 사람 같은 합성 목소리이므로 인사 고지가 이것도 채운다 |
| 같은 법 제43조 | 제31조 제1항 고지 위반 "3천만원 이하의 과태료" | 시행 2026-01-22(부칙: 공포 후 1년, 공포 2025-01-21). 과기정통부가 "최소 1년 이상 과태료 계도기간"을 둔다고 보도됨(https://www.ddaily.co.kr/page/view/2025090815422394673). 최종 계도기간 종료일은 **확인 못 함** |
| 조문 링크 | https://www.law.go.kr/법령/인공지능발전과신뢰기반조성등에관한기본법/제31조 | 지금 본문은 [시행 2026. 7. 21.] 개정판 |
| **통신비밀보호법** 제3조 제1항, 제14조 | 금지 대상은 "공개되지 아니한 타인간의 대화를 녹음" | 우리(대화 당사자)가 녹음하는 것은 이 조문 대상이 아님. 그래도 녹음·요약을 하면 인사에서 알리는 것이 안전(판단). https://www.law.go.kr/법령/통신비밀보호법/제3조 |
| **개인정보보호법** 제28조의8 제1항 제3호 가목 | 계약 이행에 필요한 처리위탁·보관으로서 이전 항목·국가·받는 자 등을 "개인정보 처리방침에 공개한 경우" 국외 이전 가능 | 전화번호·목소리·녹취·요약이 해외(Vapi·Twilio·OpenAI 등)로 간다. 처리방침에 업체·국가·항목·보유기간을 적거나 별도 동의(제1호). https://www.law.go.kr/법령/개인정보보호법/제28조의8 |
| **전기통신사업법** 제84조의2 제1항·제2항 | 속이거나 위해 목적으로 "송신인의 전화번호를 변작하는 등 거짓으로 표시"하는 것 금지, 영리 목적 변작 서비스 금지(정당한 사유 예외) | 넘길 때 고객 번호를 그대로 보여 주는 설정이 "변작"에 해당하는지는 **확인 못 함**. 안전한 기본값은 운영자 화면에 **우리 고객센터 번호**를 띄우는 것. https://www.law.go.kr/법령/전기통신사업법/제84조의2 |

## 6. 추천 구성

### A. 가장 빨리 되는 것: Retell(또는 Vapi) + Twilio 한국 전국번호
- 흐름: 고객 → Twilio 한국 번호 → Retell 에이전트(한국어 STT·TTS, 우리 피드·FAQ API를 도구로) → 필요하면 운영자 010으로 넘김(Retell: AI가 먼저 설명하고 넘기기, 시간 초과 시 AI로 복귀) → 통화 종료 웹훅 → Slack.
- Retell을 먼저 권하는 이유: 한국어 공급자 표가 공식 문서에 있고, "안 받으면 AI로 돌아오기"가 기본 설정으로 있다. Vapi는 같은 동작에 실험 단계 모드가 필요하다.
- 전제: **사업자등록증**. Twilio 심사 기간은 **확인 못 함**.

### B. 한국 번호 품질 좋은 것: 국내 통신사 070·대표번호 + SIP 트렁크 → OpenAI Realtime SIP 또는 Retell/LiveKit
- 국내 통신사 번호라 고객이 낯선 번호로 여기지 않고, 운영자 쪽 국외발신 안내 문제가 줄 수 있다(판단).
- 통신사 SIP 계정·SBC 조건이 **확인 못 함**이라 통신사 기업 고객센터 문의가 먼저다.

### 월 예상 비용 (하루 10통 × 평균 3분 = 월 900분, 넘기는 통화 30% = 270분 가정)
대략 계산이다. 저장소 문서에 넣을 때는 `unit_economics.py`로 다시 계산한다.

| 항목 | A (Retell) | 근거 |
|---|---|---|
| AI 통화 900분 × $0.09 (음성 $0.055 + LLM $0.035) | 약 $81 | Retell 요금 |
| 한국 번호 착신 요금·번호 월 요금 | **확인 못 함**(Twilio 한국 요금 페이지에 착신 단가 없음, 번호 단가는 CSV에 있음). Telnyx 유선 번호는 월 $6부터 | Twilio·Telnyx 페이지 |
| 운영자 휴대폰으로 넘기는 구간 270분 × $0.0524 | 약 $14 | Twilio 한국 요금 |
| **합계** | **약 $95 + 번호·착신 요금** | — |

참고: Vapi는 1,000분 예시 $82–129(전송비 별도), ElevenLabs는 900분 × $0.08 = $72 + LLM + 전화비.

### 구현 순서
1. 인사 문구·AI 고지·녹음 안내·"상담원 연결" 규칙 확정(사람 결정).
2. 개발 단계는 플랫폼 웹 통화로 시험(번호 없이). 피드 검색·FAQ API를 도구로 연결.
3. 통화 종료 웹훅 → Slack(요약·녹취 링크·넘기기 성공 여부).
4. 번호 개통 후 넘기기 시험: 운영자 화면 표시(국외발신 안내 여부), 지연, 안 받을 때 복귀.
5. 개인정보 처리방침에 국외 위탁(업체·국가·항목·보유기간) 추가.
6. CLAUDE.md 규칙대로 플랫폼은 인터페이스 뒤에 두고 테스트는 가짜 구현, 실제 통화는 L1 계약 점검으로.

### 사람이 직접 할 일
- 사업자등록(없다면), Twilio 또는 Telnyx 가입·결제수단 등록·한국 번호 신청 서류 제출(사업자등록증, 주소 증빙, SK 신청서, 인감증명 또는 대표자 신분증).
- Retell(또는 Vapi) 가입, API 키 발급·Vercel 환경변수 등록.
- (B안) 통신사 기업 고객센터에 070·대표번호 SIP 트렁크 제공 여부 문의.
- 운영자 휴대폰 번호 결정, 인사·고지 문구 승인, 개인정보 처리방침 수정 승인.

## 확인 못 한 것 모음
Twilio 한국 착신 단가·번호 월 요금, Twilio 한국 휴대폰 번호의 음성 수신, 통신사 070·대표번호의 SIP 제공 조건·요금, 050 번호, 국내 클라우드 음성 API, OpenAI Realtime 요금·한국어 공식 문구, ConversationRelay의 ko-KR 명시, 플랫폼별 응답 지연, 넘길 때 운영자 화면 표시(국외발신 안내), 고객 번호 표시가 변작에 해당하는지, AI기본법 계도기간 종료일, 한국 AI 전화 대행 서비스의 자기 고지, ChatGPT 전화 기능의 공식 문서.
