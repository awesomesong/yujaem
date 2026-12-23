# 고객센터: AI 상담, 운영자 휴대폰 연결, 대기, 자동 발송

조사일 2026-12-19. 질문: 고객센터 전화번호로 전화가 오면 AI가 먼저 받고, 거는 쪽이 AI 에이전트면 AI가 끝까지 상담하고, 사람이면 운영자 휴대폰(010)이 실제로 울려 바로 받게 할 수 있나? 웹 고객센터에서 '운영자 연결'을 눌러도 운영자 휴대폰이 울리게 할 수 있나? 하위 창(Claude 조사자, Codex 읽기 전용)이 공식 문서·GitHub를 열어 확인했고, 실제 가입·통화 시험은 하지 않았다. 원자료는 `notes/`.

| 원자료 | 질문 |
|---|---|
| `notes/01-inquiry-channels-claude.md` | 글로 오는 문의 창구(웹 폼·API·MCP·llms.txt), AI/사람 구별, 휴대폰 알림(Slack·문자·알림톡) |
| `notes/02-ai-phone-claude.md`, `notes/02-ai-phone-codex.md` | 전화번호 받기, AI 음성 상담원 플랫폼, 운영자 휴대폰으로 넘기기, 법규 |
| `notes/03-ring-operator-claude.md`, `notes/03-ring-operator-codex.md` | 웹 '운영자 연결' → 운영자 010에 실제 전화 |
| `notes/04-queue-codex.md` | 동시에 여러 통이 올 때 대기·콜백, 운영자 콜상담 화면 |
| `notes/06-kat-engine-claude.md`, `notes/06-kat-engine-codex.md` | KAT 자체 AI 상담원과 음성 스트림 + 우리 서버 중 무엇으로 spec 9를 채우나 |
| `notes/07-oss-transfer-claude.md`, `notes/07-oss-transfer-codex.md` | 'AI가 받고 → 운영자 1번 확인 후 연결 → 못 받으면 AI 복귀'를 실제로 구현한 오픈소스 (Codex 원문은 화면이 잘려 4절부터) |
| `notes/08-mockup-plan-codex.md` | 웹 대화창·운영자 화면 시안을 이 저장소 방식으로 만드는 순서, 상태표, 컴포넌트 이름 |
| `notes/09-slice14-plan-codex.md` | 조각 14(글 창구) 구현 방법: 표·권한, Claude 호출, BotID, 문의 API, 운영자 화면, 구현 순서 |
| `notes/05-messaging-ui-claude.md` | 통화 뒤 자동 문자·카카오톡, 공지 발송과 법, 상담 기능 목록, 고객센터 UI 사례 |

