# yujaem 고객센터 조사: AI 에이전트 문의 창구 + 사람 문의는 운영자 휴대폰으로

확인 날짜: 모든 링크 2026-12-19에 열어 확인(따로 적은 것 제외). 저장소는 `docs/tech/stack.md`, `docs/spec.md`, `research/slack-collect-alert/report.md`만 읽었고 파일은 고치지 않았다.

## 한 줄 결론
- **AI 창구는 지금 바로 가능**: `/llms.txt` + 공개 문의 API(OpenAPI) + 웹 폼이 가장 싸다. 원격 MCP 서버는 Claude·ChatGPT가 URL만으로 붙일 수 있어 2단계로 알맞다. A2A는 1인 운영엔 과하다.
- **AI인지 사람인지 확실히 가르는 방법은 없다.** 서명(Web Bot Auth)은 서명하는 일부 에이전트(ChatGPT agent 등)만 "AI 확정"으로 가를 뿐, 서명 없는 요청은 사람인지 서명 안 하는 봇인지 모른다.
- **휴대폰 알림의 가장 큰 걸림돌은 2026-11-11부터 문자 API에 허용 IP 등록이 필수가 된 것**이다(솔라피 공지). Vercel 함수는 고정 IP가 없어, 쓰려면 Vercel Static IPs(프로젝트당 월 $100)가 든다. 그래서 1차 추천은 **이미 쓰는 Slack 웹훅 → Slack 모바일 앱 푸시**(0원, 개인 번호 노출 없음)이고, 문자는 대안이다.

---

## 1. AI 에이전트가 문의할 창구

### 1-1. 후보별 근거
| 창구 | 무엇인가 / 채택 현황 | 근거 |
|---|---|---|
| **원격 MCP 서버** | Claude는 Free~Enterprise 모두 "Add custom connector"에 원격 MCP URL을 넣어 붙인다(Free는 1개). Claude는 Anthropic 클라우드에서 서버로 접속한다. ChatGPT는 Developer mode로 원격 MCP 앱을 붙인다(플랜 범위는 도움말 페이지끼리 다르게 적혀 있음) | https://support.claude.com/en/articles/11175166 ("Free users are limited to one custom connector"), https://help.openai.com/en/articles/12584461 , https://developers.openai.com/api/docs/guides/developer-mode.md |
| MCP 인증 | 인증은 선택. 붙일 때는 OAuth 2.1 기반 | https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization — "Authorization is **OPTIONAL** for MCP implementations." |
| **A2A** | Linux Foundation 프로젝트, 최신 1.0.0. Agent Card를 `/.well-known/agent-card.json`에 두고 JSON-RPC·gRPC·HTTP+JSON 중 하나로 받는다. 150개 넘는 조직 지원(프로젝트 측 자체 발표) | https://a2a-protocol.org/latest/specification/ — "Accessing `https://{server_domain}/.well-known/agent-card.json`", 지원 조직 수: https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year |
| **llms.txt** | 사이트 루트의 마크다운 안내 파일. 표준 기관 승인 없는 제안서 | https://llmstxt.org/ — "A proposal to standardise on using an `/llms.txt` file to provide information to help agents use a website." |
| **OpenAPI/REST 문의 API** | `POST /api/inquiries` 하나 + OpenAPI 문서. 에이전트가 HTTP 도구로 부를 수 있다. 공식 "AI 문의 표준"은 없다(추론) | — |
| **웹 문의 폼** | ChatGPT agent 같은 브라우저 에이전트가 사람처럼 채운다. ChatGPT의 클라우드 브라우저는 요청에 Web Bot Auth 서명을 붙인다 | https://help.openai.com/en/articles/11845367-using-the-built-in-browser-in-the-chatgpt-desktop-app (검색 결과 요약으로 확인, 본문 직접 인용은 확인 못 함) |
| 이메일 수신 | 확인 못 함(이번에 조사하지 않음). Supabase·Vercel만으로는 수신 서버가 없어 별도 서비스가 필요(추론) | — |

**판단**: 1인 운영에 맞는 순서는 ① 웹 폼 + 문의 API + llms.txt(같은 Supabase 표에 저장) → ② 피드 검색·문의 남기기 두 도구만 있는 읽기 위주 원격 MCP 서버 → A2A는 상대 에이전트 수요가 보일 때.

