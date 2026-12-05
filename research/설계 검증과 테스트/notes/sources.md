# 설계 검증과 테스트 — 원자료 노트

조사일: 2026-12-06. 모든 항목은 아래 URL을 직접 열어 읽은 뒤 의역했다(원문 인용 아님).
대상 구조: Next.js + Supabase(Postgres) + LLM API. 한 턴 = Postgres 함수로 쿼터 차감 → 형태소 분석(WASM) 규칙 검사 → LLM 2회 병렬(JSON 스키마 출력) → 생성 후 검사 → 저장. Anthropic 실패(5xx/529/타임아웃) 때만 OpenAI로 넘김, 안전 거절 때는 넘기지 않음. 결제는 Paddle 웹훅.

표기: [공식] 제품·플랫폼 공식 문서 / [1차] 개념을 만든 사람·조직의 원문 / [실무] 실무자 글·블로그

---

## 1. 설계 검증 방식

### ADR — Michael Nygard 원문 [1차]
https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- 형식: 제목 / 맥락(기술·조직 사정을 중립적으로) / 결정(능동태 "우리는 ~한다") / 상태(제안·승인·폐기·대체됨) / 결과(좋은 것·나쁜 것 모두).
- 이유: 근거가 기록되지 않으면 나중 사람은 결정을 맹목적으로 따르거나 맹목적으로 뒤집는다. 둘 다 위험.
- 작게: 큰 문서는 읽히지도 갱신되지도 않는다. 결정 하나에 1~2쪽.
- 번호는 재사용하지 않고, 뒤집힌 결정은 지우지 않고 "대체됨"으로 표시하고 새 기록을 링크.
- (참고: 이 저장소 문서 규칙은 "지난 기획은 지우고 git에서 찾는다"라서 Nygard식 '대체됨' 보존과 충돌한다. ADR을 쓴다면 이 차이를 정해야 함.)

### adr.github.io [1차]
https://adr.github.io/
- ADR = 아키텍처상 중요한 결정 하나와 그 근거·트레이드오프. 모이면 결정 로그.
- Nygard 템플릿, Y-statement(Zdun 외) 등 소개. 쓰는 시점에 대한 명시적 규칙은 없고 "품질에 측정 가능한 영향을 주는 결정"이 대상이라는 함의.

### Google 디자인 문서 — Malte Ubl [실무, Google 내부 관행 소개]
https://www.industrialempathy.com/posts/design-docs-at-google/
- 목적: 바꾸기 싼 시점에 설계 문제를 일찍 찾기, 합의, 보안·프라이버시·관측성 같은 횡단 관심사 점검.
- 구성: 맥락·범위 / 목표와 비목표 / 설계(트레이드오프 중심, 코드는 거의 없음) / **검토한 대안(가장 중요한 절인 경우가 많음)** / 횡단 관심사. 작은 변경은 1~3쪽 미니 문서.
- 쓰지 말아야 할 때: 답이 하나뿐이라 트레이드오프가 없을 때, 대안·근거 없이 구현 설명서일 뿐일 때, 빠른 프로토타입이 더 나을 때(프로토타입 자체가 설계 근거가 됨).

### Squarespace RFC "Yes, if" [실무, 회사 엔지니어링 블로그]
https://engineering.squarespace.com/blog/2019/the-power-of-yes-if
- 새 시스템이나 큰 변경에 RFC. 템플릿에 대안·선행 사례, 의존성, 운영 작업 절이 있어 잘못된 가정을 드러냄.
- 승인자는 "예" 또는 "아직"만. 리뷰어는 거절 대신 "이렇게 하면 승인"을 말함(조건부 승인).

### Pragmatic Engineer — RFC·디자인 문서 모음 [실무]
https://blog.pragmaticengineer.com/rfcs-and-design-docs/
- 문서는 테스트를 쓰는 것처럼 가정을 미리 드러내는 수단. Uber는 서비스용 템플릿에 SLA·의존성·부하 테스트 절을 따로 둠.
- 초기 팀은 속도를 위해 의무화하지 않는 경우도 있음(incident.io 예).

### 피트니스 함수 — Thoughtworks [1차, 개념 제안 조직]
https://www.thoughtworks.com/insights/articles/fitness-function-driven-development
- 아키텍처 목표(복원력, 보안, 관측성, 준수)에 얼마나 가까운지 재는 자동 테스트. TDD를 비기능 품질로 넓힌 것.
- 예: 배포 중 오류율 1% 미만, 트랜잭션 10초 안, 로그에 개인정보 없음, 평문 비밀값 없음, 취약 라이브러리 없음.
- CI 파이프라인에 게이트로 넣고 실패하면 다음 단계로 못 감.
- 책 『Building Evolutionary Architectures』 원문은 열지 않음(유료).

