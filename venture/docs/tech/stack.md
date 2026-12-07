# 기술 스택과 구현 방식

1인 창업자와 AI 에이전트가 만들고 운영하므로 서비스 수를 최소로 둔다. 영역마다 아래 공식 문서를 먼저 열고 구현한다. 분야별 수집 출처와 이용 조건은 `research/자동 수집 출처/report.md`.

## 스택
| 영역 | 쓰는 것 | 이 프로젝트에서 정한 것 | 구현할 때 열 문서 |
|---|---|---|---|
| 앱 | Next.js App Router + TypeScript `strict` | 피드는 서버 컴포넌트에서 첫 화면을 읽고, 더 불러오기만 클라이언트에서 | https://nextjs.org/docs/app |
| 호스팅 | Vercel | 사용자가 한국에 있으므로 함수 지역과 Supabase 지역을 서울로 맞춘다(지역 코드는 구현 때 공식 문서에서 확인) | https://vercel.com/docs/functions/limitations |
| 로그인 | Supabase Auth | 저장할 때만 카카오·구글·네이버 소셜 로그인. 카카오는 기본 제공자, 네이버는 기본 목록에 없어 Custom OAuth/OIDC Provider로 붙인다. 로그인 전 저장: `signInWithOAuth`의 `redirectTo`를 `/auth/callback?next=<지금 주소>&save=<item_id>`로 보내고(콜백 주소는 Supabase Redirect URLs에 등록), `app/auth/callback/route.ts`가 `exchangeCodeForSession(code)` 뒤 `save`가 uuid이고 visible 항목이면 saves에 넣고(이미 있으면 그대로) `next`로 보낸다. `next`는 우리 사이트 안 경로(`/`로 시작, `//` 아님)만 받는다. 돌아온 화면은 Toast '저장했어요' | https://supabase.com/docs/guides/auth/social-login · https://supabase.com/docs/guides/auth/social-login/auth-google(콜백 예시) · https://supabase.com/docs/guides/auth/server-side/nextjs |
| DB | Supabase Postgres + `supabase-js` | 스키마는 Supabase CLI SQL 마이그레이션, 타입은 CLI로 생성. 모든 테이블 RLS를 켜고 기본은 막는다. 관리자 키(service role)는 수집 작업에서만 | https://supabase.com/docs/guides/deployment/database-migrations · https://supabase.com/docs/guides/database/postgres/row-level-security · https://supabase.com/docs/guides/database/testing |
| 검색 | Supabase Postgres + PGroonga | 단어는 `items`의 `title`·`place_name`에 PGroonga 인덱스를 걸고 `&@~`로 찾는다(`create extension pgroonga with schema extensions`). Supabase 문서는 일본어·중국어만 예로 들므로, 한국어 문장 몇 개('전시회를', '독서모임')로 걸리는지 조각 7 첫 테스트에서 확인하고 안 맞으면 토크나이저를 PGroonga 문서에서 고른다. 검색도 `status = visible`이고 `ends_on`이 비었거나 한국 시간 오늘 이후인 것만(하루 한 번 수집의 '끝난 것 내리기'가 돌기 전에 끝난 행사도 빠지게) | https://supabase.com/docs/guides/database/extensions/pgroonga · https://pgroonga.github.io/tutorial/ |
| 자연어 검색 | Claude API(`@anthropic-ai/sdk`), 모델 `claude-opus-5-5`, effort `low` | 검색어가 단어 하나·둘이면 조건을 AI로 바꾸지 않고 단어 검색만. 그 밖에는 서버 함수에서 `client.messages.parse` + `zodOutputFormat`으로 문장을 조건 `{category, sido_code, sigungu_code, date, keywords}`과 추천 `[{text, 조건}]`으로 한 번에 받고, 조건으로 단어 검색과 같은 쿼리를 부른다. 문장에 없는 칸은 `null`로 두고 검색할 때 지금 고른 분야·지역으로 채운다. `date`는 '오늘·내일·이번 주말·다음 주말·이번 주·다음 주·이번 달' 같은 상대 값이나 특정 날짜(해를 말하지 않으면 월·일만)로 받고, 검색할 때마다 한국 시간(`Asia/Seoul`) 오늘을 기준으로 실제 날짜로 바꾼다. 월·일만 있으면 오늘 이후 가장 가까운 그 날짜로 바꾼다. 결과 목록과 추천 건수는 저장하지 않고 검색할 때마다 DB에서 새로 센다. 스키마는 `maxItems`를 못 쓰므로 추천 3개는 프롬프트로 말하고 코드에서 앞 3개만 쓴다. 추천마다 조건으로 무료 항목 수를 세어 1개 이상만 보인다. 단어 검색은 결과를 먼저 보이고 추천만 받는 호출을 뒤에 보낸다. AI는 조건과 검색 문장만 만들고 항목 글은 쓰지 않는다. AI 비용과 기다리는 시간을 줄이려고, 받은 조건·추천(행사 목록은 아님)은 `search_cache` 테이블에 정규화한 검색어(앞뒤 공백·문장부호 빼기, 연속 공백 하나로, 영문 소문자)와 프롬프트 버전을 키로 저장하고, 같은 키가 오면 AI를 부르지 않는다. 누가 검색했는지(사용자 id·기기)는 저장하지 않고 모든 사용자가 같이 쓴다. 프롬프트·스키마를 바꾸면 버전을 올린다. AI가 실패·거절(`stop_reason`)하면 단어 검색으로 결과를 낸다. AI 호출은 인터페이스 뒤에 두고 테스트는 가짜 구현. 키 `ANTHROPIC_API_KEY`는 서버에만, 월 지출 한도는 사람이 Claude Console에서 정한다 | https://platform.claude.com/docs/en/build-with-claude/structured-outputs · https://github.com/anthropics/anthropic-sdk-typescript |
| 수집 | Vercel Cron이 출처별 수집 함수를 부름 | 흐름·출처별 규칙·테이블은 `collection.md` | https://vercel.com/docs/cron-jobs |
| 입력 검증 | Zod | 밖에서 들어오는 데이터(API 요청, 수집한 응답)만 검사하고 타입은 `z.infer`로 뽑는다 | https://zod.dev |
| 오류 | Sentry | 서버·브라우저 오류, 수집 실패 | https://docs.sentry.io/platforms/javascript/guides/nextjs/ |
| 분석 | PostHog | 저장·원문 클릭, 검색어·검색 뒤 누른 항목, 7일 재방문, 본 분야·지역, 피드를 내린 깊이, 나가기 전 마지막 행동 | https://posthog.com/docs/libraries/next-js |
| 화면 | Tailwind CSS v4 + Radix Primitives | 색·글꼴·간격은 `venture/design/DESIGN.md` 토큰만. `npx @google/design.md export --format css-tailwind`로 Tailwind 테마를 만들고 생성 파일은 손으로 고치지 않는다 | https://www.radix-ui.com/primitives |
| 코드 정리·테스트 | Biome, knip, Vitest, Playwright | 점검 명령과 통과선: harness.md | |
