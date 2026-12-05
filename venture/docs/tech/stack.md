# 기술 스택과 구현 방식

1인 창업자와 AI 에이전트가 만들고 운영하므로 서비스 수를 최소로 둔다. 영역마다 아래 공식 문서를 먼저 열고 구현한다. 왜 이 조합인지: `research/기술 스택 검토/report.md`.

## 스택
| 영역 | 쓰는 것 | 이 프로젝트에서 정한 것 | 구현할 때 열 문서 |
|---|---|---|---|
| 앱 | Next.js App Router + TypeScript `strict` | 홈 화면 추가용 manifest만 두고 서비스 워커는 두지 않는다(P1은 푸시·오프라인 없음) | https://nextjs.org/docs/app · https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest |
| 호스팅 | Vercel Pro, 지역 `iad1` | 결제 받기 전 Pro로(Hobby는 비상업 전용). Supabase도 `us-east-1`에 둔다(생성 뒤 못 바꿈) | https://vercel.com/docs/functions/limitations |
| 로그인 | Supabase Auth | 익명 로그인 → 이메일 연결(아래 "로그인 전 사용자"), 익명 로그인에 Turnstile | https://supabase.com/docs/guides/auth/auth-anonymous · https://supabase.com/docs/guides/auth/auth-captcha · https://supabase.com/docs/guides/auth/server-side/nextjs |
| DB | Supabase Postgres + `supabase-js` | 스키마는 Supabase CLI SQL 마이그레이션, 타입은 CLI로 생성. 모든 읽기·쓰기는 서버(Route Handler·Server Action)에서. 사용자 요청은 사용자 세션 클라이언트(RLS 적용)로, 관리자 키(service role)는 웹훅·Cron에서만. 메시지 차감·분당 한도는 Postgres 함수 하나에서 트랜잭션으로. 모든 테이블 RLS를 켜고 기본은 막는다. 함수·RLS 테스트는 pgTAP(`supabase test db`) | https://supabase.com/docs/guides/deployment/database-migrations · https://supabase.com/docs/guides/database/postgres/row-level-security · https://supabase.com/docs/guides/database/testing |
| LLM | 기본 `@anthropic-ai/sdk` Claude Haiku 5.5, 연결 실패 때 `openai` gpt-6-luna(Responses API) | `LLMProvider` 인터페이스에 두 구현. 같은 Zod 스키마를 Anthropic은 `messages.parse()` + `zodOutputFormat`, OpenAI는 `responses.parse()` + `zodTextFormat`으로. 넘어가는 규칙은 아래 "LLM 호출". 키 이름은 `.env.local`의 `CLAUDE_API_KEY_APP`, `OPENAI_API_KEY_APP` | https://platform.claude.com/docs/en/build-with-claude/structured-outputs · https://platform.claude.com/docs/en/build-with-claude/prompt-caching · 스킬 `claude-api` · https://developers.openai.com/api/docs/guides/structured-outputs · https://developers.openai.com/api/docs/guides/prompt-caching |
| 말투 규칙 검사 | `kiwi-nlp`(Kiwi 형태소 분석기 WASM) + base 모델 | 아래 "Kiwi" | https://github.com/bab2min/Kiwi |
| 입력 검증 | Zod | 밖에서 들어오는 데이터(API 요청, LLM 응답, 웹훅, 브라우저 저장소)만 검사하고 타입은 `z.infer`로 뽑는다 | https://zod.dev |
| 결제 | Paddle(우선) / Polar | `PaymentProvider` 인터페이스 뒤에. 구현 규칙: payments.md | Paddle 플러그인 스킬(payments.md) |
| 메일 | Resend | Supabase 사용자 정의 SMTP(가입 코드, 기본 메일은 시간당 2통)와 창업자 비용 알림 | https://resend.com/docs/send-with-supabase-smtp |
| 정기 작업 | Vercel Cron | 오래된 익명 계정 정리, `llm_calls` 합산 비용 알림 | https://vercel.com/docs/cron-jobs |
| 오류 | Sentry | 서버·브라우저 오류. 로그에 키·대화 원문을 남기지 않는다(harness.md 피트니스) | https://docs.sentry.io/platforms/javascript/guides/nextjs/ |
| 분석 | PostHog | 이벤트 목록: experience.md | https://posthog.com/docs/libraries/next-js |
| 화면 | Tailwind CSS v4 + Radix Primitives | 색·글꼴·크기·모서리·간격은 DESIGN.md에서 `npx @google/design.md export --format css-tailwind`로 뽑은 `@theme` 변수, motion·components 값은 DESIGN.md를 보고 CSS로. 교정 시트·대화상자의 접근성은 Radix, 모양은 토큰으로 직접 | https://www.radix-ui.com/primitives |
| 화면 상태 | React 상태 + Server Action | 서버 데이터는 서버 컴포넌트에서 읽고, 채팅방 안 상태만 클라이언트에 | |
| 코드 정리·테스트 | Biome, knip, Vitest, Playwright | 점검 명령과 통과선: harness.md | |