### 워킹 스켈레톤 [원문 확인 실패, 2차 자료만]
- Cockburn 본인 페이지 https://alistair.cockburn.us/walking-skeleton/ → 404. c2 위키 https://wiki.c2.com/?WalkingSkeleton → JS 렌더링이라 본문 못 읽음.
- 검색 결과(2차): 주요 구성 요소를 가늘게 연결해 한 가지 최소 작업을 처음부터 끝까지 실제로 돌리는 구현. 버리는 프로토타입이 아니라 제품 코드. 최종 구조일 필요는 없고 이후 구조와 기능이 함께 자람. 출처: https://www.mattblodgett.com/2020/09/start-with-walking-skeleton.html, https://gojko.net/2014/06/09/forget-the-walking-skeleton-put-it-on-crutches/ (둘 다 열지 않고 검색 요약만 봄).

### 스파이크 [원문 확인 실패]
- http://www.extremeprogramming.org/rules/spike.html → TLS 인증서 오류로 못 엶. 내용 미확인.
- 트레이서 불릿(『실용주의 프로그래머』)도 원문(책) 미확인.

---

## 2. 테스트 전략

### Practical Test Pyramid — Ham Vocke, martinfowler.com [실무, 영향력 큼]
https://martinfowler.com/articles/practical-test-pyramid.html
- 아래가 넓은 피라미드: 빠른 단위 테스트 많이, 중간 적게, E2E는 아주 적게. 거꾸로 된 "아이스크림 콘"은 느리고 관리 어려움.
- 통합 테스트는 경계(DB, 외부 서비스) 하나씩. 직렬화·역직렬화 코드에 집중.
- 인메모리 DB(H2)는 실제 Postgres와 달라 위험 → 가능하면 실제 의존성을 로컬로 띄워 테스트.
- 외부 API는 WireMock 같은 가짜 서버로. 자동 테스트를 실서비스에 쏘지 않음.
- 가짜는 실제와 어긋날 수 있음 → 계약 테스트로 가짜가 실제 동작과 맞는지 확인.
- 상위 테스트가 잡은 버그를 하위가 못 잡았으면 하위 테스트 추가. 최대한 아래로 내리고 중복 상위 테스트 제거.

### Testing Trophy — Kent C. Dodds [실무]
https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications
- 층: 정적 분석(타입·린트) / 단위 / 통합 / E2E. 통합 테스트에 가장 많이 투자.
- 근거: 테스트는 신뢰(수익) 대비 시간(투자). "소프트웨어가 쓰이는 방식과 닮을수록 신뢰가 커진다."
- 피라미드와 트로피 차이: 통합 비중. 둘 다 E2E는 적게.

### Next.js 공식 테스트 가이드 [공식]
https://nextjs.org/docs/app/guides/testing
- 단위·컴포넌트·통합·E2E·스냅샷 구분. 도구: Vitest/Jest(단위), Playwright/Cypress(E2E).
- async Server Component는 단위 테스트 도구 지원이 부족 → E2E 권장.

### Mocks Aren't Stubs — Martin Fowler [1차]
https://martinfowler.com/articles/mocksArentStubs.html
- 더미 / 페이크(동작하는 간이 구현, 예: 인메모리 DB) / 스텁(정해진 응답) / 스파이(호출 기록) / 목(기대 호출을 미리 정해 검증).
- 상태 검증 vs 행위 검증. 고전파(실제 객체·상태 검증 → 리팩터링에 강함) vs 목파(협력자 목 → 구현에 결합, 잘못된 기대가 실제 오류를 가림).

### Contract Test — Martin Fowler bliki [1차]
https://martinfowler.com/bliki/ContractTest.html
- 외부 서비스용 테스트 더블이 실제 서비스 응답 형태와 여전히 맞는지 확인하는 테스트. 일반 테스트는 더블로 빠르게, 계약 테스트가 표류를 잡음.
- 상대 서비스의 배포 주기를 따르므로 일반 파이프라인 밖에서 하루 1회 정도. 실패는 빌드를 깨기보다 "더블 갱신" 작업과 상대 팀과의 대화를 트리거.
- → Anthropic/OpenAI/Paddle처럼 통제 못 하는 API에 맞는 형태.

