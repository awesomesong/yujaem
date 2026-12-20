# KAT Cloud로 yujaem 고객센터 전화 만들기: 자체 AI 상담원(가) vs 미디어 스트림 + 우리 서버(나)

조사일: 2026-12-20 (모든 URL을 이날 열어서 확인). 가입·통화 시험은 하지 않았고, 공개 문서·OpenAPI 1.16.0·SDK 저장소만 봤다.
요구사항 원본: `docs/spec.md` 수용 조건 9, 만드는 순서 15, `docs/decisions/0006-support-center-routing.md`.

주요 출처(뒤에서는 짧은 이름으로 부른다)
- [API] https://katcloud.kr/docs/api (API 문서 한 페이지, 절 이름을 함께 적음)
- [LLMS-API] https://katcloud.kr/llms-api.txt
- [LLMS-FULL] https://katcloud.kr/llms-full.txt
- [OPENAPI] https://katcloud.kr/openapi.json (version 1.16.0)
- [PRICING] https://katcloud.kr/llms-pricing.txt
- [VOICE] https://katcloud.kr/docs/voice (음성 에이전트 SDK)
- [RECIPE] https://katcloud.kr/docs/recipes/contact-center
- [TESTS] https://katcloud.kr/docs/tests
- [SDK] https://github.com/katcloud-kr/kat-sdk

---

## 1. 결론부터

**추천: (나) 미디어 스트림 수신 + 우리 상시 서버(KAT SDK `MediaStreamServer`)를 쓰고, 번호의 받는 방식을 「웹훅이 결정」(WEBHOOK)으로 둔 뒤 대체 받는 곳(fallbackMode)을 KAT 자체 상담원(AI_AGENT, 접수만)으로 두는 (다) 섞기 구성.**

이유:
- (가)는 spec의 핵심 조건 다섯 가지를 못 채운다.
  - 운영자가 안 받으면 AI로 돌아오지 않는다: "아무도 받지 않으면 통화가 끝나고 AI 에이전트로 돌아가지 않습니다" [LLMS-FULL] 「직원 연결(넘길 번호)은 몇 개까지 넣나」
  - 운영자에게 먼저 용건을 들려주고 1번을 눌러야 잇는 기능이 문서에 없다
  - 대기 순번 안내가 없다
  - 통화 상한이 최대 8분이다: "maxCallSeconds — 최대 통화 시간(초, 30~480)" [OPENAPI] `CreateAiAgentRequest`
  - 녹음 없이는 대화록이 오지 않는다: "sttAI … 녹음한 통화에만 있습니다" [API] 「CALL_COMPLETED」
- (나)는 이 다섯 가지를 KAT가 공식으로 제공한다.
  - 넘기기 API에 `timeoutSec`, `onFail: resume`, `mode: warm`이 있다 [API] 「통화 중 넘기기」
  - 대기·순번 안내·10분 상한·대화록은 우리 서버가 소켓을 쥐고 있으니 직접 만들 수 있다
- (다)의 대체 받는 곳은 우리 서버가 죽었을 때를 대비한 것이다. 우리 웹훅이 늦거나 실패하면 KAT 자체 상담원이 받아 접수만 한다: "주소가 없거나 늦거나 응답이 틀리면 대체 받는 곳으로 받는다" [API] 「번호별 받는 곳」

감수할 것:
- 상시 서버 1대를 운영해야 한다.
- SDK가 갓 나왔다. 2026-12-04에 만들어졌고, 기여자 2명, 별 0개다.
- 운영자의 키패드 1번이 소켓으로 오는지는 문서에 없다. 그래서 시험할 항목 1순위다.

---

## 2. 요구사항 표

표기: 됨 / 안 됨 / 부분(조건부) / 확인 못 함

