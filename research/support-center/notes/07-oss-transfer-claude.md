# 조사: AI가 받고 → 운영자 휴대폰 호출 → 운영자가 1번 눌러야만 연결 → 못 받으면 AI로 복귀, 동작하는 코드 근거

확인 날짜: 2026-12-20 (모든 링크 같은 날 열어 봄). 표시: **[코드]** = 소스 줄을 직접 읽음, **[문서]** = README·공식 문서에서만 봄, **확인 못 함** = 열지 못했거나 근거 없음.
돈 계산은 하지 않았다(저장소 규칙상 `unit_economics.py` 결과만 문서에 쓴다). 단가만 적는다.

## 0. 한 줄 결론
- **추천: (C) KAT SIP 트렁크 + LiveKit Cloud + LiveKit Agents.** KAT가 이 조합을 실제 통화로 시험했다고 적었고, LiveKit의 `WarmTransferTask`가 "운영자를 따로 방에 불러 브리핑 → 운영자 확인이 있을 때만 손님 방으로 옮김 → 거절·무응답·음성사서함이면 AI로 복귀"를 코드로 이미 한다. 시간 초과 때 자동 연결이 없다(KAT warm과 다름). "1번" 판정만 LLM 판단 대신 운영자 쪽 DTMF 이벤트로 바꾸면 된다(DTMF가 운영자 신원과 함께 방으로 오는 것을 코드로 확인).
- **대안: (B) KAT SIP 트렁크 + Asterisk(FollowMe 또는 `Dial(...,U(...))`) + AudioSocket.** "1번 눌러야만 연결"을 교환기 C 코드가 보장하고 대기열·순번 안내도 내장. 대신 서버를 직접 지키고(SIP 요금 도용) 대화록·복귀 이음새를 직접 짜야 한다.
- **(A) KAT 음성 스트림(지난 추천)은 요구사항 "1번 확인 후에만 연결"을 보장 못 한다**: KAT SDK 코드가 `bridgeTimeoutSec`(기본 30초, 최대 120초) 뒤 KAT가 스스로 연결한다고 적고, DTMF 이벤트에는 누가 눌렀는지(`track`)가 없다.

## 1. 운영자 확인 후 연결(call screening) — 교환기·CPaaS 기능