### Pact — 맞지 않는 경우 [공식(Pact 문서)]
https://docs.pact.io/ , https://docs.pact.io/getting_started/what_is_pact_good_for
- 소비자 주도 계약 테스트: 소비자가 필요한 요청·응답을 계약으로 남기고 제공자가 검증.
- 맞지 않음: 상대가 Pact를 안 쓸 때(서드파티), 소비자를 특정할 수 없는 공개 API, 제공자 응답 데이터를 통제 못 할 때. → LLM API·Paddle에는 Pact가 아니라 Fowler식 계약 테스트(실제 호출로 형태 확인)가 맞음.

### Supabase DB 테스트 [공식]
https://supabase.com/docs/guides/database/testing
https://supabase.com/docs/guides/local-development/testing/overview
- 두 방식: 앱과 같은 Supabase 클라이언트로 테스트 / pgTAP으로 SQL 테스트(`supabase test db`, 파일은 `supabase/tests/database/*.sql`).
- 각 테스트를 `begin; select plan(n); ... select * from finish(); rollback;`으로 감싸 격리.
- pgTAP 대상: 스키마, RLS 정책, 함수·프로시저, 데이터 무결성.
- RLS: 익명·인증 사용자로 CRUD를 각각 시험하고 "하면 안 되는 것" 음성 케이스 포함. `set local role authenticated;`, `set local "request.jwt.claims"`로 사용자 흉내.
- CI: GitHub Actions에서 Supabase CLI 설치 → `supabase start` → 마이그레이션 → `supabase test db`, PR마다.
- → 쿼터 차감 Postgres 함수는 pgTAP으로 직접 테스트(0 이하로 안 내려감, 다른 사용자 쿼터 못 건드림 등).

### Paddle 웹훅 테스트 [공식]
https://developer.paddle.com/webhooks/test-webhooks
- 웹훅 시뮬레이터: 알림 대상 사용 유형을 "Simulation" 또는 "Platform and simulation"으로 해야 시뮬레이션 이벤트를 받음.
- 단일 이벤트 또는 시나리오(구독 생성·갱신·일시정지·재개·취소, 결제 실패 옵션). 여러 번 재실행 가능, 실패 이벤트 하나만 재전송 가능.
- 시뮬레이션 이벤트에도 `Paddle-Signature`가 붙어 서명 검증까지 시험 가능. 로컬은 ngrok/Hookdeck 터널.
https://developer.paddle.com/webhooks/signature-verification
- 서명: `ts:raw_body`의 HMAC-SHA256을 `h1`과 상수 시간 비교. 원본 바디를 변형하면 안 됨. SDK 기본 허용 시각 차 5초.
https://developer.paddle.com/webhooks/respond-to-webhooks
- 5초 안에 200 응답, 처리는 비동기로.
- 재시도: 샌드박스 3회(약 2분), 라이브 최대 60회(약 2일).
- **전달 순서 보장 안 됨** → `occurred_at`을 저장·비교해 오래된 이벤트가 새 상태를 덮지 않게. **중복 전달** → `event_id`로 처리 여부 확인(멱등).
- → 테스트 케이스로 바로 쓸 수 있는 것: 같은 이벤트 두 번, 순서 뒤바뀐 두 이벤트, 서명 틀림, 바디 변형.

---

## 3. LLM 전용 검증

### Anthropic — 성공 기준 정의 [공식]
https://platform.claude.com/docs/en/test-and-evaluate/define-success (docs.anthropic.com에서 이동)
- 기준은 구체적·측정 가능·달성 가능·관련 있게. 안전도 수치화 가능(예: 1만 건 중 유해 플래그 0.1% 미만).
- 대부분 여러 기준을 동시에(정확도 + 무해 비율 + 지연 시간). 후보 기준: 과제 충실도(엣지 케이스 포함), 일관성, 톤·스타일, 개인정보 보존, 지연, 비용.

### Anthropic — 테스트 만들기 [공식]
https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
- 원칙: 실제 과제 분포를 닮게 + 엣지 케이스(무관·과도하게 긴 입력, 유해·모호한 입력, 사람도 의견 갈리는 경우) / 가능한 한 자동 채점 / **소수 고품질 수작업보다 다수 자동 채점이 낫다.**
- 채점: 코드(정확 일치, 문자열·임베딩 유사도), LLM 채점(리커트, 예/아니오), 사람(비싸서 소수에만).
- LLM 채점 팁: 생성 모델과 다른 모델로 채점, 척도 기준점 명시, 출력 형식 제한("숫자만"), 파싱 결과 검증.
- (긴 페이지라 뒤쪽 약 5만 자는 읽지 않음.)

