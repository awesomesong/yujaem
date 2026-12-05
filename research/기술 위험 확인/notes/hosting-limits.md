# 호스팅·플랫폼 한도 확인 (음성 한 턴 기준)

확인일 2026-12-05. 대상 흐름: 녹음(≤15초) → 서버 → Azure 발음 평가/STT → 채점 LLM → 대사 LLM → Azure TTS(+viseme) → 브라우저. 오디오 형식·지연은 다른 조사에서 다룬다.

## 1. Vercel Functions 한도

- 최대 실행 시간(Fluid compute): Hobby 300초(기본=최대), Pro 기본 300초·최대 800초, 1800초는 베타 [공식] https://vercel.com/docs/functions/limitations
- 메모리: Hobby 2GB/1vCPU, Pro 최대 4GB/2vCPU [공식] 같은 페이지
- 요청 본문 4.5MB 기본(20MiB는 공개 베타, Pro 4GB 메모리 필요). 응답 본문 4.5MB, 스트리밍 응답은 예외. 넘으면 413 [공식] 같은 페이지
- 15초 녹음은 16kHz 16bit 모노 WAV로 약 480KB, Opus면 더 작다. 4.5MB 한도에 걸리지 않는다 [추론: 비트레이트 × 15초]
- 스트리밍: Route Handler에서 스트림 응답 가능, 최대 실행 시간 안에서 계속 보낼 수 있다 [공식] https://vercel.com/docs/functions/streaming-functions
- WebSocket: 들어오는 연결을 함수가 직접 받는 기능이 모든 플랜에서 공개 베타(2026-06-22 시작), Fluid 필요, 최대 실행 시간에 도달하면 끊김. Next.js는 `@vercel/functions` 3.10+의 `upgradeWebSocket()` 우회로 사용 [공식] https://vercel.com/docs/functions/websockets , https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections
- 함수에서 밖으로 WebSocket을 여는 것(예: Azure Speech SDK)은 문서에 언급 없음. Node.js API 전체 지원이라고만 적혀 있다 [공식: limitations "Full Node.js coverage"] → 가능할 것으로 보나 미확인 [추론]
- 지역: 새 프로젝트 기본 `iad1`(워싱턴 D.C., AWS us-east-1). Hobby 1개 지역, Pro 최대 5개(Fluid 표에는 "Up to 3"로 서로 다름), 함수별 지역 지정 가능. "DB와 같은 지역에 두라" [공식] https://vercel.com/docs/functions/configuring-functions/region , https://vercel.com/docs/regions , https://vercel.com/docs/fluid-compute
- 콜드 스타트: Fluid는 Node 20+ 바이트코드 캐시(운영 배포만)와 운영 배포 사전 예열, 한 인스턴스가 여러 요청 동시 처리 [공식] https://vercel.com/docs/fluid-compute. 2025-04-23 이후 새 프로젝트는 Fluid 기본 [공식] 같은 페이지
- 과금: Active CPU는 I/O 대기 중 멈추지만 Provisioned Memory는 LLM·Azure 응답을 기다리는 동안에도 과금 [공식] https://vercel.com/docs/functions/usage-and-pricing . iad1 $0.128/CPU시간, $0.0106/GB시간 (sin1 $0.160, fra1 $0.184) [공식] 같은 페이지
- Hobby 포함량: Active CPU 4시간, 메모리 360GB시간, 호출 100만, Fast Origin Transfer 10GB. 넘으면 팀 전체 배포가 일시정지(503)되고 저절로 풀리지 않음 [공식] https://vercel.com/docs/plans/hobby , usage-and-pricing
- Hobby 상업 사용: 약관 "You shall only use the Services under a Hobby plan for your personal or non-commercial use." [공식] https://vercel.com/legal/terms (4. Hobby Plan). → 결제를 받는 순간 Pro 필요
- Pro: 월 $20(1좌석 포함, $20 사용 크레딧 포함), 기본 지출 알림 $200 [공식] https://vercel.com/docs/plans/pro-plan

## 2. 음성 처리를 어디서 돌리나