### 1-2. 문의자가 AI인지 사람인지 구별
| 방법 | 믿을 수 있나 | 근거 |
|---|---|---|
| 자기 신고(폼·API의 `sender_type`, "AI 비서가 대신 씀" 체크, MCP·API로 온 것은 AI로 간주) | 낮음. 거짓말 가능. 다만 **경로로 가르는 것**(MCP·API = AI, 화면 폼 = 사람 가능성)은 실용적 | 추론 |
| User-Agent | 낮음. 아무나 바꿈 | 추론 |
| **Web Bot Auth(HTTP Message Signatures)** | 서명이 맞으면 "그 운영자의 봇"임이 확실. IETF 작업 문서(초안, Standards Track). 요청에 `Signature-Agent`·`Signature-Input`·`Signature` 헤더, 키는 `/.well-known/http-message-signatures-directory`. Cloudflare는 ChatGPT agent·Goose·Browserbase·Anchor Browser를 첫 서명 에이전트로 발표 | https://datatracker.ietf.org/doc/draft-ietf-webbotauth-httpsig-protocol/ , https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/ , https://blog.cloudflare.com/signed-agents/ |
| Web Bot Auth 한계 | Cloudflare 자체도 "there is currently no `nonce` validation". 서명 안 하는 에이전트는 못 가림. Vercel엔 Cloudflare 같은 자동 검증이 없어 직접 `web-bot-auth` 라이브러리로 검증해야 함(추론, Cloudflare 문서가 TS 라이브러리를 소개) | 위 Cloudflare 문서 |
| 행동 패턴·봇 탐지(Vercel BotID, Cloudflare Turnstile) | 스팸 막기엔 좋지만 "AI 비서 대리 문의"와 "악성 봇"을 가르지 못함. BotID는 무료 Basic 모드, Turnstile은 무료 | https://vercel.com/docs/botid , https://blog.cloudflare.com/turnstile-ga/ |

**정리**: "AI 확정"(서명 검증 통과 또는 MCP·API 경로)만 AI 자동 답으로 끝내고, 나머지는 사람일 수 있다고 보고 운영자 알림 후보로 둔다.

### 1-3. AI 문의에 AI가 자동 답하기 + 남용 막기
- 답 근거는 **FAQ 문서와 피드 데이터(공개 정보)만**. 문의 내용은 남이 쓴 글이므로 지시로 따르지 않게, 모델에 도구·쓰기 권한을 주지 않는다. OWASP LLM01:2025는 확실한 예방법이 없다고 하고, 최소 권한·위험 행동에 사람 승인·외부 내용 분리를 권한다. https://genai.owasp.org/llmrisk/llm01-prompt-injection/ — "it is unclear if there are fool-proof methods of prevention for prompt injection"(검색 요약으로 확인)
- 가장 안전한 시작: **LLM 없이** 질문 분류(키워드) → FAQ 고정 답 링크. LLM 답은 뒤에 붙인다(추론).
- 남용: IP·경로별 요청 수 제한, 글자 수 상한, 화면 폼엔 BotID/Turnstile, MCP·API엔 하루 문의 상한. 알림은 같은 문의자 묶어 보내기(추론).
- 확인 못 함: LLM API 비용, 한국어 자동 답 품질.

---

## 2. 사람 문의를 운영자 휴대폰(한국 번호)으로