| # | 요구사항 | (가) KAT 자체 AI 상담원 | (나) 스트림 + 우리 서버 | 근거 |
|---|---|---|---|---|
| 1 | 첫마디에 AI 고지 + "상담 내용이 기록됩니다" | **됨.** 상담원 `greeting` 600자. 단, 모델이 만들어 말하므로 글자 그대로 나오는지는 보장되지 않는다 | **됨.** 두 가지 방법이 있다. ① 통화 시작 안내 멘트(`CUSTOM_TEXT` 200자, 읽어서 20초 이내, 또는 `CUSTOM_AUDIO` WAV/MP3 20초)를 KAT가 먼저 재생 ② 조립형 pipeline의 `greeting`. 둘 다 글자 그대로 읽는다 | [OPENAPI] `CreateAiAgentRequest.greeting` "수신은 첫 인사 … (600자 이하)"; [OPENAPI] `CallAnnouncementLegRequest` "customText … 200자 이내, 읽어서 20초 이내"; [VOICE] "모델이 쓴 글이 그대로 읽히므로 인사말이나 고지 문구를 글자 그대로 말하게 할 수 있습니다"; [RECIPE] "통화 시작 안내 멘트는 AI 에이전트 통화에서는 나오지 않습니다" |
| 2 | 통화 중 우리 API 호출(행사 검색·FAQ) | **됨.** HTTP 도구·MCP 도구를 상담원 하나에 10개까지. https만, 응답 5초(최대 8초), 32KB까지 읽음. 참고 정보 8,000자, 지시문 8,000자, 매뉴얼 30개×1,500자 | **됨.** SDK `tools`·`mcp_tools`로 우리 함수를 직접 부른다. 크기·시간 제한은 우리가 정한다 | [LLMS-API] 「에이전트」 "통화 중에 모델이 부른다 … 응답은 timeoutMs(기본 5초, 상한 8초) 안에, 32KB 까지 읽는다 … 상담원 하나에 10개까지(AG012)"; [LLMS-FULL] 「AI 에이전트 지시문 · 참고 정보 글자 수」; [VOICE] 「도구 · 끊기 · 사람에게 넘기기」 |
| 3 | 상대가 AI라고 밝혔는지 판단해 분기 | **부분.** 판단과 분기는 지시문으로만 하고 강제할 수 없다. 결과는 기록형 매뉴얼(NOTE)의 `noteFields`에 BOOLEAN/ENUM 칸(예: `caller_declared_ai`)을 두면 INTAKE 웹훅으로 통화 중에 바로 받는다. 넘길 때의 `handOffReason`(자유 글)도 받는다 | **됨.** 판단은 모델이 하더라도 분기는 우리 코드가 한다. 예: 모델이 `declare_ai(true)` 도구를 부르면 서버 상태에 저장하고, 넘기기 함수가 그 값을 검사한다 | [OPENAPI] `ManualNoteFieldRequest` type enum `TEXT, NUMBER, BOOLEAN, DATE, TIME, PHONE, ENUM`; [LLMS-API] 이벤트표 "INTAKE … AI 에이전트가 기록형 접수를 저장·변경·취소할 때 (통화 중 바로)"; [API] 「CALL_RECEIVED」 "data.handOffReason string AI 에이전트가 넘긴 이유" |
| 4 | 010 연결 조건 제어, 넘기기 전에 우리 서버가 허락/거절 | **안 됨(실시간).** 넘기기는 프로젝트(또는 상담원별) 「넘길 번호」를 따르고, 넘기는 순간 우리에게 묻는 훅이 없다. CALL_RECEIVED는 넘긴 뒤 오는 알림이다. 우회책은 둘이다. ① 통화가 시작될 때 CALL_INCOMING 웹훅이 상담원을 고르게 한다(운영 시간·하루 2번·운영자 상태를 보고 "넘김 있는 상담원" 또는 "넘김 없는 상담원"으로 보냄). 다만 통화 도중 운영자 상태가 바뀌는 것은 반영할 수 없고, 상담원별로 넘김을 끌 수 있는지는 확인 못 함. ② 도구가 "연결 불가"를 돌려주면 넘기지 말라고 지시문에 쓴다. 이것도 강제되지 않는다 | **됨.** 넘기기는 우리 서버가 `transfer` 메시지나 API를 보낼 때만 일어난다. 그 직전에 우리 DB(운영 시간, 번호별 하루 2번, 운영자 상태)를 보고 정하면 된다 | [API] 「넘길 번호 (착신전환)」 "손님이 사람을 찾으면 에이전트가 전화를 넘기는 번호입니다"; [API] 「그룹 설정 바꾸기」 "에이전트가 사람을 연결할지는 넘길 번호 설정을 따릅니다"; [API] 「CALL_INCOMING (통화 들어옴)」 응답 `{ "action": "ai_agent", "agentId": 12 }`; [API] 「통화 중 넘기기」 |
| 5a | 운영자 호출 15초 | **됨.** 넘길 번호마다 5~60초(기본 30초), 최대 5개, 합계 180초 | **됨.** `targets[].timeoutSec` 5~60초 | [LLMS-FULL] "번호마다 기다리는 시간은 5~60초(기본 30초)이며 모든 번호의 대기 시간 합계는 180초까지"; [API] 「통화 중 넘기기」 "targets[].timeoutSec … 5~60초 (기본 30), 합계 180초까지". ※ 같은 [API]의 「넘길 번호」 절에는 "넘긴 전화를 60초 안에 받지 않으면 통화가 끊깁니다"라는 옛 문구도 남아 있다. 지난 보고서의 "60초 고정"은 이 문구를 본 것이다 |
| 5b | 받자마자 용건 한 줄 + 1번 눌러야 연결 | **확인 못 함 / 사실상 안 됨.** 자체 상담원의 warm 넘기기나 운영자에게만 들려주는 안내는 문서에 없다 | **부분.** `mode: "warm"`이면 운영자가 받은 뒤 우리 서버가 보내는 음성이 운영자에게만 들리고 손님은 대기음을 듣는다. `transfer.bridge`를 보내면 잇고, `transfer.cancel`을 보내면 손님이 AI로 돌아온다. 그런데 **운영자 쪽 키패드(DTMF)가 소켓으로 오는지는 확인 못 함**: dtmf 예시에는 `"track": "inbound_track"`만 있다. 대신 운영자 음성은 `media.track: "agent"`로 오므로 "연결"이라는 말을 알아듣는 방식은 된다. **주의할 점이 있다:** 아무것도 보내지 않으면 `bridgeTimeoutSec`(1~120초, 기본 30초)가 지난 뒤 자동으로 잇는다. 그래서 확인을 못 받으면 우리가 그 전에 반드시 `transfer.cancel`을 보내야 한다 | [API] 「안내 후 연결 (mode: warm)」 "이때부터 내 서버가 보내는 media 는 직원에게만 들리고, 손님은 대기음을 듣습니다", "직원 음성은 media 로 옵니다. 이때 media.track 이 "agent"", "아무것도 보내지 않고 bridgeTimeoutSec 가 지나면 자동으로 잇습니다"; [API] 「WebSocket 메시지」 Message dtmf 예시 |
| 5c | 못 받거나 거절하면 AI로 복귀 | **안 됨.** "아무도 받지 않으면 통화가 끝나고 AI 에이전트로 돌아가지 않습니다" | **됨.** `onFail: "resume"`. warm에서 cancel하거나 운영자가 먼저 끊어도 `resumed: true` | [LLMS-FULL] 「직원 연결」; [API] 「통화 중 넘기기」 "onFail … "resume" 이면 아무도 받지 않을 때 이 스트림으로 돌아오고", 「안내 후 연결」 "세 경우 모두 resumed: true" |
| 6 | 2명까지 60초 대기, 30초마다 순번 안내, 넘으면 콜백 예약 | **안 됨.** 받는 전화 대기열이나 순번 안내가 문서에 없다(`queueWhenBusy`는 AI 발신에만 있다). 직원 분배는 "예정" 기능이다 | **됨(우리가 구현).** 우리 AI가 소켓을 쥔 채 대기 음성을 내보내고, 30초마다 순번을 말하고, 60초가 지나면 콜백 예약으로 바꾼다. 운영자 상태와 대기 순서는 우리 DB가 정한다. 대기하는 통화도 한 회선씩 쓴다 | [API] 「AI 발신」 "queueWhenBusy … 동시통화 한도가 찼을 때 429 AO013 대신 대기"; [LLMS-API] 「아직 운영에 없는 기능」 "직원 분배: 예정" |
| 7 | 한 통 10분 상한 | **안 됨(최대 8분).** `maxCallSeconds` 30~480초. 운영자에게 넘긴 뒤 구간이 여기에 포함되는지는 확인 못 함 | **부분.** KAT는 받는 스트림에 길이 제한을 두지 않으므로 우리 서버가 600초에 소켓을 닫는다(AI 구간). 운영자에게 넘긴 뒤에는 스트림이 끝나 우리 손을 떠난다. 그 구간을 10분에 끊는 공식 수단은 확인 못 함(`termination` API가 넘긴 받는 통화에도 듣는지 불명) | [OPENAPI] `maxCallSeconds`; [API] 「끝나는 경우」 "timeLimit 초과 MAX_DURATION — (수신은 길이 제한 없음)"; [API] 「통화 중 넘기기」 "직원이 받으면 transfer.answered 뒤에 stop 이 오고 스트림이 끝납니다" |
| 8 | 동의 받고 링크 문자 1건 | **부분.** 그룹 설정 `useSMSTool`을 켜면 상담원이 통화 상대 번호로 문자를 보낸다. 동의를 받는 것, 1건만 보내는 것, 링크 내용은 지시문에 맡기며 강제할 수 없다 | **됨.** 우리 도구 `send_link(eventId)`가 동의 여부와 1건 한도를 검사한 뒤 `POST /message/send`를 부른다 | [API] 「그룹 설정 바꾸기」 "useSMSTool … AI 에이전트가 통화 중 통화 상대 번호로 문자를 보낼 수 있게 합니다. 보낸 문자에는 문자 요금이 붙고"; 링크 거절 코드 [LLMS-FULL] "CH007 … 차단된 단어나 링크가 포함되어 발송할 수 없습니다" |
| 9 | AI 구간 대화록·요약을 녹음 없이, 운영자 구간은 기록하지 않음 | **안 됨(녹음 없이는).** API로 오는 대화록 `sttAI`·요약은 "녹음한 통화에만" 있다. 받아쓰기는 녹음을 켜야 켤 수 있고, 켜면 음성이 국외 AI 사업자로 가며 분당 20원이다. 녹음은 운영자 구간(`sttDirect`, `recordings.direct`)도 함께 남기므로, 운영자 구간을 남기지 않으려면 통화마다 지우는 API를 불러야 한다(한 건 삭제는 녹음 전체를 지움). 콘솔의 「에이전트 대화 기록」이 녹음 없이도 남는지, API로 받을 수 있는지는 확인 못 함. 대신 INTAKE `noteFields`로 "용건 요약" 같은 칸은 녹음 없이 받는다 | **됨.** 대화록을 우리가 만든다: SDK `on_event`로 "들은 말과 한 말을 받습니다". KAT 녹음은 끈다. 넘긴 뒤에는 스트림이 끝나 운영자 음성이 우리 서버로 오지 않는다. warm 안내 구간에서는 운영자 음성이 `track: agent`로 오므로 이 구간은 저장하지 않게 걸러야 한다 | [API] 「CALL_COMPLETED」 "data.sttAI object[] AI 구간 대화 … 녹음한 통화에만 있습니다", "data.sttDirect … 사람 구간 대화"; [API] 「통화 녹음」 "받아쓰기·요약을 켠 경우에만 통화 음성이 국외 AI 사업자에게 전송되고, 처리가 끝나면 지웁니다", "녹음이 꺼진 채로 받아쓰기만 켜면 400 KC107"; [PRICING] "녹음한 통화에 받아쓰기를 켜면 요약도 같은 분만큼 붙어 분당 20원"; [LLMS-FULL] 「통화 기록」 "「에이전트 대화 기록」을 봅니다"; [VOICE] "on_event 로 들은 말과 한 말을 받습니다" |
| 10a | 번호 차단 | **됨.** 그룹 수신 차단 목록 API `GET/POST/DELETE /group/{groupId}/call-blocks`. 걸리면 받지 않음(`caller_blocked`) | **됨.** 같은 API를 쓰거나, CALL_INCOMING에서 `{"action":"reject"}`로 답한다 | [API] 「수신 차단」 "목록에 있는 번호가 걸어 오면 받지 않습니다(종료 사유 caller_blocked )" |
| 10b | 동시통화 10회선 | 둘 다 개인 플랜 10회선. AI 발신·스트림 수신과 한도를 나눠 쓴다 | 같음 | [LLMS-API] 「AI 발신」 "프로젝트 동시통화 한도(기본 10회선, 수신 음성 스트림과 합산)"; [PRICING] "동시통화 10회선". 운영자에게 넘긴 구간이 회선을 하나 더 쓰는지는 문서에서 확인 못 함 |
| 10c | 한도를 넘었을 때 | 자체 상담원이 한도를 넘었을 때의 동작은 확인 못 함. "AI 통화량 초과로 막혔으면 → 사람"이라는 교환기 순서만 있다 | 스트림 수신은 웹훅을 보내지 않고 통화 중 신호로 끊는다(`CAPACITY_EXCEEDED`). 우리는 안내할 수 없다 | [API] 「번호별 받는 곳」 교환기 순서; [API] 「스트림 수신」 "동시 스트림 통화가 다 찼으면 웹훅을 보내지 않고 통화 중 신호로 끊습니다( CAPACITY_EXCEEDED )" |
| 10d | 무응답 요금 | 넘긴 구간은 발신 요금. 운영자가 안 받은 호출에 요금이 붙는지는 확인 못 함 | 스트림 수신은 "받기 전에 끝난 수신 통화에는 통화료가 붙지 않습니다". 넘기기에서 안 받은 경우의 요금은 확인 못 함 | [RECIPE] "넘긴 구간은 발신 통화로 요금이 듭니다"; [API] 「스트림 수신」 |
| 11 | 웹훅 종류·서명·재시도·순서, Vercel(icn1)로 받기 | 공통 | 공통 | 아래 4절 |
| 12 | (나)의 상시 서버·호스팅·지연·SDK | 해당 없음 | 아래 5절 | |
| 13 | API 키 권한·허용 IP, 체험판으로 시험할 수 있는 범위 | 공통 | 공통 | 아래 6절 |