### Anthropic 엔지니어링 — Demystifying evals for AI agents [공식 블로그]
https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- 실제 실패에서 뽑은 20~50개로 일찍 시작. 수동 출시 전 점검·버그 리포트를 케이스로 전환.
- 모호하지 않게: 전문가 두 명이 같은 판정을 내릴 수 있어야. 정답 예시로 풀 수 있음을 증명.
- 채점기 섞기: 코드(빠르고 객관), 모델(뉘앙스), 사람(다른 채점기 보정).
- "해야 할 때"와 "하지 말아야 할 때"를 모두 테스트(한쪽으로 치우친 최적화 방지).
- 능력 평가(처음엔 낮은 통과율) vs 회귀 평가(거의 100% 유지). 포화된 능력 평가는 회귀 세트로 승격.
- 시도마다 깨끗한 환경. 대화 기록(transcript)을 직접 읽어 채점기 오류 확인. 매 변경·모델 업그레이드마다 CI에서 실행.

### OpenAI — 평가 모범 사례 [공식]
https://developers.openai.com/api/docs/guides/evaluation-best-practices
- "일찍, 자주 평가". 변경마다 실행, 운영 로그에서 케이스를 계속 추가.
- 전문가가 쓴 정답 + 일반·엣지·적대적 케이스로 된 보류(held-out) 세트("골든 데이터셋"이라는 단어는 안 씀).
- 반패턴: 범용 지표(BLEU 등)만 쓰기, 운영과 다른 데이터셋, 느낌으로 판단(vibe), 출시 뒤에야 평가, 자동 점수를 사람 판단으로 보정 안 함.
https://platform.openai.com/docs/guides/evals → https://developers.openai.com/api/docs/guides/evals 로 이동했고, **현재 OpenAI Evals에서 Promptfoo로 옮기는 안내 페이지**로 바뀜. 페이지에 "Evals API와 대시보드는 2026-11-30 종료"라고 적힘. → OpenAI 호스티드 Evals는 이제 선택지가 아님.

### GitHub 실사례
- promptfoo/promptfoo https://github.com/promptfoo/promptfoo [실무, MIT, 별 2.8만] — 선언형 설정으로 프롬프트·모델 평가, 공급자 나란히 비교(Anthropic·OpenAI 등), CI 연동, 레드팀. 페이지에 "이제 OpenAI 소속, 오픈소스 유지"라고 적힘.
  - 단언 종류 https://www.promptfoo.dev/docs/configuration/expected-outputs/ : `is-json`(JSON 스키마 검증 가능), `javascript`(사용자 함수), `llm-rubric`(모델 채점), `not-contains`(부정 접두사), `latency`, `cost`. 가중치·임계값으로 통과 판정, 가중치 0은 지표만 기록.
  - GitHub Action https://www.promptfoo.dev/docs/integrations/github-action/ : `prompts/**` 변경 PR에서 전후 비교해 PR 댓글, `~/.cache/promptfoo` 캐시로 비용 절감. 통과 임계값 강제 여부는 페이지에 없음.
- openai/evals https://github.com/openai/evals [실무, 별 1.98만] — 평가 프레임워크 + 벤치마크 레지스트리. 데이터(JSON)와 YAML 설정만으로 기본·모델 채점 평가 작성. 커스텀 코드 평가는 현재 받지 않음.
- braintrustdata/autoevals https://github.com/braintrustdata/autoevals [실무, MIT, 별 1.1천] — 채점기 라이브러리: LLM 판정(Factuality, Moderation, Translation 등), 휴리스틱(정확 일치, Levenshtein, JSON diff), JSON 유효성. 점수 0~1 + 근거. TS·Python.

### Anthropic 구조화 출력의 한계 [공식] — 생성 후 검사 설계에 직결
https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- 지원 기능 범위에서는 제약 디코딩으로 스키마 준수 보장.
- 그러나 API는 `minimum/maximum/minLength/maxLength` 같은 제약을 강제하지 않음 → SDK 헬퍼(`zodOutputFormat`, `messages.parse`)가 사후 검증. 원시 스키마+`transform:false`면 검증 없음.
- 스키마와 안 맞을 수 있는 경우: `stop_reason: "refusal"`(HTTP 200, 토큰 과금), `stop_reason: "max_tokens"`(잘린 JSON), enum 대소문자 차이(오류 없이 완료).
- 복잡도 한도: 선택 파라미터 합계 24개, 유니온 타입 16개 등. 초과 시 400.
- → 생성 후 검사는 "스키마 파싱 성공"만으로 부족. stop_reason 분기 + 길이 등 제약 직접 검증 + enum 대소문자 무시 비교가 테스트 대상.