### 2-1. 비교표
| 방법 | 가능 여부 | 비용(대략) | 준비물 | 위험·주의 |
|---|---|---|---|---|
| **Slack 웹훅 → Slack 모바일 앱 푸시** | 가능. 이미 수집 알림에 씀(`research/slack-collect-alert/report.md`) | 0원(무료 플랜 기준, Slack 요금은 이번에 확인 안 함) | 웹훅 주소(있음), 휴대폰 Slack 앱·알림 켜기 | 휴대폰 번호와 무관. 앱 알림을 꺼 두면 놓침 |
| **텔레그램 봇** | 가능. `https://api.telegram.org/bot<token>/sendMessage` | 무료("at no cost"), 한 대화에 초당 1건 권장 | 봇 토큰, 운영자 chat id | 텔레그램 설치 필요. https://core.telegram.org/bots/faq |
| **문자(SMS/LMS) — 솔라피** | 가능하나 아래 IP 문제 | SMS 18원, LMS 45원(VAT 별도) | 개인 계정 + **본인 명의 휴대폰을 발신번호로 등록**(사업자등록 불필요, 문자/ARS 인증) | **2026-11-11부터 발송 API 키에 허용 IP 1개 이상 필수, `0.0.0.0/0` 금지** → Vercel은 고정 IP가 없어 Static IPs(Pro·Enterprise, 프로젝트당 월 $100) 필요. 발신번호 유효기간 24개월(2026-09-09 이후 등록분). https://solapi.com/pricing , https://solapi.com/guides/senderid , https://solapi.com/notices/20261109-230704 , https://vercel.com/docs/networking/static-ips |
| 문자 — NHN Cloud·알리고 | 확인 못 함(가격·IP 규정 미조사). 같은 법(전기통신사업법 제84조의2 발신번호 사전등록)이라 등록은 필요할 것(추론) | 확인 못 함 | — | — |
| 문자 — Twilio | 한국으로 보내기는 되지만 국제 번호로 가고 "009/006"이 붙음, 양방향 안 됨, `[국제발신]` 표시 | 확인 못 함 | 계정 | 받는 사람이 스팸으로 볼 수 있음. https://www.twilio.com/en-us/guidelines/kr/sms — "Two-way SMS: Not supported" |
| **카카오 알림톡** | 가능하나 준비가 무거움 | 솔라피 13원/건 | **비즈니스 채널 인증(사업자 정보)** + 템플릿 검수(보통 2~3일) + 발송 대행사 | 정보성만. 대행사 API면 위 IP 규정도 걸릴 것(추론, 솔라피 공지는 "문자 메시지 발송 권한" 기준이라 알림톡 적용은 확인 못 함). https://kakaobusiness.gitbook.io/main/ad/infotalk/audit , 요건 요약 출처는 대행사 블로그 https://blog.bizgo.io/howto/alimtalk-guide/ |
| 친구톡 | 종료 | — | — | 솔라피: 2025-12-31 종료, 브랜드 메시지로 전환 |
| **카카오톡 채널 1:1 채팅** | 사람이 카톡으로 직접 문의 → 운영자는 파트너센터 앱 알림으로 받음 | 채널 개설 무료 | 카카오톡 채널(사업자 없이 1:1 채팅이 되는지는 **확인 못 함**) | 개인 번호 노출 없음. 요일별 상담 시간·시간 외 자동 문구 설정 가능. API로 우리 서비스와 잇는 방법은 확인 못 함. https://kakaobusiness.gitbook.io/main/channel/run/chat |
| **채널톡(Channel Talk)** | 웹 위젯 + 모바일 앱 | 무료 플랜 있음(공식 공지), 유료 금액은 공식 표 미확인 | 가입 | 무료 플랜의 모바일 푸시 포함 여부 **확인 못 함**. https://docs.channel.io/updates/ko/articles/공지-10월-16일-채널웍스-AI-에디션-출시-및-가격-안내-기존-플랜요금-유지-b3dbef91 |
| 전화 — 050 안심번호 | 개인용 있음 | SKT 안심번호 월 1,100원(VAT 포함), LG U+ 050평생번호 월 1,100원(월 5통 이상 받으면 면제) | 통신사 가입 | 착신전환이 050 회선에서 제한될 수 있다는 안내 있음. 1인 운영자가 전화를 받아야 함. https://m.tworld.co.kr/product/callplan?prod_id=NA00004805 , https://lguplus.com/biz/all/telecom/lines/stationary-050-number/B000000026 |
| 전화 — Twilio 음성 전달 | 확인 못 함 | — | — | — |