---

## 3. (가)라면 우리 서버가 맡을 부분 (참고. 추천하지 않음)

- CALL_INCOMING 웹훅(5초 안에 응답, 1번만 옴): 운영 시간·번호별 하루 2번·차단을 보고 "넘김 있는 상담원"과 "접수만 하는 상담원" 중 하나로 보낸다. 상담원별 넘길 번호 목록은 [LLMS-FULL]에 "상담원마다 따로 목록을 두면 그 목록을"이라고 있지만, API 스키마(`CreateAiAgentRequest`)에는 넘길 번호 칸이 없다. 그래서 콘솔에서만 정하는 것으로 보인다(확인 못 함).
- HTTP 도구 엔드포인트: 행사 검색, FAQ, 운영자 상태 조회. 헤더 `X-Zerocall-Call-Id`·`X-Zerocall-Caller`로 통화와 번호를 안다 [LLMS-API] 「에이전트」.
- INTAKE·CALL_RECEIVED·CALL_COMPLETED 웹훅을 받아 상담 기록 표에 쌓는다.
- 예산: `PUT /group/{groupId}/budget`. 10분마다 확인하므로 월 3만원 상한을 정확히 맞추지는 못한다 [LLMS-API] "10분마다 확인".
- 남는 공백: 운영자가 안 받으면 AI로 복귀, 1번 누르기, 대기열, 10분, 녹음 없는 대화록. 이 다섯은 (가)로 채울 수 없다.