| 대상 | 저장소(별·마지막 푸시·라이선스) | 근거 |
|---|---|---|
| Asterisk FollowMe | [asterisk/asterisk](https://github.com/asterisk/asterisk) ★3,771 · 2026-12-18 · GPL-2.0(GitHub 표기 NOASSERTION) | **[코드]** 받는 쪽 DTMF를 모아 `takecall`과 같을 때만 그 채널을 돌려줌: [app_followme.c#L987-L999](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_followme.c#L987-L999) "Match to take the call!" / 기본값 `takecall = "1"` [#L276](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_followme.c#L276). 설정 샘플: "Enable prompting a callee to either accept or reject the forwarded call." [followme.conf.sample#L8-L21](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/configs/samples/followme.conf.sample#L8-L21). 손님 이름 녹음 후 운영자에게 들려주기 옵션 `a` [#L81-L84](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_followme.c#L81-L84) |
| Asterisk Dial `U` | 같음 | **[코드]** "Execute via Gosub the routine x for the called channel before connecting to the calling channel" + `GOSUB_RESULT=CONTINUE`면 "Hangup the called party and allow the calling party to continue dialplan" [app_dial.c#L420-L450](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_dial.c#L420-L450), 처리 코드 [#L3315-L3340](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_dial.c#L3315-L3340). → 운영자 채널에서 용건 재생 + `Read()`로 1번 확인, 아니면 `CONTINUE` 로 손님은 다음 줄(=AI 재접속)로. 통화 시간 상한 `L(x)` "Maximum call time, in milliseconds" [#L278-L281](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_dial.c#L278-L281) |
| Asterisk Queue | 같음 | **[코드]** `maxlen`(대기 인원 상한) [app_queue.c#L3702](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_queue.c#L3702), `announce-position`(순번 안내) [#L3639](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_queue.c#L3639), 멤버 응답 대기 `timeout` [#L3568](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_queue.c#L3568), `gosub` 인자 [#L260](https://github.com/asterisk/asterisk/blob/476ebebf870db7174ca4cc9e1c66abb19323c7b9/apps/app_queue.c#L260). Queue 자체의 "1번 수락" 옵션은 찾지 못함 → 멤버 gosub로 짜야 함(**확인 못 함**: 실제 설정 예) |
| FreeSWITCH | [signalwire/freeswitch](https://github.com/signalwire/freeswitch) ★5,382 · 2026-12-18 · MPL-1.1 | **[코드]** 받는 쪽 채널 변수 `group_confirm_key`/`group_confirm_file`이 있으면 연결 전에 키 입력을 받음 [switch_ivr_originate.c#L784-L823](https://github.com/signalwire/freeswitch/blob/db1751653b7560f6c25e2cf0f877e7cc96841560/src/switch_ivr_originate.c#L784-L823), 읽기 시간 초과·취소 변수 [#L2465-L2490](https://github.com/signalwire/freeswitch/blob/db1751653b7560f6c25e2cf0f877e7cc96841560/src/switch_ivr_originate.c#L2465-L2490) |
| Twilio | (공식 예제 저장소 `twilio/voice-call-screening`는 404) | **[문서]** `<Number url>`: "run on the called party's end, after they answer, but before the parties are connected", "provide a chance to decline the phone call using `<Gather>` and `<Hangup>`" — https://www.twilio.com/docs/voice/twiml/number . 국내 070 아님 |
| jambonz | [jambonz/jambonz-feature-server](https://github.com/jambonz/jambonz-feature-server) ★104 · 2026-12-08 · MIT | **[코드]** 받는 쪽이 응답하면 `confirmHook` 앱을 받는 쪽 다리에서 실행 [place-outdial.js#L319](https://github.com/jambonz/jambonz-feature-server/blob/0a2a70830378b71af7fdc86022c51eaf0f93009a/lib/utils/place-outdial.js#L319), [#L399-L404](https://github.com/jambonz/jambonz-feature-server/blob/0a2a70830378b71af7fdc86022c51eaf0f93009a/lib/utils/place-outdial.js#L399-L404); 무응답 `timeout`·통화 상한 `timeLimit` [dial.js#L102-L104](https://github.com/jambonz/jambonz-feature-server/blob/0a2a70830378b71af7fdc86022c51eaf0f93009a/lib/tasks/dial.js#L102-L104), [#L887-L888](https://github.com/jambonz/jambonz-feature-server/blob/0a2a70830378b71af7fdc86022c51eaf0f93009a/lib/tasks/dial.js#L887-L888). **[문서]** 공식 예제 [v10-examples/transfer/warm](https://github.com/jambonz/v10-examples/blob/7fabb3005ec226b369a906658ceb4712ade39a9b/examples/transfer/warm/README.md)(★3): "The caller is bridged only if the target accepts", "Say yes or press 1 to accept" |
| SignalWire·Plivo·Kamailio | — | **확인 못 함**(시간상 열지 않음). Kamailio는 SIP 프록시라 미디어·DTMF 확인을 직접 하지 않음(일반 지식, 미검증) |

## 2. AI 음성 에이전트 + 사람 넘기기 오픈소스

| 사례 | 저장소 | ① 운영자 확인 | ② 못 받으면 AI 복귀 | ③ 대기열 | ④ AI 구간만 대화록 | ⑤ 통화 상한 |
|---|---|---|---|---|---|---|
| **LiveKit `WarmTransferTask`** | [livekit/agents](https://github.com/livekit/agents) ★15,786 · 2026-12-19 · Apache-2.0 | **있음(말로)** [코드]: 운영자를 `<방>-human-agent` 별도 방으로 걸고 [warm_transfer.py#L301-L370](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L301-L370), 지시문 "Once the human agent has confirmed, you should call the tool `connect_to_caller`" [#L715](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L715), 그때만 `MoveParticipant`로 손님 방에 옮김 [#L236-L246](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L236-L246), [#L396-L420](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L396-L420). 판정이 LLM이라 "1번만"은 우리가 DTMF로 바꿔야 함 | **있음** [코드]: 걸기 실패·`decline_transfer`·`voicemail_detected`·운영자 방 닫힘 → `ToolError` 결과 [#L224-L270](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L224-L270), 손님 쪽 입출력은 꺼 두었다가 되돌림 [#L215](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L215). `ringing_timeout` [#L87-L88](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L87-L88), [#L392-L393](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/warm_transfer.py#L392-L393). 시간 초과 자동 연결 코드 없음 | 없음(직접) | AI 세션이 우리 코드라 우리가 대화록을 씀. 옮긴 뒤 AI 세션을 끝내면 운영자 구간은 우리 쪽에 안 남음(녹음 egress를 켜지 않는 한). 실제 끝내는 줄은 직접 짜야 함 | 없음(직접: 타이머 + 방 삭제) |
| LiveKit DTMF | [livekit/sip](https://github.com/livekit/sip) ★520 · Apache-2.0 / agents | — | — | — | — | **[코드]** 우리가 건(발신) 통화에서 받은 DTMF도 방으로 씀: [outbound.go#L661](https://github.com/livekit/sip/blob/7ab5167db70e2f3d3c6d41f8c8734073e03abb14/pkg/sip/outbound.go#L661). 에이전트는 `sip_dtmf_received` 구독 [room_io.py#L191](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/voice/room_io/room_io.py#L191), 기성 `GetDtmfTask` [dtmf_inputs.py#L100](https://github.com/livekit/agents/blob/35ad2fe58cfece5de1b05b0d4d8036a86267e4e2/livekit-agents/livekit/agents/beta/workflows/dtmf_inputs.py#L100). **[문서]** 이벤트에 `dtmf.participant.identity`가 있음 https://docs.livekit.io/sip/dtmf/ |
| Pipecat warm transfer | [pipecat-ai/pipecat-examples](https://github.com/pipecat-ai/pipecat-examples) ★450 · BSD-2 (본체 [pipecat](https://github.com/pipecat-ai/pipecat) ★17,933) | **없음** [코드]: 운영자가 받으면 바로 손님 보류 해제 "Agent answered, connecting customer" [bot.py#L202-L215](https://github.com/pipecat-ai/pipecat-examples/blob/adbf3f62295b07180f9db564e72b9fd300b9dc79/phone-chatbot/daily-pstn-warm-transfer/bot.py#L202-L215) | **있음** [코드] `_handle_dialout_error` "return to customer" [#L246-L256](https://github.com/pipecat-ai/pipecat-examples/blob/adbf3f62295b07180f9db564e72b9fd300b9dc79/phone-chatbot/daily-pstn-warm-transfer/bot.py#L246-L256) | 없음 | 직접 | 없음 | 
| jambonz warm | [jambonz/v10-examples](https://github.com/jambonz/v10-examples) ★3 | **있음(말 또는 1번)** [문서+코드 위 표] | **있음** [문서] "on decline the caller is told the specialist was unavailable" | `enqueue/dequeue` 동사 있음(**확인 못 함**: 상한·순번) | 직접 | `timeLimit` [코드] |
| Vocode | [vocodedev/vocode-core](https://github.com/vocodedev/vocode-core) ★3,815 · **마지막 푸시 2024-11-15** · MIT | 확인 못 함 | 확인 못 함 | — | — | — | 
| Bolna | [bolna-ai/bolna](https://github.com/bolna-ai/bolna) ★863 · 2026-12-19 · MIT | 확인 못 함 | 확인 못 함 | — | — | — |
| Ultravox | [fixie-ai/ultravox](https://github.com/fixie-ai/ultravox) ★4,591 · 2025-12-12 · MIT | 모델 저장소라 넘기기 없음(README 기준, 미검증) | — | — | — | — |
| Asterisk + OpenAI Realtime | [infinitocloud/asterisk_to_openai_rt_community](https://github.com/infinitocloud/asterisk_to_openai_rt_community) ★28 · 2025-10-03 · 라이선스 없음; [aicc2025/sip-to-ai](https://github.com/aicc2025/sip-to-ai) ★124 · 2026-12-03 · Apache-2.0 | **없음**: README에 넘기기·확인 언급 없음(ARI·RTP로 AI만 붙임) | 없음 | 없음 | AI만 | 없음 |
| Retell/Vapi 오픈소스 | — | 확인 못 함(열지 않음) |

요약: **"운영자 확인 + 실패 시 복귀"를 둘 다 코드로 갖춘 오픈소스는 LiveKit `WarmTransferTask`와 jambonz warm 예제뿐**이고, 교환기 수준에서는 Asterisk FollowMe·`Dial U`, FreeSWITCH `group_confirm_key`. 대기열(2명·60초·순번)은 Asterisk Queue 말고는 어디에도 기성품이 없다.

## 3. 한국 전화망과 붙인 사례
- **KAT SDK** [katcloud-kr/kat-sdk](https://github.com/katcloud-kr/kat-sdk) ★0 · 2026-12-17 · MIT
  - **LiveKit**: [livekit_sip.py](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/examples/python/livekit_sip.py)가 KAT 트렁크↔LiveKit 수신·발신 트렁크와 디스패치 규칙을 만든다. **[문서]** "실제 LiveKit Cloud 프로젝트와 KAT 070 번호를 이어 받는 전화·거는 전화를 모두 시험했습니다(2026-12-05, 양방향 음성 확인)" — [python/README.md#L439](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/python/README.md#L439). 허용 IP로 LiveKit Cloud SIP 고정 대역을 넣음 [#L440](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/python/README.md#L440).
  - **Asterisk/FreeSWITCH**: [examples/pbx/README.md](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/examples/pbx/README.md) — "등록(REGISTER)을 쓰지 않습니다", "코덱은 G.711만", "CI 에서 실제 Asterisk가 이 파일을 읽어 엔드포인트 `kat` 과 다이얼플랜을 만드는 것까지 봅니다", 단 "이 예제 파일 그대로 실제 KAT 번호로 건 통화 시험"은 하지 않음. DTMF는 `dtmf_mode=rfc4733` [pjsip.conf#L42](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/examples/pbx/asterisk/pjsip.conf#L42).
  - **KAT warm(음성 스트림) 한계 [코드]**: "`bridgeTimeoutSec` (1-120, 30 when left out): KAT connects them by itself when you have not bridged by then" [node/voice.js#L555-L561](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/node/voice.js#L555-L561); 시간 초과 연결 결과 `bridged:timeout` 테스트 [voice-warm.test.js#L89-L110](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/node/test/voice-warm.test.js#L89-L110); DTMF 이벤트의 `track`은 `null`(누가 눌렀는지 없음) [#L140](https://github.com/katcloud-kr/kat-sdk/blob/8a57476ad43cc682a02f7365db6fb474afadcce6/node/test/voice-warm.test.js#L140). 운영자 키 입력이 스트림에 오는지 자체는 **확인 못 함**.
- 국내 070 SIP + Asterisk/FreeSWITCH + AI 블로그·GitHub 사례: **확인 못 함**(GitHub 검색에서 찾지 못함, 블로그는 검색하지 않음).

## 4. 방식 비교 (spec 요구사항을 어떤 코드로 채우나)

| 요구 | (A) KAT 스트림 + 우리 서버 | (B) KAT SIP + Asterisk + AudioSocket/ARI | (C) KAT SIP + LiveKit Cloud + Agents | (D) KAT SIP + jambonz |
|---|---|---|---|---|
| 첫마디 AI 고지·우리 API 도구·AI 자기신고 분기·넘기기 전 서버 허락 | 우리 에이전트 코드 | 우리 AI 서버 코드(AudioSocket 위에 STT/LLM/TTS 직접 또는 Realtime 연결) | Agents의 `Agent`·`function_tool`(우리 코드는 도구·분기만) | 우리 웹소켓 앱 + jambonz `llm` 동사(**확인 못 함**: 동사 세부) |
| 15초 호출 | `timeoutSec` | `Dial(...,15,...)` | `ringing_timeout=15` [코드] | `timeout` [코드] |
| **1번 확인 후에만 연결** | **보장 안 됨**(자동 연결 30~120초, DTMF 주인 불명) [코드] | **교환기가 보장**: FollowMe `takecall` 또는 `Dial U` + `Read` [코드] | 손님은 우리가 `MoveParticipant`할 때만 운영자와 합쳐짐 [코드]. 운영자 신원의 DTMF `1`일 때만 호출하도록 우리가 고침(LLM 판단 제거) | `confirmHook` + `gather` [코드·문서] |
| 못 받으면 AI 복귀 | `onFail:'resume'` [코드] | `DIALSTATUS`/`CONTINUE` 뒤 AudioSocket 재접속(AI 문맥은 call id로 우리 서버가 이어야 함) | `ToolError` → 같은 세션 계속 [코드] | actionHook 뒤 다음 동사(**확인 못 함**: 같은 LLM 세션 유지) |
| 2명·60초 대기·순번 안내 | 직접 | **Queue 내장**(`maxlen`, `announce-position`) [코드] | 직접(DB 카운터 + 보류 음악 `hold_audio` [코드]) | `enqueue` 있음(**확인 못 함**) |
| 10분 상한 | 직접 | `Dial L(600000)` [코드] | 직접(타이머 + 방 삭제) | `timeLimit` [코드] |
| 동의 후 링크 문자 | KAT 문자 API | KAT 문자 API(REST) | KAT 문자 API | KAT 문자 API |
| AI 구간만 대화록·운영자 미기록 | 운영자 음성은 `track:'agent'`로 구분돼 들어옴 [코드] → 버리면 됨 | AI만 AudioSocket을 지나므로 자연히 AI 구간만 | AI 세션 텍스트만 저장, 운영자 합류 뒤 AI 세션 종료·egress 끔 | 우리 앱이 받은 것만 |
| 직접 짤 코드(추정) | 중간 + 1번 보장 불가 | **많음**: 다이얼플랜 + AudioSocket 음성 파이프라인 + 복귀 이음새 + 큐 | **적음~중간**: 에이전트·도구 + `WarmTransferTask` 서브클래스(DTMF 판정) + 대기열·상한 | 중간: 웹소켓 앱(동사 JSON) |
| 서버·운영 부담 | 상시 서버 1대 | **큼**: Asterisk 서버 직접 운영·업데이트, SIP 포트 노출, **요금 도용 대비**(Asterisk 문서: "Improper configuration of Asterisk could allow unauthorized use of your facilities … potentially incurring substantial charges" https://docs.asterisk.org/Deployment/Important-Security-Considerations/). KAT 트렁크 허용 IP·REGISTER 없음이 완화책 [문서] | 작음: LiveKit Cloud가 SIP·미디어, 우리는 에이전트 워커만. KAT 쪽 허용 IP를 LiveKit 대역으로 제한 [문서] | 큼: 자체 설치(단일 서버 "mini" 가능 [문서]) + **유료 라이선스 필요** "Self-hosted jambonz requires a software license key", 체험 30일·동시 10 [문서 https://docs.jambonz.org/self-hosting/licensing], 가격 비공개 |
| 단가 | KAT 요금만 | KAT 요금 + VPS(**확인 못 함**) + AI | KAT 요금 + LiveKit: Build 무료(에이전트 1,000분·SIP 1,000분 포함), Ship $50/월, 초과 에이전트 $0.01/분·SIP $0.004/분 [문서 https://livekit.com/pricing] + AI | KAT + 서버 + 라이선스(비공개) + AI |
| 1인 운영 | 맞음, 단 핵심 요구 미충족 | 버거움(보안·교환기 지식) | **맞음** | 버거움(라이선스·자체 운영) |

(E) 그 밖: Twilio·Daily(Pipecat)는 국내 070 번호가 아니라 제외. LiveKit 자체 설치는 SIP 서버·Redis까지 직접 운영해 (B)와 부담이 비슷해 1인에는 비추천(자체 설치 요구사항은 **확인 못 함**).

## 5. 결론
**추천 (C)**: 근거 사슬이 모두 코드·실통화로 이어진다 — KAT↔LiveKit Cloud 양방향 통화 시험(KAT 문서) → LiveKit SIP가 발신 다리 DTMF를 방으로 보냄(livekit/sip 코드) → `WarmTransferTask`가 운영자를 따로 두고 우리가 옮길 때만 합침, 실패는 AI 복귀(agents 코드). 남는 일은 ① `connect_to_caller`를 운영자 신원의 DTMF `1`로만 부르게 서브클래스, ② 2명·60초 대기열, ③ 10분 타이머, ④ 합류 뒤 AI 세션 종료로 운영자 구간 미기록.
**대안 (B)**: "1번 보장"과 대기열은 가장 단단(교환기 C 코드)하지만 서버 보안·AI 음성 파이프라인·복귀 이음새를 1인이 맡아야 한다. (C) 시험에서 KAT→LiveKit 발신 다리 DTMF가 안 오면 (B)로 간다.

**가입 뒤 시험 순서(사람이 할 것)**
1. LiveKit Cloud Build(무료) 가입, KAT 콘솔에서 SIP 트렁크 1개 생성 → `kat-sdk/examples/python/livekit_sip.py inbound/outbound` 실행.
2. 070으로 걸어 에이전트가 받는지, 첫마디가 들리는지.
3. 운영자 010으로 발신(`call`) → **운영자 휴대폰에서 1을 눌러 `sip_dtmf_received`가 `participant.identity`와 함께 오는지**(가장 중요한 미검증 항목).
4. `WarmTransferTask`(ringing_timeout=15) 시험: 안 받기·거절·음성사서함 각각 손님이 AI로 돌아오는지, 운영자가 아무것도 안 누르면 손님이 연결되지 않는지.
5. 운영자 화면에 070이 표시되는지(발신번호 = 프로젝트 번호여야 함 [KAT 문서]).
6. (B)를 볼 경우: 시험 VPS에 Asterisk + KAT 예제 설정 → `FollowMe` 수락 1번 시험.

**여전히 확인 못 함**
- KAT 트렁크 → LiveKit 발신 다리에서 운영자 휴대폰 DTMF(RFC 4733)가 실제로 전달되는지(KAT 실통화 시험은 음성만 언급).
- 운영자 010 휴대폰의 DTMF가 이동통신망 → KAT 구간에서 RFC 4733로 바뀌어 오는지.
- `WarmTransferTask`로 옮긴 뒤 AI 세션을 끊고 운영자·손님만 남기는 정확한 코드(예제는 AI가 방에 남는지 불명확).
- LiveKit Cloud의 한국 근처 리전·지연, 국외 처리(개인정보처리방침) 영향.
- jambonz 라이선스 가격, Asterisk Queue에 "1번 수락"을 붙인 실제 설정 예, Vocode·Bolna·Retell/Vapi의 넘기기 코드.
