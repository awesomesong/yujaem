▸ Worked for 4m 3s • 12:14 AM
• # 유잼 조각 14 — 고객센터 글 창구 구현 조사
조사일 2026-12-21 · 저장소 현황과 공식 문서, GitHub 구현 사례 대조 · 코드 작성 및 실제 서비스 호출 없음
## 1. 결론
Next.js Route Handler + Supabase + Claude + Vercel BotID Basic + 기존 슬랙 알림으로 구성하는 것을 추천한다. 추가 서버, Redis, 별도 고객센터 솔루션 없이 시작할 수 있다.
영역           추천
상담 기록      Supabase Postgres, 전 채널 공통 구조
AI 상담        Claude 구조화 출력 + 공개 피드 조회
웹 대화창      POST Route Handler + Web Streams
문의 남기기    BotID Basic + DB 요청 횟수 제한
AI 에이전트    공개 문의 API + OpenAPI + /llms.txt
운영자         기존 로그인 + 운영자 역할 표
알림           기존 Slack Incoming Webhook
기록 삭제      Supabase Cron + pgTAP
실시간 갱신    화면을 열어 둔 동안 주기적 조회
저장소에서 발견한 중요한 차이
• 현재 작업본에는 Claude 검색 호출 코드가 없다. src/lib/search.ts:1–17은 임시 단어 검색이고, package.json:19–29에도 Anthropic SDK가 없다. docs/STATE.md:3에서도 조각 7이 예정 상태다.
• docs/tech/stack.md:14에 모델·호출·비용 처리 설계는 이미 있다. 조각 7이 먼저 구현되면 그 호출부를 공유하고, 아니면 조각 14에서 공통 호출부를 만든다.
• docs/spec.md:31,63은 고객센터 사람 승인 전이다. 대본은 승인됐지만 화면은 docs/QUESTIONS.md:10 D3에서 시안을 골라야 한다.
• docs/decisions/0006-support-center-routing.md:10–14와 docs/spec.md:37–44를 이전 조사 보고서의 콜백·웹 전화 연결 권고보다 우선한다.
## 2. 데이터와 권한
### 표 설계 제안
표                       저장 내용
support_conversations    상담 한 건, 채널, 상대, 결과, 요약, 시작·종료 시각
support_messages         상담 ID, 순서, 발화자, 본문, 시각
support_inquiries        상담 ID, 문의 내용, 처리 상태, 알림 상태
support_blocks           번호 대조용 값, 가린 번호, 차단 시각·사유
support_operators        Auth 사용자 ID, 권한, 상담 가능 상태
support_usage            요청 ID, 모델, 토큰, 예약·확정 비용, 사용 월
support_rate_limits      익명 식별값, 시간 구간, 횟수
• 채널은 웹·API·전화·문자를 처음부터 수용한다. 메시지는 (conversation_id, sequence)를 고유하게 두고 상담 삭제 시 메시지와 문의도 함께 삭제한다.
• spec의 상담 결과 4종과 문의 처리 상태는 별도로 둔다. 웹 문의 접수를 운영자 연결로 기록하면 실제 연결 통계가 틀린다.
• 방문자는 로그인 없이 서버 API를 통해 자기 상담에만 글을 추가한다. 예측 불가능한 상담용 임시 토큰을 발급하고 DB에는 대조용 해시만 둔다. 상담 UUID만으로 읽기·이어 쓰기를 허용하지 않는다.
• anon의 직접 INSERT도 막는다. 허용하면 Supabase REST API를 통해 BotID와 비용 제한을 우회할 수 있다.
• 모든 표 RLS 활성화, 기본 권한 회수. 운영자는 auth.uid()와 support_operators를 대조하는 비공개 함수로 읽기·허용된 수정만 가능하게 한다. 역할 등록은 관리자만 한다.
• 서버 쓰기는 adminDb()를 제한된 상담 저장 모듈에서만 사용한다. 현행 stack.md:12는 수집 전용이므로 먼저 예외를 문서화한다.
• 근거 src/lib/supabase/clients.ts:1–22, supabase/migrations/20261213000100_saves_savable_only.sql:3–25, docs/tech/collection.md:69,87–90.
### 6개월 뒤 삭제
Supabase Cron이 매일 삭제 함수를 실행하도록 추천한다. 별도 HTTP 엔드포인트 없이 DB 안에서 처리하고 실행 결과를 확인할 수 있다. 기존 Vercel Cron도 가능하며 이때 src/app/api/cron/collect/[source]/ route.ts:98–107의 인증 방식을 따른다.
• 종료 시각 기준 6개월, 미종료 상담은 마지막 활동 시각 기준으로 정리한다. 180일 고정 대신 달력상 6개월을 쓴다.
• 비용 집계에 상담 본문을 남기지 않는다. 차단 번호의 보관 기간과 백업에 남는 기간은 별도 결정이 필요하다.
• pgTAP은 이미 있다. supabase/tests/rls.test.sql:3–32의 트랜잭션·역할 전환·권한 오류·롤백 방식을 사용한다.
공식 근거 https://supabase.com/docs/guides/database/postgres/row-level-security https://supabase.com/docs/guides/cron https://supabase.com/docs/guides/database/testing
## 3. 웹 대화창 AI
### 처리 순서
1. 대본의 첫 줄을 그대로 표시하고 AI 상담·기록 사실을 알린다.
2. 입력과 상담 소유권을 검사하고 요청 횟수 및 월 잔여 비용을 확인한다.
3. Claude가 용건·검색 조건·답변·요약을 구조화해 반환한다.
4. 행사 질문이면 서버가 공개 피드를 조회하고 실제 항목으로 답을 구성한다.
5. 운영자 용건이거나 두 번 답해도 미해결이면 대본의 문의 안내를 표시한다.
6. 메시지와 변경된 요약을 저장한다. 방문자가 문의 남기기를 제출할 때 BotID를 검사한다.
### Claude 호출과 비용
• docs/tech/stack.md:14의 claude-opus-5-5, effort low, client.messages.parse + zodOutputFormat을 공유한다. 공식 모델 목록과 TypeScript 구조화 출력 예시에서 모델과 호출 방식을 확인했다.
• 출력은 intent, route(답변·검색·되묻기·문의), answer, filters, summary로 제한한다. 최종 문의 전환과 미해결 횟수는 서버가 결정한다.
• stop_reason이 end_turn이 아니거나 거절·시간 초과·형식 오류면 안전한 문의 안내로 전환한다. 검색의 공용 캐시에 상담 원문을 넣지 않는다.
• 월 3만원은 상담 전용 DB 한도로 관리한다. 한국 시간 기준 월별로 호출 전에 최대 예상 비용을 원자적으로 예약하고 응답의 실제 사용량으로 정산한다. 재시도·동시 호출·실패 후 미정산 예약도 검사한다.
• Console 지출 한도도 별도 안전장치로 둔다. 원화 환산 기준·가격 변경·과금 단위·검색과의 비용 분리는 출시 전에 확정한다. 상한에서는 AI 호출과 AI 요약 생성을 중단하고 웹 문의만 받는다.
### 스트리밍과 대본
• Next.js 16.5.0 설치본 node_modules/next/dist/docs/app/api-reference/file-conventions/route.md:374–465는 ReadableStream을 Response에 전달하는 예제를 제공한다.
• app/getting-started/mutating-data.md:207, app/guides/server-actions.md:36,92는 서버 액션의 순차 호출과 직렬화된 반환값을 설명한다. 대화는 Route Handler, 운영자 상태 변경은 Server Action으로 나눈다.
• 첫 구현은 진행 상태를 스트리밍하고 검증이 끝난 답변을 전달한다. 구조화 JSON 조각이나 검증 전 모델 문장을 화면에 그대로 흘리지 않는다.
• 대본은 빌드 때 추출한다. package.json:6–9의 기존 사전 실행 방식에 맞춰 공통 말투·웹 고정 문구·FAQ·금지 사항을 서버 전용 자료로 만든다. 누락 시 빌드를 실패시킨다.
• 런타임 파일 읽기도 가능하지만 배포 파일 포함 여부를 관리해야 한다. 설치본 app/api-reference/config/next-config-js/output.md:111–121 참고.
• docs/support/agent-script.md:3–23,36–65와 docs/anti-patterns.md:12–17이 원본이다. 전화 연결·문자 동의 문구는 웹 지시문에서 제외한다.
### 피드 도구와 프롬프트 인젝션
• src/lib/feed-db.ts:37–64의 getFeedPage, src/lib/search.ts:6–17, src/lib/feed.ts:84를 재사용한다. 날짜 범위 필터는 현재 함수에 없어 추가가 필요하다.
• feed-db.ts:79–85의 getItem은 로그인한 사용자의 종료 항목까지 읽을 수 있다. 상담 도구는 공개 클라이언트로 보이는 항목만 조회한다.
• 검색 결과 2~3개를 제목·날짜·장소·검증된 링크로 구성한다. 사용자의 글과 행사 설명은 신뢰하지 않는 자료로 분리한다.
• OWASP LLM01에 따라 모델에 DB 쓰기·임의 URL 호출·운영자 자료 접근 권한을 주지 않는다. 도구 인자·결과·출력 링크를 검증하고 개인정보 재출력과 지시문 탈취 시도를 테스트한다.
공식 문서와 GitHub 실사례 https://platform.claude.com/docs/en/models/overview https://platform.claude.com/docs/en/build-with-claude/structured-outputs https://platform.claude.com/docs/en/api/rate-limits https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/helpers/zod.ts https://genai.owasp.org/llmrisk/llm01-prompt-injection/
## 4. 문의 남기기와 남용 방지
• BotID Basic은 모든 요금제에서 무료다. botid 설치 후 루트 레이아웃의 BotIdClient에 웹 문의 POST 경로를 등록하고 서버에서 checkBotId()를 호출한다. 현재 Vercel 공식 문서는 withBotId 래퍼가 필요 없다고 안내한다.
• isBot이면 403, 검사 장애이면 503으로 저장을 보류한다. API 에이전트 경로는 브라우저 검사를 적용하지 않는다.
• 로컬 기본값은 사람 판정이다. developmentOptions.bypass의 HUMAN·BAD-BOT으로 확인할 수 있다. 자동 테스트는 별도의 가짜 검사기를 주입한다.
요청 제한 방식            판단
Supabase 원자적 카운터    추천. 비용 예약과 함께 관리
Vercel WAF                대량 유입 시 앞단에서 차단
Upstash Redis             트래픽 증가 후 검토
• 초기 제안은 익명 세션당 대화 분당 10회, 문의 시간당 3회, API는 IP별 분당 5회다. 실제 이용량을 보고 조절한다. IP는 짧게 보관하는 대조용 값으로 처리하고 공유망 오탐을 점검한다.
• 연락처 없는 문의가 가능하다. 운영자가 확인하는 신고·개선 요청으로 정의하고 회신을 약속하지 않는다. 자유 입력에 포함된 연락처·주민번호 등은 저장과 AI 전송 전 최대한 가린다.
• 항목 삭제·탈퇴 같은 본인 확인이 필요한 요청은 인증 절차로 안내한다. 개인정보처리방침과 국외 이전의 법적 근거·보호조치는 실제 처리 계약을 확인한 뒤 확정한다.
공식 문서와 실제 Next.js 채팅 구현의 BotID·메시지 저장 사례 https://vercel.com/docs/botid https://vercel.com/docs/botid/get-started https://vercel.com/docs/botid/local-development-behavior https://github.com/vercel/chatbot/blob/main/app/%28chat%29/api/chat/route.ts https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting https://upstash.com/docs/redis/sdks/ratelimit-ts/overview https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029332483
## 5. AI 에이전트용 문의 API
• POST /api/support/v1/inquiries와 public/openapi.json을 제안한다. OpenAPI 3.1.1 JSON에 요청·응답·오류·한도·기록 안내·재시도 규칙을 적는다.
• package.json:28의 Zod 4를 사용한다. strictObject로 알 수 없는 필드를 거절하고 z.toJSONSchema로 문서와 입력 규칙의 차이를 줄인다.
• 인증 없이 첫 질문을 허용하고 후속 질문은 상담용 임시 토큰으로 묶는다. API는 항상 AI 상대이며 사람 요청만으로 운영자에게 넘기지 않는다.
바깥 입력                      처리
잘못된 JSON·빈 글·추가 필드    400
본문 크기 초과                 413
JSON 외 콘텐츠                 415
잘못된 상담 토큰               403
횟수 초과                      429 + Retry-After
동일 요청 재전송               중복 저장·과금 방지
• /llms.txt는 public/llms.txt에 둔다. v2.1 제안 형식에 따라 H1 서비스명, 인용문 요약, 기록·이용 안내, H2별 FAQ·문의 API·OpenAPI 링크 목록을 둔다. 070 번호는 발급 후 실제 번호만 넣는다.
• User-Agent는 참고 신호다. 공개된 제공자 IP 대역과 신뢰 가능한 요청 IP를 대조하고 Vercel의 isVerifiedBot·verifiedBotName을 활용한다. 검증된 AI도 비용·횟수 제한을 적용한다.
• Web Bot Auth는 신뢰할 수 있는 플랫폼의 서명 검증 결과를 받을 때 연동한다. 직접 서명 검증 구현은 후순위다. BotID가 모든 제공자의 서명을 검증한다는 보장은 확인하지 못했다. spec의 서명 판별을 어디까지 충족할지 승인 전에 결정한다.
https://spec.openapis.org/oas/v3.1.1.html https://zod.dev/json-schema https://llmstxt.org/ https://vercel.com/docs/botid/verified-bots https://developers.openai.com/api/docs/bots https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/
## 6. 운영자 화면과 슬랙
• 기존 카카오·구글 로그인과 src/lib/supabase/server.ts:17–42의 getClaims()를 사용한다. 이메일 허용 목록보다 변경에 강한 Auth 사용자 ID 역할 표를 추천한다.
• src/proxy.ts:26–27은 세션 갱신을 맡는다. 운영자 페이지·조회 API·서버 액션 각각에서 권한을 재검사하고 DB RLS를 함께 적용한다.
• 휴대폰에서는 내 상태 → 미처리 문의 → 상담 기록 → 상세 대화록 순으로 제안한다. 상태·번호 차단 기능을 준비하고 울리는 전화·대기는 빈 상태로 둔다. 실제 전화 처리는 조각 15다.
• 화면이 열려 있을 때 15~30초 간격으로 조회하고 복귀하면 즉시 갱신한다. 전화 수신의 즉시성이 필요한 조각 15에서 Realtime을 재검토한다.
• src/lib/collect/alert.ts:5–23의 Alert, slackAlert를 공통 모듈로 분리한다. 문의 저장 성공 후 문의 ID·분류·운영자 화면 링크만 보낸다. 본문과 연락처는 제외한다.
• 알림 실패 시 문의는 유지하고 재시도 상태를 남긴다. docs/tech/collection.md:14, src/lib/collect/broken-text.test.ts:15–20의 가짜 알림 패턴을 따른다.
https://supabase.com/docs/guides/auth/server-side/nextjs https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/
## 7. 파일 구성과 구현 순서
src/lib/support/에 AI·대본·분류·검색·저장·비용·BotID 인터페이스와 가짜 구현을 둔다. 화면은 src/app/support/, src/app/operator/, API는 src/app/api/support/로 나눈다. DB는 기존 supabase/migrations/와 supabase/tests/를 사용한다.
순서    작업                         통과할 테스트
1       승인·시안·스택·입력 계약     문서 검사, 경계 표
2       상담 표·권한·삭제            pgTAP 권한·6개월 경계
3       대본·가짜 AI·피드            Vitest 분류·금지 발언·미해결
4       비용·횟수 제한               동시 요청·상한·월 변경
5       웹 대화창·문의·BotID         Playwright 답변·문의·차단
6       공개 API·OpenAPI·llms.txt    잘못된 입력·대화록·요약
7       운영자·슬랙                  비운영자 차단·알림 실패
8       전체 회귀·보안·화면 점검     L0·L1·L4 전부 통과
• 새 테스트는 src/lib/support/*.test.ts, e2e/slice-14-support.spec.ts, supabase/tests/support.test.sql에 둔다. src/app/auth/test-login.ts:8–11처럼 개발 서버와 로컬 DB에서만 가짜 구현을 허용한다.
• .claude/skills/api-boundary/SKILL.md:12–44의 실패→통과·실행 중 앱 점검을 따른다. 현재 scripts/probe-api.mjs:52–56은 GET만 보내므로 POST 본문·메서드 지원도 추가해야 한다.
• docs/harness/harness.md:14–25,32–44에 따라 pnpm check, pnpm test, supabase test db, 로컬 DB 초기화 후 pnpm test:e2e, 화면·보안 검토를 진행한다. playwright.config.ts:13–19는 휴대폰 390×844와 PC 1440×900이다.
### 끝났다는 점검 — docs/spec.md:63 그대로
> 가짜 AI로 대화창 E2E('AI가 답함' 용건은 답, '운영자에게' 용건은 문의 남기기로), 웹·API 대화록과 요약이 상담 기록에 남는 테스트, BotID에 걸리면 문의가 저장되지 않는 테스트, 문의 API 바깥 입력 테스 > 트, 운영자가 아닌 사람에게 운영자 화면이 열리지 않는 E2E, 6개월 지난 기록이 지워지는 pgTAP, AI 비용 상한에 닿으면 문의 남기기만 되는 테스트
## 8. 구현 전에 결정할 것
docs/tech/stack.md에는 고객센터 AI·비용 한도, BotID Basic, Supabase Cron·상담 서버 쓰기 권한, 공개 OpenAPI·요청 제한, 운영자 역할·Slack 공통 알림을 추가한다. 기존 DB·로그인 행의 수집 전용·저장 전용설명도 함께 수정한다.
질문                             추천안
웹 문의는 연락처 없이 받을까?    회신 없는 확인·신고 접수
API에서 AI가 답하지 못하면?      운영자 문의로 저장, 전화 연결 없음
전화 관련 운영자 화면은?         조각 14는 빈 상태, 15에서 활성화
공개 전 AI 판별 범위는?          제공자 IP·플랫폼 검증 우선, 직접 서명 검증 보류
남은 위험은 상담 원화 비용의 정확한 상한, 자유 입력 개인정보의 국외 처리, 공개 API를 통한 비용 소진, D3 화면 미결정, 조각 7과의 구현 순서다. 070 번호는 docs/STATE.md:15–16상 조각 15 전 준비 사항이므로 조각 14에서 실제 번호를 게시할 수 있는지도 확인해야 한다.
이번 조사는 읽기 전용으로 진행했다. 파일·비밀값·외부 서비스 설정을 변경하지 않았고, 실제 Claude 과금·BotID 배포 판정·슬랙 발송·DB 삭제 실행은 검증하지 않았다.