## 한 턴 처리 (서버 함수 하나, 요청·응답)
실시간 연결은 없다. 화면은 응답을 기다리는 동안 "입력 중"을 보이고, 받은 메시지를 시간차를 두고 말풍선으로 띄운다.
1. 메시지 차감·분당 한도 확인(Postgres 함수). 화면이 메시지마다 만든 고유 id로 같은 메시지를 두 번 처리하지 않는다. 차감과 '처리 중' 기록을 한 트랜잭션에 넣는다. 남은 분량이 없으면 대본의 마무리 대사
2. 위기 키워드 검사(코드)
3. 말투 규칙 검사: Kiwi로 끝맺는 어미·`-시-`·님·께서·드리다를 나누고, 상대 나이·관계 규칙표(learning.md 3절)와 맞춰 판정. 끝맺는 어미를 찾지 못하는 등 분석이 불확실하면 판정을 보류하고 말투 표시를 띄우지 않는다
4. LLM 두 번 동시: 채점(오류·어휘 수준·이해·위기·미성년 신호) + 대사(메시지·표정 태그, design/acting/script-format.md). 둘 다 3의 판정을 받는다. 사용자가 쓴 목표 표현은 코드가 대본의 표현 목록과 맞춰 찾는다
5. 생성 뒤 점검: learning.md 3절 규칙, Zod 검사(길이·범위), 대본 상태 줄(design/acting/script-format.md `!`)과 어긋나는 문구. 걸리면 한 번 다시 생성
6. `messages`·`llm_calls` 저장과 '처리 중' 해제 → 응답. 4·5에서 끝내 실패하면 '실패' 표시와 환불을 한 트랜잭션에. 오래 '처리 중'인 기록은 Vercel Cron이 같은 방식으로 정리

## LLM 호출
- thinking은 `{type: "disabled"}`(effort `low`·`medium`·`high`에서만 됨)과 켜 둔 채 effort `low`를 하네스 L2로 비교해 정한다. 켜 두면 thinking이 `max_tokens`를 함께 쓴다
- `temperature`·`top_p`·`top_k`는 보내지 않는다(400). 채점이 같은 답을 내게 하는 것은 스키마의 열거형 칸과 프롬프트
- 응답은 `stop_reason`부터 본다. `refusal`이면 Haiku 5.5는 서버 쪽 대체 모델이 없으므로 미리 쓴 안전 대사로 넘긴다
- 시간 초과·다시 시도: 클라이언트를 만들 때 짧은 `timeout`과 `maxRetries: 1`을 정한다(SDK 기본값은 길고 시간 초과도 다시 시도함). 다시 시도는 SDK 한 층에서만 한다. 값은 워킹 스켈레톤(harness.md 4절)에서 잰 지연으로 정한다
- OpenAI로 넘어가는 때: SDK 다시 시도 뒤에도 서버 오류(5xx), 과부하(529), 시간 초과, 연결 끊김, 호출 빈도 한도(429 rate limit)일 때. 채점과 대사는 실패한 쪽만 넘어간다. 넘어가기는 SDK 오류 종류로 판단하고, 거절은 정상 응답의 `stop_reason: "refusal"`로 따로 판단한다. 거절은 안전 대사로, 요청 오류(400)는 버그로, 지출 한도 도달(429)은 창업자 알림으로 처리하고 넘기지 않는다
- 스키마 규칙(두 SDK 공통): 모든 칸은 필수, 없을 수 있으면 `.nullable()`(OpenAI는 `.optional()`을 거부). 숫자 범위·길이는 Anthropic이 강제하지 않으므로 받은 뒤 Zod로 검사
- OpenAI 경로도 평소에 돈다: 하네스 L2와 매일 계약 테스트(harness.md)를 두 모델로
- OpenAI 쪽: 추론 effort `none`, `temperature` 없음. 프롬프트 캐시는 자동(895토큰에서는 안 걸리고 1,603토큰에서 걸림). 모델 비교 결과: `research/기술 스택 검토/report.md`
- 캐릭터 카드·상황·말투 규칙처럼 안 바뀌는 부분을 맨 앞에 두고 프롬프트 캐시를 켠다(512토큰 이상부터 저장, 읽기는 입력 가격 0.1배). 적중은 `usage.cache_read_input_tokens`로 확인
- 대화 기록은 최근 몇 턴만 그대로, 그 앞은 요약해서 보낸다
- 하네스 L2는 Haiku 5.5와 gpt-6-luna 둘 다로 돌려 같은 통과선을 넘긴다. 못 넘으면 같은 회사의 큰 모델로 올린다
- 첫 인사·정해진 반응은 대본, LLM은 사용자가 자유롭게 답한 턴에만
- 1·3·7일 복습 날짜는 코드로 계산한다. Batch API는 지난 화 요약처럼 바로 보이지 않아도 되는 LLM 작업에만
- 단가와 원가: monetization.md, `research/AI 대화 비용 줄이기/report.md`