### (a) Vercel 함수 하나가 전 단계를 지휘
- 오디오가 서버를 지나므로 길이(초)를 서버가 직접 재고, Azure 호출 전에 사용량·비용 상한을 검사하고 차감할 수 있다 [추론: 서버가 Azure 키를 쥐고 호출 횟수·길이를 안다]
- Azure 짧은 오디오 REST: 발음 평가는 30초 이하, 최종 결과만, 청크 전송 권장(지연 감소) [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short
- Azure 실시간 STT 동시 요청 S0 기본 100(조정 가능), F0 1 [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits
- TTS S0 기본 30 TPS, F0 60초당 20건. 같은 지역 여러 리소스는 같은 백엔드라 효과 없음. 표준 음성 429는 대부분 해당 지역의 그 음성 용량 부족 → "음성의 본래 지역" 사용 권장 [공식] 같은 페이지
- viseme 이벤트는 Speech SDK `VisemeReceived` 이벤트로 받음. ko-KR은 Viseme ID만, blend shapes는 미지원 [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme , language-support?tabs=tts
- 응답 후 사용량 기록은 `waitUntil`로 응답 뒤에 처리 가능 [공식] fluid-compute 페이지

### (b) 브라우저가 Azure에 직접 + 서버가 짧은 토큰 발급
- STS 토큰은 리소스 키를 교환해 받고 10분 유효, 9분 재사용 권장. 토큰은 발급한 엔드포인트 전체에 쓰인다(기능·길이 제한 없음) [공식] rest-speech-to-text-short "Authentication"
- 공식 샘플은 키 노출 방지를 위해 서버에서 토큰 발급, 운영에선 토큰 엔드포인트에 사용자 인증을 붙이라고 권함 [관행: Azure-Samples/AzureSpeechReactSample, 2026-07 보관 처리] https://github.com/Azure-Samples/AzureSpeechReactSample
- 실제 Next.js 학습 앱들의 토큰 라우트는 사용자 확인·한도 없이 토큰을 내준다 [관행: siranshen/small-talk `app/api/azurespeech/token/route.ts`("TODO: Authenticate request"), Orenoid/BabelDuck `src/app/api/tts/route.ts`, stanford-oval/ovalchat `src/pages/api/get-speech-token.ts`]
- Azure 쿼터는 리소스 단위라 사용자별 한도는 직접 만들어야 한다 [공식: quotas 페이지 "per resource"]
- 판단: 직접 연결이면 서버가 아는 것은 "토큰을 몇 번 줬나"뿐이고 실제 사용 초는 브라우저 자기 신고다. 토큰 하나로 10분간 STT·TTS를 마음대로 쓸 수 있어 사용자별 월 분량·$150 상한을 서버에서 강제할 수 없다. 막을 수 있는 건 "남은 분량이 있을 때만 토큰 발급 + 발급 횟수 제한"으로 손실을 10분 × 사용자 수로 묶는 정도 [추론: 위 공식 사실 + 관행 코드]
- 이득: 스트리밍 인식으로 녹음 중에 인식이 진행되어 지연이 줄 수 있다 → 지연 조사 담당과 맞춰 볼 것 [추론]

### (c) Supabase Edge Functions
- 메모리 256MB, 벽시계 Free 150초·Pro 400초, CPU 워커당 2초(비동기 I/O 제외), 요청 유휴 150초 [공식] https://supabase.com/docs/guides/functions/limits
- 기본은 사용자와 가장 가까운 지역에서 실행. DB 왕복이 많으면 `x-region`으로 DB 지역에 고정 권장 [공식] https://supabase.com/docs/guides/functions/regional-invocation
- 들어오는 WebSocket 서버·나가는 WebSocket 모두 가능 [공식] https://supabase.com/docs/guides/functions/websockets
- 호출 포함량 Free 50만, Pro 200만 후 100만당 $2 [공식] https://supabase.com/pricing
- 판단: 기능상 가능하지만 Next.js 앱 코드와 런타임(Deno)이 갈라지고, 2초 CPU 한도에 오디오 변환을 넣으면 걸릴 수 있다. Vercel 한 곳보다 나은 점이 없다 [추론]

## 3. 지역 배치

- Supabase 프로젝트 지역은 생성 후 바꿀 수 없다(새 프로젝트로 이전해야 함). us-east-1, eu-central-1, ap-southeast-1, ap-northeast-2 등 [공식] https://supabase.com/docs/guides/platform/regions
- Azure Speech: eastus는 실시간 STT·신경망 TTS·HD 음성 모두 지원, koreacentral·southeastasia·westeurope도 STT·TTS 지원 [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions . 음성 데이터는 리소스 지역에서 저장·처리 [공식] 같은 페이지
- Anthropic: `inference_geo` 기본 "global"(어느 지역에서든 추론), "us"는 1.1배 가격. 엔드포인트가 어디서 응답하는지·지역별 지연은 문서에 없음 [공식] https://platform.claude.com/docs/en/manage-claude/data-residency
- Azure 지역 간 왕복 지연 P50(2026-07-30 기준 30일) [공식] https://learn.microsoft.com/en-us/azure/networking/azure-network-latency : East US↔West Europe 85ms, East US↔Southeast Asia 224ms, East US↔Korea Central 185ms, Southeast Asia↔Korea Central 68ms, Southeast Asia↔Japan East 72ms, West Europe↔North Europe 17ms
- 판단: 한 턴 안에서 서버↔Supabase(사용량 확인·차감 여러 번), 서버↔Azure 2회, 서버↔Anthropic 2회가 차례로 일어난다. 이것들이 대륙을 건너면 회당 85~225ms가 쌓여 0.5~1초 이상 늘어난다. 반면 사용자↔서버 왕복은 턴당 1~2번뿐이다. 그래서 백엔드를 한 지역(미국 동부)에 모으고 사용자 거리 비용은 한 번만 내는 편이 낫다 [추론: 위 지연 표 + 호출 순서]
- 추천 조합: Vercel `iad1` + Supabase `us-east-1` + Azure Speech `eastus` + Anthropic global. 동남아 사용자는 서버까지 왕복 ~220ms를 턴마다 1~2번 더 낸다 [추론]
- Vercel의 iad1·cle1·pdx1이 가장 싸다 [공식] usage-and-pricing

## 4. Supabase 한도

- Free: DB 500MB, Storage 1GB, 이그레스 캐시 5GB·비캐시 5GB, 업로드 50MB, MAU 5만, 1주 비활성 시 일시정지 [공식] https://supabase.com/pricing
- Pro: $25/월, Storage 100GB 후 $0.0213/GB, 이그레스 각 250GB 후 비캐시 $0.09·캐시 $0.03/GB, MAU 10만 후 $0.00325, 비활성 정지 없음, 지출 상한 기본 켜짐 [공식] 같은 페이지, https://supabase.com/docs/guides/platform/manage-your-usage/egress
- Storage CDN: 공개 버킷이 캐시 적중이 높고, 비공개 버킷은 사용자마다 권한 확인이라 적중이 낮다. 오래 안 읽히면 지역 캐시에서 빠진다 [공식] https://supabase.com/docs/guides/storage/cdn/fundamentals
- Smart CDN은 Pro 이상 자동. 서명 URL은 토큰마다 캐시 키가 달라 매번 새로 만들면 캐시가 안 데워진다. 사용자별 제한이 필요 없는 정적 파일은 공개 버킷 권장 [공식] https://supabase.com/docs/guides/storage/cdn/smart-cdn
- 캐시 TTS 크기: 48kbps MP3면 한 줄(3초) 약 18KB, 1만 줄 약 180MB. Free 1GB 안 [추론: 비트레이트 계산]
- 익명 로그인: IP당 시간당 30회(조정 가능), CAPTCHA/Turnstile 권장, 자동 삭제 없음(30일 지난 익명 사용자 삭제 SQL 예시 제공), 남용 시 DB 크기 부풀리기 위험 [공식] https://supabase.com/docs/guides/auth/auth-anonymous , https://supabase.com/docs/guides/auth/rate-limits
- 기본 메일 발송은 프로젝트당 시간당 2통. 사용자 정의 SMTP나 Send Email 훅으로 늘린다 [공식] rate-limits 페이지 → 가입 6자리 코드 메일은 SMTP 없이는 사실상 막힌다
- MAU는 "청구 주기에 로그인하거나 토큰을 갱신한 서로 다른 사용자" [공식] https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users
- 판단: 익명 사용자마다 같은 AI 상한을 주면, 새 익명 계정(IP당 시간당 30개)을 만들어 상한을 우회할 수 있다. 사용자별 상한만으로는 부족하고 IP·기기 단위 한도와 전체 $150 상한이 실제 방어선이다 [추론: 익명 로그인 한도 + stack.md 정책]

## 확인 못 한 것
- Vercel 함수에서 밖으로 WebSocket(Azure Speech SDK) 연결의 제약 여부와 실측 지연
- Vercel Pro 다중 지역 수: 지역 페이지 "5", Fluid 표 "Up to 3"로 공식 문서끼리 다름
- Vercel 공정 사용 페이지의 "commercial" 정의 목록(화면 구성요소라 본문 추출 실패). 약관 문장으로 대신함
- Anthropic API의 실제 응답 지역과 미국 동부 기준 왕복 지연
- 익명 사용자가 Supabase MAU에 들어가는지(문서에 명시 없음)
- ko-KR 신경망 음성이 eastus에서 429 없이 충분한 용량을 갖는지(문서는 "본래 지역" 권장만 함). koreacentral 대안 실측 필요
- 서명 URL 캐시 응답이 캐시 이그레스로 잡히는지(공식 답 없음)