## 결론
1. **개인 명의로 된다.** KAT Cloud(한국에이아이통신, 기간통신사업자 등록) 개인 플랜은 월 5,000원(부가세 별도)에 본인인증만으로 070 번호 1개를 준다. 수신 500분·발신 70분·SMS 50건이 들어 있고, 대표번호(15xx)만 사업자 전용이다. https://katcloud.kr/pricing , https://katcloud.kr/faq (2026-12-19에 부모가 직접 열어 확인)
2. **070 하나로 받기와 걸기를 모두 한다.** 받기: AI 상담원이 받은 구간은 분당 30원. 걸기: 국내 휴대폰 분당 30원, 운영자 화면에 국내 070이 뜬다. 해외 서비스(Twilio 등)로 걸면 해외 번호와 국외발신 안내가 뜰 수 있고 음성이 해외로 간다.
3. **거는 쪽이 AI인지 확실히 가르는 기술은 없다.** Google Gemini의 대신 걸기는 첫마디에 AI라고 밝히지만 지금은 미국 사업자에게만 건다(https://support.google.com/gemini/answer/18961634?hl=en). 그래서 첫 인사에서 AI 상담원임을 알리고 "언제든 '상담원 연결'이라고 말씀해 주세요"를 상시 안내하고, 상대가 AI라고 밝히면 AI가 끝까지 상담하는 설계를 두 조사 모두 권했다.
4. **운영자 휴대폰 연결은 두 단계로 키운다.**
   - 알림만: 070이 운영자 010에 걸어 "고객센터 연결 요청이 왔습니다"라고 말하고, 응대는 웹 관리 화면에서 글로 이어 간다. Vercel API 하나로 된다.
   - 실시간 통화: KAT '스트림 발신'(`POST /group/{groupId}/media-stream/calls`)이 운영자 010에 걸고, 받으면 통화 음성을 우리 서버 WebSocket(G.711 μ-law 8kHz)으로 넘긴다. 우리 중계 서버가 방문자 브라우저 마이크와 잇는다. Codex는 같은 070에 오픈소스 Asterisk를 붙이는 길도 권했다. 어느 쪽이든 통화 동안 켜져 있는 서버가 필요하다(Vercel WebSocket은 함수 최대 실행 시간에 끊김: https://vercel.com/docs/functions/websockets).
5. **AI 고지는 의무다.** AI기본법 제31조 제1항: 생성형 AI 기반 서비스는 그 사실을 미리 알린다. 위반 시 3천만원 이하 과태료(제43조). https://www.law.go.kr/법령/인공지능발전과신뢰기반조성등에관한기본법/제31조
6. **통화 내용이 해외 AI로 가면** 개인정보처리방침에 국외 이전(업체·국가·항목·보유기간)을 적는다(개인정보보호법 제28조의8). https://www.law.go.kr/법령/개인정보보호법/제28조의8

## 구성 비교
| 구성 | 개인 | 월 비용(대략) | 운영자 화면 | 남는 일 |
|---|---|---|---|---|
| KAT 070 + KAT 자체 AI 상담원 | 됨 | 하루 10통·3분 가정 3.4만~5.4만원 | 070 | 운영자가 60초 안에 안 받으면 통화 종료, 통화 중 우리 API 호출 여부 확인 못 함 |
| KAT 070 + LiveKit Agents(우리 행사·FAQ API 연결) | 됨 | 약 11만~12만원 | 070 | 받기 전 요약 듣기, 안 받으면 AI로 돌아와 음성메시지 |
| KAT 스트림 발신 + 중계 서버(웹 '운영자 연결') | 됨 | 하루 5건·5분 가정 약 2.8만~3.5만원 + 서버 | 070 | 브라우저 음성 변환을 직접 구현 |
| KAT AI 발신으로 알림만 | 됨 | 약 1만~1.3만원 | 070 | 통화는 안 이어짐 |
| Retell·Vapi + Twilio 한국 번호 | 사업자 필요 | 약 $95 + 번호비 | 한국 번호 | 사업자등록증·SK 신청서 |
| Twilio Voice JS SDK(브라우저→010) | 개인 계정 있음, 업그레이드 조건 확인 못 함 | 약 $42 + 번호 | 해외 번호 | 국외발신 안내, 음성 해외 이전 |

비용은 하위 창이 낸 대략 계산이다. 문서에 숫자를 넣을 때는 `.claude/skills/idea-to-revenue/scripts/unit_economics.py`로 다시 계산한다.

## 동시에 여러 통이 올 때 (notes/04)
- KAT 개인 플랜은 동시통화 10회선이다. 같은 시각에 연결된 통화 수이고, AI 응대부터 운영자 통화 종료까지 한 회선을 쓴다. 스트림 발신·AI 발신과 한도를 나눠 쓴다. https://katcloud.kr/pricing , https://katcloud.kr/blog/contact-center-first-response
- **AI는 여러 통을 동시에 받고, 운영자는 한 통만 받는다.** 그래서 처음 응대의 대기는 AI가 없애고, 운영자 연결만 줄을 세운다.
- KAT에 담당자 연결 상태(`QUEUED`·`RINGING`·`TALKING`), 연결음, 순차 호출(`targets` 1~5개, `timeoutSec` 5~60초), 실패 시 AI로 돌아오기(`onFail: resume`), 먼저 운영자에게 설명하고 잇기(`mode: warm`)가 있다. 콜센터식 대기 순번 안내·대기 음악 설정은 확인 못 함. https://katcloud.kr/docs/api
- 스트림 수신 한도가 차면 KAT가 통화 중 신호(`CAPACITY_EXCEEDED`)를 돌려줘 우리가 안내할 수 없다. 자체 AI 상담원의 한도 초과 동작은 확인 못 함.
- Codex가 권한 설계(값은 권고, 사용자 확인 대상): 운영자 통화 중이면 실시간 대기는 최대 2명·60초, 30초마다 순번 안내, 나머지와 60초 초과는 콜백 예약·음성 메모로 넘긴다. 운영 시간 밖은 AI 접수와 콜백 예약. 웹 '운영자 연결'과 전화 연결이 운영자를 동시에 부르지 않게 Supabase에서 연결 권한을 한 건만 잡는다.
- 참고 구현: Amazon Connect 콜백(끊어도 순번 유지) https://docs.aws.amazon.com/connect/latest/adminguide/setup-queued-cb.html , Asterisk 대기열 https://github.com/asterisk/asterisk/blob/master/configs/samples/queues.conf.sample , LiveKit warm transfer https://github.com/livekit/agents/blob/main/examples/warm-transfer/README.md
- 운영자 콜상담 화면 최소 구성: 내 상태(상담 가능·통화 중·자리 비움·마감), 지금 울리는 전화(AI가 받아 둔 용건), 대기 목록, 콜백 목록, 통화 기록, 받기·콜백으로 넘기기·완료.

## 통화 뒤 문자·공지 (notes/05)
- **통화 뒤 문자는 KAT 문자 API로 한다.** 같은 070이 발신번호, `CALL_COMPLETED`·`INTAKE`(AI가 받아 적은 칸) 웹훅을 받아 `POST /message/send`. SMS 50건 포함 후 10원, LMS 32원(부가세 별도). 고정 IP 대신 국외 IP 발송만 막는다(이 저장소 Vercel 함수는 `icn1`, 국내 판정 여부는 시험 필요). 통화 중 AI 상담원이 링크를 문자로 보내는 도구도 있다. https://katcloud.kr/docs/api , https://katcloud.kr/pricing
- **카카오 알림톡은 개인에게 사실상 안 된다.** 비즈니스 채널 전환이 필요하고, 사업자 없는 개인은 전문 자격 업종만 심사된다. KAT도 알림톡은 준비 중. https://kakaobusiness.gitbook.io/main/ad/infotalk , https://kakaobusiness.gitbook.io/main/channel/start
- 통화 뒤 문자는 정보성(방금 물은 행사 링크, 상담 요약)으로만 쓰고, 통화 중 "문자로 보내 드릴까요?" 동의를 받는다. 다른 행사 추천을 섞으면 광고성이 된다.
- **공지는 문자보다 사이트 안 알림·웹 푸시가 맞다.** 새 행사 알림은 광고성으로 볼 소지가 커서 문자로 보내면 명시적 사전 동의, 시작에 (광고)와 전송자 연락처, 무료 수신거부, 21시~8시 별도 동의가 모두 필요하다(정보통신망법 제50조). 약관 변경·장애 공지만 정보성이다. iOS 웹 푸시는 홈 화면에 추가한 웹앱만 받는다. https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- 통화 요약은 KAT 받아쓰기·요약(분당 20원)이 있지만 녹음을 켜야 하고 음성이 국외 AI 사업자로 간다. AI 상담은 `INTAKE` 칸으로 충분하다.

## 1인 운영 상담 기능 (notes/05)
| 꼭 | 나중 | 안 함 |
|---|---|---|
| 상담 기록 한 표(전화·웹·문자), 자주 묻는 질문 + AI가 먼저 답, AI 고지, 운영 시간과 시간 외 자동 답, 연결 실패 시 문의 남기기·콜백, 스팸 번호 차단, 보관 기간 자동 파기 | 상담 요약 자동 작성, 저장 답변, 상담 만족도 | 자동 배정, SLA, 외부 헬프데스크 도입 |

## AI 음성 엔진 (notes/06)
- **두 조사 모두 KAT 음성 스트림 + 우리 상시 서버를 권했다.** KAT 자체 AI 상담원은 행사·FAQ 도구 호출(상담원당 10개, 응답 5초)은 되지만, 운영자가 안 받으면 AI로 돌아오지 않고("아무도 받지 않으면 통화가 끝나고 AI 에이전트로 돌아가지 않습니다"), 통화 상한이 최대 480초이며, 녹음을 켜야 대화록(`sttAI`)이 온다. https://katcloud.kr/llms-full.txt , https://katcloud.kr/openapi.json , https://katcloud.kr/docs/api
- 스트림은 넘기기 API에 `timeoutSec`·`onFail: resume`·`mode: warm`이 있고, 대기열·10분 타이머·대화록은 우리 서버가 만든다. 대화록은 SDK `on_event`로 AI가 듣고 한 말을 직접 남긴다. https://katcloud.kr/docs/voice
- **갈린 점 — 운영자 1번 확인**: warm 넘기기는 `bridgeTimeoutSec`(1~120초)가 지나거나 소켓이 끊기면 자동으로 잇는다(https://katcloud.kr/docs/api). Claude는 그 전에 `transfer.cancel`을 보내면 된다고 보았고, Codex는 자동 연결 때문에 "1번을 눌러야만 연결"을 보장하지 못한다며 고객 통화를 쥔 채 운영자 010에 별도 스트림 발신을 걸고 우리 서버가 1번을 받은 뒤에만 두 음성을 잇는 방식을 권했다(통화당 2회선). 운영자 키 입력이 소켓으로 오는지는 둘 다 확인 못 함.
- 상시 서버는 서울 리전(예: AWS Lightsail $7~12)에 둔다. Vercel WebSocket은 함수 최대 실행 시간(Hobby 300초)에 끊긴다. https://vercel.com/docs/functions/limitations
- 우리 서버가 쓰는 음성 모델(OpenAI Realtime 등)도 국외 처리이므로 개인정보처리방침의 국외 이전 항목이 필요하다(Codex).
- KAT SDK(MIT)는 2026-12-04 공개, 별 0개, 기여자 2명. KAT 시험 기록에 "AI 상담원 → 안내 후 넘기기 → 직원 휴대폰(010) … 성공"이 있다. https://github.com/katcloud-kr/kat-sdk , https://katcloud.kr/docs/tests

## 오픈소스 실사례 (notes/07)
- **운영자 확인 후 연결은 오래된 교환기에 이미 있다.** Asterisk FollowMe는 받는 쪽이 누른 키가 `takecall`(기본 "1")과 같을 때만 연결한다: https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_followme.c#L987-L999 . `Dial` 옵션 `U`는 연결 전에 받는 쪽에서 확인 절차를 돌리고 실패하면 거는 쪽을 다음 단계로 보낸다. FreeSWITCH는 `group_confirm_key`. Asterisk Queue는 대기 인원 상한(`maxlen`)과 순번 안내(`announce-position`)를 갖췄다.
- **AI 상담 + 운영자 1번 확인 + 실패 시 AI 복귀를 한 번에 구현한 오픈소스**: AVA(Asterisk AI Voice Agent, MIT, ★1,293, 기여자 27명, 2026-12-17 커밋) `attended_transfer`. 고객은 대기음, 운영자에게 용건 안내, "1=accept, 2=decline", 성공하면 AI를 빼고 연결, 무응답·거절이면 AI로 복귀(`_attended_transfer_abort_and_resume`, `_attended_transfer_timeout_guard`). 부모가 2026-12-20에 저장소를 열어 확인. https://github.com/hkjarral/AVA-AI-Voice-Agent-for-Asterisk/blob/main/src/tools/telephony/attended_transfer.py
- LiveKit Agents `WarmTransferTask`(Apache-2.0, ★15,787)는 운영자를 따로 불러 브리핑하고 확인될 때만 합치며 실패하면 AI로 돌아온다. 확인 판정이 AI 판단이라 운영자 DTMF 1로 바꿔야 한다. KAT는 LiveKit Cloud와 070 양방향 통화를 시험했다고 적었다. https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py
- KAT 음성 스트림 warm은 SDK 코드에 `bridgeTimeoutSec` 뒤 KAT가 스스로 잇는다고 적혀 있고(시험 `bridged:timeout`), DTMF 이벤트에 누가 눌렀는지가 없다. 그래서 "1번 확인 후에만 연결"을 보장하지 못한다. https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/node/voice.js#L555-L561
- KAT SDK에 Asterisk 트렁크 설정 생성기와 LiveKit SIP 예제가 있다(DTMF RFC 4733). Asterisk 예제는 실제 070 통화로 시험하지 않았다고 적혀 있다.
- Codex는 KAT SIP → Asterisk → AVA, Claude는 KAT SIP → LiveKit Cloud → Agents를 권했다. 둘 다 운영자 휴대폰 1번이 KAT 회선을 거쳐 실제로 전달되는지는 확인 못 했다.

## 기술 문서에 옮긴 근거 (2026-12-20에 열어 확인)
- KAT SIP 트렁크: "등록(REGISTER) 쓰지 않습니다. 통화마다 인증", 거는 전화는 "허용 IP + 계정 · 비밀번호(digest)", 키패드는 "RFC 4733 을 먼저 쓰고, 협상되지 않으면 … 인밴드", 코덱은 "ulaw · alaw 만 켜 두는 것이 가장 확실", 트렁크는 프로젝트당 1개. https://katcloud.kr/docs/sip
- KAT 요금: 개인 플랜 전화번호 1개·동시통화 10회선, "두 플랜 모두 SIP 직접 연결이 무료". https://katcloud.kr/pricing
- Asterisk 보안: "Improper configuration of Asterisk could allow unauthorized use of your facilities, potentially incurring substantial charges." https://docs.asterisk.org/Deployment/Important-Security-Considerations/ . Asterisk는 GPL-2.0이므로 코드를 옮기지 않고 별도 프로그램으로만 돌린다(`docs/anti-patterns.md` 코드 절)
- AVA: MIT, 새 설치는 x86_64 리눅스, macOS·ARM은 개발·시험용. https://github.com/hkjarral/AVA-AI-Voice-Agent-for-Asterisk/blob/main/docs/SUPPORTED_PLATFORMS.md . 맥(arm64) 시험 결과는 저장소 밖 `~/coding/yujaem-voice-lab/RESULT.md`·`RESULT2.md`(운영자 1번 확인·거절·무응답·AI 복귀 통과, 한국어 문구·대기음·잡음 방지 설정, AVA를 고친 3곳)
- OpenAI Realtime(AVA가 쓰는 음성 모델): https://platform.openai.com/docs/guides/realtime
- 이메일 발송(웹 문의 답장): Resend는 "sends emails using a domain you own, not a shared or public domain. You must add and verify at least one domain". https://resend.com/docs/dashboard/domains/introduction . 보내는 지역 Tokyo 가능, "All account data, including email metadata, logs, and API records, is stored in the United States regardless of the sending region". https://resend.com/docs/dashboard/domains/regions . 무료 하루 100통. https://resend.com/pricing . Next.js 설치 `pnpm add resend`, `resend.emails.send`. https://resend.com/docs/send-with-nextjs
- 공휴일: 공공데이터포털 "한국천문연구원_특일 정보", "국경일정보, 공휴일정보, 기념일정보 … 공공기관 휴일 여부, 명칭을 확인". https://www.data.go.kr/data/15012690/openapi.do . 근로자의 날이 이 정보에 휴일로 들어가는지는 확인 못 함(코드에서 5월 1일을 따로 쉰다)

## 글로 오는 문의
- AI 에이전트용 글 창구는 웹 폼 + 문의 API(OpenAPI) + `/llms.txt`가 가장 싸고, 원격 MCP 서버는 2단계(Claude는 무료 플랜도 커스텀 커넥터 1개: https://support.claude.com/en/articles/11175166). A2A는 1인 운영에 과하다.
- AI 답의 근거는 FAQ와 공개 피드 데이터만 쓰고, 답하는 모델에 쓰기 권한을 주지 않는다(프롬프트 인젝션의 확실한 예방법이 없음: https://genai.owasp.org/llmrisk/llm01-prompt-injection/).

## 확인 못 한 것
- KAT 스트림 발신에서 받은 뒤 음성이 이어지기까지의 지연(안내 멘트가 켜져 있으면 최대 25초), 무응답 시 요금, 개인 플랜으로 공개 고객센터 통화를 중계해도 되는지
- KAT 자체 AI 상담원이 통화 중 외부 API를 부를 수 있는지
- 한국어 음성 품질과 응답 지연(시험 통화 필요)
- Google 비즈니스 프로필을 개인이 등록해 번호를 AI가 찾게 할 수 있는지
- AI기본법 과태료 계도기간 종료일, 중계 서버가 통화를 녹음할 때 통신비밀보호법 해석
- KAT 자체 AI 상담원 하나가 10통을 동시에 받는지, 한도 초과 동작, 080 수신거부 번호 제공, Vercel `icn1`에서 보낸 문자의 국내 판정
- 구독한 조건의 새 행사 알림이 광고성인지에 대한 공식 해석, 정보통신망법 제50조 2026-10-02 시행본 원문