## Kiwi
- 모델 파일(`kiwi_model_v0.25.0_base.tgz`, GitHub 릴리스)은 함수에 함께 묶는다(`outputFileTracingIncludes`). 모듈이 올라올 때 한 번 만들고 다시 쓴다
- `loadMultiDict: false`, `loadTypoDict: false`, 분석은 기본 모드. 로컬 측정 처음 불러오기 1.6초·약 740MB, 그 뒤 16문장 20ms. 배포 뒤 첫 요청 시간을 다시 잰다
- 문자 말투(넹·넵·~용 등)는 `userWords`로 등록하고, 판별 예시는 L1 단위 테스트로

## 대본
`docs/content/<방 id>/<화>.md`가 원본. 빌드 때 Zod로 형식을 검사해 JSON으로 묶는다. 대화 기록에는 대본 버전을 함께 저장한다.

## 캐릭터 그림
- 대화 상대 프로필 사진·표정 이모티콘은 `public/`의 정적 이미지. 메시지의 표정 태그에 맞춰 이모티콘을 보낸다
- 내 캐릭터는 2D 프로필 부품 그림을 겹쳐 그리고, 꾸미기 선택은 my_character에 저장
- 사용자가 정한 대화 상대(방, 성별, 나이, 관계 대화는 관계·이름도)와 붙인 그림 세트는 partners에 저장

## 로그인 전 사용자
- 시작 화면 다음부터 Supabase 익명 로그인(`signInAnonymously`)으로 사용자를 만들고, 가입 때 이메일을 연결해 같은 계정으로 바꾼다. 이메일은 메일의 6자리 코드를 가입 화면에 입력해 확인하고, 그 뒤 비밀번호를 붙인다
- 익명 사용자도 `authenticated` 역할이라 RLS에서 JWT `is_anonymous`로 구분한다. 결제는 익명이 아닐 때만
- 남용 방지: Turnstile, 기본 IP 한도 시간당 30회. AI 비용 상한은 익명 사용자에게도 같게. 새 익명 계정으로 사용자별 상한을 피할 수 있어 IP 한도와 전체 상한이 실제 방어선
- 익명 계정은 자동으로 지워지지 않으므로 Vercel Cron으로 오래된 것을 지운다
- 나이 차단 표시는 브라우저 저장소에 남겨 다시 입력을 막는다

## 주요 데이터
users(생년월일 잠금, 검토 상태) · my_character(이름·나이·외형·호칭 기준·꾸미기) · partners(방마다 사용자가 정한 상대, 그림 세트, 높임 단계) · conversations(대본 버전) · messages · learner_items(표현별 단계, 다음 복습일) · subscriptions · usage_counters(비용 상한) · llm_calls(프롬프트 버전, 공급사·모델, 넘어감 여부, 입력·출력·캐시 토큰, 지연, 채점 결과, 다시 생성 횟수: 주간 채점 검수와 원가 재계산에 씀)

## 원칙
- 조사는 이름 받침으로 계산(이에요/예요, 아/야, 이/가, 은/는). 대사 템플릿은 {name}과 조사 자리를 분리해 둔다
- 비용 상한(monetization.md) 넘으면 새 생성 중단 + 알림
- 품질 점검: harness.md, 결제: payments.md