---

## 4. 웹훅(공통): 종류·서명·재시도·순서와 Vercel에서 받을 때 주의점

- 종류: MESSAGE_RECEIVED, SEND_RESULT, CALL_RECEIVED, CALL_INCOMING, CALL_COMPLETED, RECORDING_COMPLETED/FAILED, INTAKE, AI_OUTBOUND, MEDIA_STREAM, BUDGET, CALL_EVENT, WEB_CHAT_RECEIVED [LLMS-API] 「이벤트 목록」
- 서명: `X-Webhook-Signature: v1=` + HMAC-SHA256(비밀값 `whsec_…` 그대로, `"{timestamp}.{본문 원문}"`), `X-Webhook-Timestamp`, 5분 넘게 차이 나면 거절. 스트림 WebSocket 접속 서명은 `"{timestamp}.{callId}.{streamId}"`다 [API] 「웹훅 서명 검증」 예제 "v1=HMAC-SHA256(비밀값, "<timestamp>.<본문 원문>")", 「WebSocket 메시지」 헤더표
- 성공 판정: "내 서버가 10초 안에 2xx 로 답하면 성공" [API]
- 재시도:
  - CALL_COMPLETED·INTAKE 등: 최대 6번(5초·30초·2분·10분·30분 뒤)
  - MEDIA_STREAM 받는 쪽 상태: 최대 3번(바로·2초·5초 뒤), eventId `{callId}:{type}`
  - CALL_INCOMING(decide)과 media_stream.call.incoming: 1번만, 5초 안에 답해야 한다. 프로젝트별로 10초까지 늘릴 수 있다
  - 출처: [LLMS-API] 「전송·다시 보내기」; [API] "요청하시면 프로젝트별로 10초까지 늘려 드립니다"