### 2-2. 법규
- **발신번호 사전등록**: 전기통신사업법 제84조의2(전화번호의 거짓표시 금지 및 이용자 보호). 등록된 번호로만 문자 발송. 개인·개인사업자는 휴대폰 번호 3개까지. 출처 https://solapi.com/guides/senderid (법 원문은 직접 열지 않음: 확인 못 함)
- **문의자 연락처 수집**: 개인정보 보호법 제15조(수집·이용), 제16조(최소 수집, 입증 책임은 처리자). 문의에 답하려고 연락처를 받으면 목적·항목·보유기간·거부권을 알리는 동의(또는 제15조 제1항 제4호 계약·요청 이행 근거)가 필요하다는 것이 일반적 이해이나, **제15조 제2항 고지 항목 원문과 개인정보보호위원회 최신 안내서는 확인 못 함**. 참고: https://www.privacy.go.kr/front/contents/cntntsView.do?contsNo=84
- 운영자 자신에게 보내는 알림 문자는 광고가 아니므로 정보통신망법 광고 규정 대상이 아니라고 보지만(추론), 법 원문 확인 못 함.
- **개인 번호 노출**: 문자 발신번호로 본인 휴대폰을 쓰면 받는 사람에게 번호가 보인다. 운영자 자신에게만 보내면(발신=수신 본인) 노출은 없다(추론). 사람 문의자에게 답장 문자를 보낼 땐 노출된다.

---

## 3. 추천 조합

### 추천 A (먼저 할 것): 웹 폼·문의 API·llms.txt + Slack 모바일 푸시
이유: 사업자등록·발신번호·고정 IP가 필요 없고, 이미 있는 Slack 웹훅(`SLACK_WEBHOOK_URL`, `src/lib/collect/alert.ts` 방식)을 다시 쓴다. 비용 0원.
1. Supabase `inquiries` 표(RLS 켜고, 쓰기는 서버 액션·API 라우트만) — 받은 경로(form/api/mcp), 자기 신고 종류, 서명 검증 결과를 함께 저장
2. 웹 문의 폼(BotID Basic) + `POST /api/inquiries`(요청 수 제한) + `/llms.txt`(문의 방법·FAQ 링크) + OpenAPI 문서
3. 분류: MCP·API·서명 검증 통과 = AI → FAQ 고정 답 반환 / 그 밖 = 사람일 수 있음 → Slack 알림
4. 알림 전송은 인터페이스 뒤에 두고 테스트는 가짜 구현(CLAUDE.md 규칙). 실제 웹훅은 L1 계약 점검으로
5. 연락처를 받는다면 개인정보 고지 문구(화면 문구라 사용자 확인 필요)
6. (2단계) 읽기 위주 원격 MCP 서버(피드 검색·문의 남기기), 인증 없음 + 요청 수 제한
7. (3단계) Web Bot Auth 검증, LLM 자동 답

### 추천 B (휴대폰 문자를 꼭 원할 때): A + 솔라피 SMS를 운영자 본인에게
- 발신번호 = 운영자 본인 휴대폰(개인 계정, 사업자 불필요), 수신도 본인. 건당 18원.
- 걸림돌: 허용 IP 필수 → Vercel Static IPs 월 $100, 또는 고정 IP가 있는 다른 곳에서 보내야 함. Supabase Edge Functions의 고정 IP 여부는 **확인 못 함**. 비용 대비 A의 Slack 푸시보다 이점이 작다.

### 사람이 직접 할 일
- A: 휴대폰 Slack 앱 설치·알림 켜기(웹훅은 이미 있음), (선택) Vercel BotID 켜기
- B: 솔라피 가입·본인인증·발신번호 등록(문자/ARS 인증), API 키 발급과 허용 IP 등록, Vercel Static IPs 결제 여부 결정, 키를 Vercel 환경 변수에 넣기
- 카카오 쪽을 고르면: 카카오톡 채널 개설, (알림톡이면) 사업자 정보로 비즈니스 채널 인증·템플릿 검수
- 사용자 결정이 필요한 것(화면·문구라 질문 대상): 문의 화면 위치와 문구, 연락처를 받을지, AI 자동 답을 사용자에게 보여 줄지

## 확인 못 한 것 모음
- 이메일 수신 서비스, NHN Cloud·알리고 가격과 IP 규정, Twilio 음성 전달
- 카카오톡 채널 1:1 채팅이 사업자 없이 되는지, 그 API 연동
- 채널톡 무료 플랜 모바일 푸시 포함 여부와 공식 유료 가격
- Slack 무료 플랜 제한, Supabase Edge Functions 고정 IP
- 전기통신사업법·개인정보 보호법 원문(법령정보센터) 직접 확인
- OpenAI ChatGPT agent의 Web Bot Auth 도움말 본문 직접 인용(검색 요약으로만 확인)