---

## 4. 복원력·폴백 검증

### Principles of Chaos Engineering [1차]
https://principlesofchaos.org/
- 정상 상태를 측정 가능한 출력(처리량·오류율·지연)으로 정의하고 가설 세움 / 실제 사건(서버 장애, 잘못된 응답, 트래픽 급증)을 주입 / 운영 환경에서 / 자동화 / 피해 범위 최소화.

### AWS Well-Architected REL12-BP04 [공식]
https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_testing_resiliency_failure_injection_resiliency.html (페이지에 "역사 참고용, 새 지침은 Framework 백서"라고 표시)
- 반패턴: 복원력 있게 설계만 하고 장애 시 전체 동작을 검증 안 함 / 실험을 코드로 관리 안 함 / CI/CD 안팎에서 돌리지 않음.
- **외부 의존성 폴백·페일오버 검증: 서드파티 공급자 접근을 일정 시간 차단하는 사건을 흉내 내라.** 지연 증가, 패킷 손실, DNS 실패도.
- 가설 템플릿: "{장애}가 나면 {워크로드}는 {완화 수단}으로 {지표}를 유지한다."
- 통과한 실험은 CI/CD의 자동 회귀 테스트로 유지. 결과는 기록.

### AWS Builders' Library — Avoiding fallback in distributed systems [공식/1차]
https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems (aws.amazon.com/builders-library에서 이동)
- 폴백은 거의 실행되지 않아 테스트가 어렵고, 잠복 버그가 수개월~수년 숨어 있다가 정작 필요할 때 실패하거나 장애를 키운다.
- 대안: 주 경로 신뢰도를 높이기 / 폴백을 평소에도 실제로 돌리는 페일오버로 바꾸기(두 경로 모두 운영에서 상시 사용) / 재시도율 모니터링.
- → Anthropic→OpenAI 폴백에 직접 해당: 평소에 OpenAI 경로가 실제로 쓰이지 않으면 프롬프트·스키마 차이로 조용히 깨질 수 있음. 정기적으로 OpenAI 경로를 실제 호출하는 평가(같은 eval 세트를 두 공급자로) 가 필요하다는 근거.

### AWS Builders' Library — Timeouts, retries, and backoff with jitter [공식/1차]
https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
- 모든 원격 호출에 타임아웃. 허용 오탐률(예 0.1%)에 맞는 지연 백분위(p99.9)로 정함.
- 계층마다 재시도하면 곱해짐(5계층×3회 = 243배). 한 지점에서만 재시도.
- 지수 백오프 + 상한 + 지터. 부작용 있는 호출은 멱등일 때만 재시도(멱등 토큰). 토큰 버킷으로 재시도 제한.
- → SDK 자체 재시도(아래) + 앱 폴백 + Vercel 함수 타임아웃이 겹치지 않게 설계해야 한다는 근거. 쿼터 차감은 LLM 호출 전이므로 재시도·폴백 시 이중 차감이 없는지 테스트 대상.

### Circuit Breaker — Martin Fowler [1차]
https://martinfowler.com/bliki/CircuitBreaker.html
- 닫힘(통과, 실패 계수) → 임계 넘으면 열림(즉시 실패) → 일정 시간 뒤 반열림(시험 호출 1회).
- 모든 오류가 차단기를 올려서는 안 됨(정상적인 업무 오류는 제외). 상태 변화 로깅, 수동 리셋 가능하게. 호출자에게는 별도 대안 계획 필요.

### Anthropic API 오류·재시도 [공식]
https://platform.claude.com/docs/en/api/errors
- 500 `api_error`(`x-should-retry: false`면 재시도 금지), 504 `timeout_error`(다른 상태 코드로도 옴), 529 `overloaded_error`(전체 사용자 트래픽 과다). 503+overloaded_error는 529가 아니라 일반 5xx로 취급.
- 429는 속도 제한 외에 월 지출 한도 도달도 포함 — 이 경우 `retry-after` 없이 계속 실패.
- SDK 기본 재시도 2회(총 3회), 408/409/429/5xx와 연결 오류·타임아웃 재시도, `retry-after` 없으면 0.5~8초 지수 백오프. **스트림 도중 오류는 SDK가 재시도하지 않음.**
- TS SDK 오류 클래스: 529 `OverloadedError`, 504 `GatewayTimeoutError`, 모든 5xx `InternalServerError`, 클라이언트 타임아웃 `APIConnectionTimeoutError`.
- → 폴백 분기 테스트는 이 오류 클래스별 가짜 응답으로 만들 수 있음. 429 지출 한도는 폴백 대상인지 따로 정해야 함(현재 기획 조건 "5xx/529/타임아웃"엔 429 없음).