- 순서와 중복: 다시 보내므로 순서가 바뀔 수 있다("occurredAt 으로 정렬하세요", CALL_EVENT 절). 다시 보낸 알림도 eventId가 같으므로 중복을 거른다 [API]
- Vercel `icn1`에서 받을 때:
  1. 서명은 원문 바이트로 계산하므로 Next.js 라우트에서 `await req.text()`로 원문을 받은 뒤 검증한다. 예제도 `express.raw`를 쓰고 "통화 완료 알림은 대화 내용이 길 수 있어" limit을 5MB로 둔다 [API].
  2. CALL_INCOMING은 5초 안에 한 번만 오므로 콜드 스타트와 DB 조회 시간이 위험하다. 실패하면 대체 받는 곳으로 가니 fallbackMode가 꼭 있어야 한다.
  3. 국외 IP 차단 GL011은 **API 전체가 아니라 문자·알림톡 발송만** 해당한다: "국외 IP에서 문자와 알림톡 발송(`POST /chat`, `POST /message/send`, MCP 발송 도구)만 403 GL011" [LLMS-API] 「API 개요」. `icn1`이 국내로 판정되는지는 확인 못 함(시험 필요).
- 미디어 스트림 서명 비밀값: MEDIA_STREAM 웹훅을 프로젝트에 저장하면 스트림 접속 서명도 프로젝트 비밀값으로 바뀐다 [LLMS-API] 「웹훅」 `PUT /group/{groupId}/webhook`.

---

## 5. (나)를 고르면: 서버 구성·비용·지연·SDK

