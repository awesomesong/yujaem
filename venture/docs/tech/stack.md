# 기술 스택과 구현 방식

1인 창업자와 AI 에이전트가 만들고 운영하므로 서비스 수를 최소로 둔다. 영역마다 아래 공식 문서를 먼저 열고 구현한다. 분야별 수집 출처와 이용 조건은 `research/자동 수집 출처/report.md`.

## 스택
| 영역 | 쓰는 것 | 이 프로젝트에서 정한 것 | 구현할 때 열 문서 |
|---|---|---|---|
| 앱 | Next.js App Router + TypeScript `strict` | 피드는 서버 컴포넌트에서 첫 화면을 읽고, 더 불러오기만 클라이언트에서 | https://nextjs.org/docs/app |
| 호스팅 | Vercel | 사용자가 한국에 있으므로 함수 지역과 Supabase 지역을 서울로 맞춘다(지역 코드는 구현 때 공식 문서에서 확인) | https://vercel.com/docs/functions/limitations |
| 로그인 | Supabase Auth | 저장할 때만 카카오·구글·네이버 소셜 로그인. 네이버가 기본 제공자 목록에 있는지 구현 때 공식 문서로 확인하고, 없으면 대안을 stack.md에 먼저 적는다 | https://supabase.com/docs/guides/auth/social-login · https://supabase.com/docs/guides/auth/server-side/nextjs |
| DB | Supabase Postgres + `supabase-js` | 스키마는 Supabase CLI SQL 마이그레이션, 타입은 CLI로 생성. 모든 테이블 RLS를 켜고 기본은 막는다. 관리자 키(service role)는 수집 작업에서만 | https://supabase.com/docs/guides/deployment/database-migrations · https://supabase.com/docs/guides/database/postgres/row-level-security · https://supabase.com/docs/guides/database/testing |
| 수집 | Vercel Cron이 출처별 수집 함수를 부름 | 출처마다 `Source` 인터페이스 구현 하나. 같은 항목을 두 번 넣지 않게 출처 id로 겹침을 막는다 | https://vercel.com/docs/cron-jobs |
| 입력 검증 | Zod | 밖에서 들어오는 데이터(API 요청, 수집한 응답)만 검사하고 타입은 `z.infer`로 뽑는다 | https://zod.dev |
| 오류 | Sentry | 서버·브라우저 오류, 수집 실패 | https://docs.sentry.io/platforms/javascript/guides/nextjs/ |
| 분석 | PostHog | 저장·원문 클릭, 7일 재방문, 본 분야·지역, 피드를 내린 깊이, 나가기 전 마지막 행동 | https://posthog.com/docs/libraries/next-js |
| 화면 | Tailwind CSS v4 + Radix Primitives | 색·글꼴은 디자인 방향(QUESTIONS.md D1)이 정해진 뒤 | https://www.radix-ui.com/primitives |
| 코드 정리·테스트 | Biome, knip, Vitest, Playwright | 점검 명령과 통과선: harness.md | |