### Anthropic 거절 표현 [공식]
https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/handle-streaming-refusals
- **거절은 오류가 아니라 HTTP 200 + `stop_reason: "refusal"`** (+ `stop_details.category/explanation`, 둘 다 null일 수 있음). 오류율만 보는 모니터링으론 안 잡힘 → 별도 신호로 추적.
- 거절 종류 3가지: 스트리밍 분류기(`refusal`), 입력·저작권 검증(400), 모델이 말로 거절(일반 텍스트).
- 거절 뒤에는 문맥 리셋 필요. 문서는 **다른 Claude 모델로 재시도(서버 측 fallback/SDK 미들웨어)** 를 권장함 — 다른 공급자로 넘기라는 말은 없음.
- → "거절이면 OpenAI로 넘기지 않음" 규칙은 HTTP 상태가 아니라 `stop_reason`으로 분기해야 지켜짐. 400 입력 검증 거절도 폴백 대상에서 빠지는지 테스트로 고정 필요. 모델이 말로 거절하는 경우는 스키마 출력에서 어떻게 보이는지 미확인.

---

## 5. AI 코딩 에이전트가 명세로 구현할 때

### Claude Code Best practices [공식]
https://code.claude.com/docs/en/best-practices
- "Give Claude a check to run": 확인할 수단이 없으면 "끝난 것처럼 보임"이 전부이고 사용자가 테스트 스위트가 된다. 테스트 파일·기대 출력·스크린샷을 준다.
- 구체적 프롬프트 예: "재현하는 실패 테스트를 먼저 쓰고 고쳐라."
- "Brainstorm with Claude first": "스펙을 쓸 수 있을 때까지 나를 인터뷰하고 SPEC.md에 써라" → 새 세션에서 SPEC.md로 구현(깨끗한 문맥 + 완료 정의).
- 완료 확인 방법: 프롬프트로("테스트 통과할 때까지"), `/goal`(별도 모델이 매 턴 조건 확인), 작성하지 않은 쪽의 리뷰(`/code-review`, 새 서브에이전트). **증거(실행한 명령과 출력)를 요구**하라. `/verify`로 앱을 실제로 띄워 확인.
- "Review against your spec": 서브에이전트에게 diff를 SPEC.md와 대조해 요구사항 구현·엣지 케이스 테스트 여부를 보게 하고 "스타일은 건너뛰라"고 할 것 — 문제를 찾으라는 리뷰어는 늘 뭔가를 찾아내 과잉 추상화를 부름.
- 결정적 강제: 꼭 지켜야 하는 것은 테스트·타입체크·Stop 훅·CI로(지시문이 아니라).
- 혼자 오래 돌리기 전 질문: 완료 모습을 아는가(목표 조건·스펙·실패 테스트), 스스로 확인할 수 있는가.
- 읽기 전용 리뷰어 서브에이전트 예(`tools: Read, Grep, Glob`)로 스펙 대조.

---

## 열지 못했거나 확인 못 한 것
- Cockburn 워킹 스켈레톤 원문(404), c2 위키(JS 렌더링), XP 스파이크 규칙(TLS 오류), 『실용주의 프로그래머』 트레이서 불릿(책), 『Building Evolutionary Architectures』(책) — 2차 자료·Thoughtworks 글로 대체.
- Anthropic develop-tests·define-success 페이지 뒤쪽 약 5만 자 미독.
- OpenAI 원래 Evals 가이드: 이동 후 Promptfoo 이전 안내로 바뀌어 원래 내용 확인 불가.
- Pact "Should you use Pact?" 별도 페이지는 안 열었고 "what is pact good for"로 대체.
- Uber RFC 원문은 Pragmatic Engineer 요약으로만 확인.
- Netflix 블로그 원문(카오스 몽키)은 열지 않음. principlesofchaos.org만.
- OpenAI의 오류 코드·거절 표현 문서는 열지 않음(폴백 공급자 쪽 동작 미확인).