### 상시 서버가 필요한 이유
- 통화 하나가 WebSocket 하나다. AI 구간이 최대 10분이고, 대기 60초가 여기에 더해진다.
- Vercel은 이제 WebSocket을 받지만 "the connection closes when the function reaches its maximum duration"이다. Hobby의 최대 실행 시간은 300초다(https://vercel.com/docs/functions/websockets, https://vercel.com/docs/functions/limitations "Hobby: 300s default and maximum. Pro and Enterprise: 300s default, 800s maximum"). 이 저장소는 Hobby 기준으로 cron을 적어 두었다(`docs/tech/collection.md` 27줄). 그래서 10분 통화가 끊긴다. Pro(800초)라면 시간은 들어가지만, 배포할 때 기존 연결이 옛 배포에 남고 메모리 요금이 연결 시간만큼 붙는다(위 문서 "Even an idle WebSocket counts toward Provisioned Memory usage").
- KAT SDK `MediaStreamServer`는 포트를 여는 독립 서버다. "KAT Cloud 는 공인 wss:// 주소로만 접속합니다. 서버 앞에 TLS 를 처리하는 프록시(nginx, 로드밸런서, 터널)를 두거나" [VOICE]

### 구성안
1. 070 번호의 받는 방식은 `WEBHOOK`, `fallbackMode: AI_AGENT`([API] 「번호별 받는 곳」). 대체 상담원은 넘길 번호가 없는 "접수만" 상담원으로 둔다.
2. Vercel `icn1`의 CALL_INCOMING 처리: 차단·체험 상태를 확인한 뒤 `{"action":"stream","streamUrl":"wss://voice.<도메인>/stream","metadata":{…}}`로 답한다. metadata는 4,096바이트 이하이고 `start.customParameters`로 간다 [API].
   - 대안은 번호에 고정 `streamUrl`을 거는 것이다. 이 경우 stream 설정의 `fallback`(전화번호 목록)과 `fallbackOnStreamClose`로 서버가 죽었을 때를 대비할 수 있다. 다만 대체 대상이 AI가 아니라 전화번호(운영자 010)다 [OPENAPI] `KatNumberRoutingStreamRequest`.
3. 서울 리전의 상시 서버(아래 후보)에 SDK `MediaStreamServer`를 띄운다:
   - 음성 모델 처리기 또는 조립형 pipeline
   - 우리 도구: 행사 검색, FAQ, `declare_ai`, `request_operator`, `send_link`, `book_callback`
   - 넘기기: `call.transfer([{number: 운영자010, timeoutSec: 15}], {onFail: 'resume', warm: true, bridgeTimeoutSec: 20})`. 운영자가 받으면 용건 한 줄을 TTS로 들려주고 확인을 기다린다. 확인을 못 받으면 15초 안에 `cancel_transfer()`
   - 대기열·순번 안내·10분 타이머·대화록 저장(Supabase)
   - 운영자 상태는 운영자 화면(Vercel)과 같은 DB를 읽는다
4. 고지: 통화 시작 안내 멘트(`CUSTOM_AUDIO`)로 "AI 상담원이며 상담 내용이 기록됩니다"를 KAT가 먼저 재생한다. `start` 이벤트는 그 뒤에 온다 [API] "start 통화 음성이 이어졌을 때 한 번 (통화 시작 안내 멘트가 있으면 끝난 뒤)".
5. KAT 녹음·받아쓰기는 끈다(기본값이 꺼짐) [LLMS-FULL] "통화 녹음은 기본으로 꺼져 있습니다".

### 호스팅 후보(서울)와 월 비용
- AWS Lightsail(서울 `ap-northeast-2`): Linux + 공인 IPv4 묶음 $5(0.5GB·2vCPU·1TB), $7(1GB·2TB), $12(2GB·3TB). 지역별 가격표는 따로 없고, 전송량을 절반으로 주는 지역 목록에 서울은 없다. https://aws.amazon.com/lightsail/pricing/ (2026-12-20)
- Fly.io: 서울 리전이 없고 가장 가까운 곳은 도쿄 `nrt`. https://docs.fly.io/reference/regions "| nrt | Tokyo, Japan |"
- Vultr: 가격 페이지가 403이라 확인 못 함.
- KAT 쪽 요금: 수신은 500분 포함 뒤 분당 3원, 넘긴 구간(발신)은 70분 포함 뒤 분당 30원, SMS는 50건 포함 뒤 건당 10원·LMS 32원(부가세 별도) [PRICING]. 미디어 스트림 자체는 "일반 발신 · 수신 통화와 같은 분당 요금" [VOICE].
- 음성 모델 API 요금(OpenAI Realtime·Gemini Live 등을 직접 계약할 때)은 이번에 확인 못 함. 비교용으로 KAT 자체 상담원의 모델 단가는 분당 10원(Qwen3.8 Omni Flash), 30원(Gemini 4 Live), 40원(gpt-realtime-2.1-mini), 140원(gpt-realtime-2.1)이다 [PRICING].
- 월 합계는 이 저장소 규칙대로 `.claude/skills/idea-to-revenue/scripts/unit_economics.py`로 계산한다(이 보고서는 단가만 적음).

### 응답 지연에 영향을 주는 것
- 모델 방식: 말로 듣고 말로 답하는 모델은 G.711을 "변환 없이 그대로" 주고받는다(OpenAI Realtime·Deepgram). Gemini Live는 "16비트 PCM 으로 변환"한다 [VOICE].
- 조립형 pipeline의 글 모델: "전화에서 상대 말이 끝난 뒤 첫 동작까지 Opus 5.5 는 약 11초, Haiku 5.5 는 약 4~6초" [VOICE]. 글자 그대로 고지하는 장점과 지연을 맞바꾼다.
- 서버 위치: KAT 교환기 `pbx.zerocall.kr`(3.37.24.71) [LLMS-FULL] 근처인 서울에 두는 것이 유리하다. 3.37.x가 AWS 서울 대역인지는 확인 못 함.
- 도구 응답 시간: 우리 API가 느리면 그만큼 침묵이 생긴다.
- 끼어들기 처리: `clear`로 재생 대기 음성을 버린다 [API].
- 접속 제한: 접속 5초, 리다이렉트는 따라가지 않음 [API].

### SDK 성숙도와 라이선스
- https://github.com/katcloud-kr/kat-sdk (`gh api`로 확인)
  - 라이선스 MIT, 만든 날 2026-12-04, 마지막 push 2026-12-17, 별 0개, 열린 이슈 0개, 기여자 2명(Soonchanan 23커밋, dropstudio-inc 2커밋)
  - 태그 21개, 최신 릴리스 v0.16.0(2026-12-05)
  - 의존성 없음: "pip install katcloud # … 추가 패키지 없음" [VOICE]
- 예제: `examples/node/realtime-agent.mjs`, `livekit-sip.mjs`, `echo-server.mjs`, `pipeline-agent.mjs`, `webhook-server.mjs`, 그리고 Python판.
  - realtime-agent는 26줄짜리 시작 예제다(OpenAI Realtime + 도구 1개 + `transferTo`).
  - SDK 내장 `transfer_call`은 warm일 때 `onFail: 'resume'`으로 부른다(voice.js 1000줄 `this.call.transfer(this.transferTo, { onFail: 'resume', warm: true, …})`). 그러나 15초 시간 제한, 1번 확인, 우리 허락 검사는 넣을 수 없다. 그래서 넘기기는 SDK 내장 대신 우리 도구에서 `call.transfer()`를 직접 부르는 편이 맞다.
- KAT가 실제 전화로 한 시험 [TESTS]:
  - 2026-12-04 미디어 스트림 → OpenAI Realtime(gpt-realtime-2.1): "대화, 끼어들기. 정상"
  - 2026-12-05 070 → SIP → LiveKit Cloud: 정상. 단, "Node 예제로는 실제 전화를 걸어 보지 않았습니다"
  - 2026-12-06 "AI 상담원 → 안내 후 넘기기 → 직원 휴대폰(010) SDK 0.15.0 … 성공"

---

## 6. 콘솔·API 키와 체험판

- API 키: `x-api-key`. 키는 프로젝트 하나에 묶인다. 호출 한도는 키·API마다 60초에 1,200회다 [LLMS-API].
  - 키마다 권한(`calls`·`agents`·`blocks`·`webhooks` 등), 허용 IP, 쓸 수 있는 번호, 만료를 정할 수 있다. **허용 IP는 필수가 아니다**("비우면 모든 IP 가 됩니다"). 지금은 위반 호출을 막지 않고 기록만 한다 [API] 「키 권한」.
  - 그래서 Vercel처럼 IP가 바뀌는 곳에서도 쓸 수 있다. 서버용 키와 Vercel용 키를 권한별로 나누면 된다.
- 체험판:
  - 기간: 가입 후 7일 또는 포함량(발신 70분·수신 500분·SMS 50건) 중 먼저 닿는 쪽까지. **2026-12-25까지 가입하면 2027-01-01 23:59까지**이고, 그동안 포함량을 다 써도 다 쓴 항목만 멈춘다 [PRICING].
  - 카드가 없으면 분당 30원 이하 모델만 고를 수 있다(AG019) [LLMS-API] 「에이전트」. 즉 (가) 시험은 Qwen·Gemini로 하고, gpt-realtime-2.1-mini(40원)는 카드를 등록해야 한다.
  - 넘기기 시험은 발신 포함량(70분)을 쓴다. 다 쓰면 `TRIAL_LIMIT`으로 실패한다 [API] 「통화 중 넘기기」. 국제 발신은 체험 중 불가 [PRICING].
  - 미디어 스트림과 AI 에이전트는 "기능이 켜진 프로젝트"에서만 된다. 꺼져 있으면 AO020("미디어 스트림은 아직 공개되지 않았습니다")·AG002 오류가 난다 [LLMS-FULL] 오류표, [API] 「에이전트」. **체험 프로젝트에서 미디어 스트림이 켜져 있는지는 가입한 뒤 확인해야 한다.**

---

## 7. 가입 뒤 콘솔에서 먼저 시험할 것 (사람이 할 것)

순서대로 한다. 위쪽이 (나)를 고를 수 있는지 정하는 항목이다.
1. [ ] 체험 프로젝트에서 미디어 스트림 기능이 켜져 있는지: 스트림 수신 설정 저장 시 AO020이 나는지 본다. 꺼져 있으면 KAT에 요청한다.
2. [ ] SDK 에코 서버(`examples/node/echo-server.mjs`)를 임시 wss 주소(터널)로 띄우고 070에 전화해 소리가 돌아오는지, `start` 전에 안내 멘트가 나오는지 본다.
3. [ ] **warm 넘기기 중 운영자 휴대폰에서 1번을 누르면 소켓에 `dtmf` 이벤트(track 값 포함)가 오는지.** 안 오면 "연결" 음성 확인으로 바꾸고 spec 문구를 다시 본다.
4. [ ] warm에서 아무것도 보내지 않으면 `bridgeTimeoutSec`가 지난 뒤 정말 자동으로 이어지는지, `transfer.cancel`을 보내면 손님이 AI로 돌아오는지.
5. [ ] `targets[].timeoutSec: 15`로 운영자가 안 받을 때 `transfer.failed`(NO_TARGET_ANSWERED)와 `resumed: true`가 오는지, 그 호출에 요금이 붙는지(사용량 화면).
6. [ ] 운영자에게 넘긴 통화가 동시통화를 1회선 쓰는지 2회선 쓰는지(「한도·신청」 화면이나 사용량).
7. [ ] 넘긴 뒤 운영자 구간을 `POST /group/{groupId}/media-stream/calls/{callId}/termination`으로 끊을 수 있는지(10분 상한용).
8. [ ] 번호를 `WEBHOOK` + `fallbackMode: AI_AGENT`로 두고, CALL_INCOMING 응답을 일부러 늦췄을 때 대체 상담원이 받는지. `POST /group/{groupId}/numbers/{number}/routing/test`로 먼저 확인한다.
9. [ ] Vercel `icn1` 함수에서 `POST /message/send`가 GL011 없이 나가는지.
10. [ ] 수신 차단 목록에 번호를 넣고 전화했을 때 `caller_blocked`로 끝나는지.
11. [ ] (가)를 비교하려면: 넘길 번호 15초와 안 받을 때 통화가 끝나는지, `maxCallSeconds: 480`, 녹음을 끈 통화의 CALL_COMPLETED에 `sttAI`가 비는지, 콘솔 「에이전트 대화 기록」이 녹음 없이 보이는지.
12. [ ] 웹훅 서명 검증: `python webhook-sign.py send --url … --tamper`로 우리 엔드포인트가 401을 돌려주는지 [TESTS] 「웹훅 서명 확인」.

---

## 8. 확인 못 한 것

- warm 안내 구간에서 **운영자(agent 쪽)가 누른 키패드**가 WebSocket `dtmf`로 오는지. 문서 예시에는 `inbound_track`만 있다.
- 자체 상담원(가)의 warm 넘기기·운영자에게만 들려주는 안내 기능, 상담원별 넘김 끄기, 상담원별 넘길 번호를 API로 정하는 법.
- `maxCallSeconds`에 운영자 구간이 포함되는지. 스트림에서 넘긴 뒤 운영자 구간을 끊는 방법.
- 콘솔 「에이전트 대화 기록」이 녹음 없이 남는지, API로 받을 수 있는지.
- 자체 상담원이 동시통화 한도를 넘었을 때의 동작. 운영자에게 넘긴 구간이 회선을 하나 더 쓰는지.
- 운영자가 받지 않은 넘기기 호출의 요금.
- Vercel `icn1` IP가 GL011에서 국내로 판정되는지. `pbx.zerocall.kr`(3.37.24.71)이 AWS 서울인지.
- OpenAI Realtime·Gemini Live 등 모델을 직접 계약할 때의 분당 요금(이번에 열지 않음). Vultr 서울 가격(403).
- 지난 보고서(`research/support-center/report.md`)의 "운영자가 60초 안에 안 받으면 통화 종료"는 [API] 「넘길 번호」의 옛 문구다. 최신 [LLMS-FULL]은 번호마다 5~60초라고 한다. 다만 안 받으면 끝난다는 점은 같다.
