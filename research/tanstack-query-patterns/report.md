# TanStack Query로 브라우저 API 연동을 어디까지 표준화할까?

**조사 결론:** 공통화할 후보는 요청 실패를 표현하는 방식, 쿼리 키 구성, 캐시 갱신 범위, 화면 상태의 구분이다. 캐시 시간이나 실패 화면까지 한 가지로 정할 근거는 부족하다. 유잼의 첫 페이지와 더보기처럼 서버와 브라우저가 나눠 읽는 경우에는 먼저 어느 쪽 데이터가 화면에 표시되는지 정해야 한다. 아래는 설계 후보이며 확정 규칙이나 구현 결과가 아니다.

## 공식 근거

비교 기준은 유잼의 Next.js 16.5.0 App Router·React 19.3.1·TypeScript 5, 서버 첫 목록과 브라우저의 Fetch 기반 추가 조회다. TanStack 링크는 공식 저장소 main이며 유잼에 설치된 버전을 뜻하지 않는다. 기존 요청·취소 조사에 캐시·재시도·키 원문을 대조했다.

| 질문 | 문서에서 확인한 동작 | 유잼에서 달라지는 판단 |
|---|---|---|
| 서버와 브라우저 중 누가 조회하나? | Next.js [서버·클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components), [데이터 조회](https://nextjs.org/docs/app/getting-started/fetching-data): 서버에서 데이터를 읽고 상호작용할 부분에 전달할 수 있다. [React cache](https://react.dev/reference/react/cache)는 서버 요청 단위다. | 서버가 그린 첫 페이지를 브라우저가 다시 요청할 필요가 있는지 별도로 판단한다. |
| 서버 조회 결과를 브라우저 캐시에 넘길 때는? | [SSR과 Hydration](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/ssr.md)과 [App Router 예시](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/advanced-ssr.md): 서버 요청마다 캐시를 격리하고 미리 읽은 쿼리 상태를 전달한다. 브라우저가 복원한 결과도 최신성 판정에 따라 다시 조회할 수 있다. | 같은 데이터를 서버와 브라우저가 각각 표시하면 브라우저 재조회 후 두 값이 달라질 수 있다. 첫 화면에 필요하다는 사실만으로 Query 캐시 전달이 필요한 것은 아니다. |
| 직접 Effect를 대체할 이유는? | [React useEffect](https://react.dev/reference/react/useEffect#fetching-data-with-effects)는 직접 요청할 때 경합 방지와 캐싱·중복 제거 부담을 설명한다. | 데이터 요청과 화면 끝 감지를 분리한다. IntersectionObserver는 여전히 필요할 수 있다. |
| 어떤 응답이 실패인가? | [Query Functions](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md): 예외 또는 거부된 Promise가 실패다. [취소](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-cancellation.md): 전달받은 signal을 실제 요청에 연결한다. | HTTP 실패를 요청 함수가 변환해야 한다. 200 빈 목록으로 감춘 서버 실패는 클라이언트에서 복원할 수 없다. |
| 무엇을 키로 묶나? | [Query Keys](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-keys.md): 조회 결과를 바꾸는 변수를 키에 포함한다. [Infinite Queries](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/infinite-queries.md): 한 캐시 항목의 페이지들을 관리하고 재조회 시 앞에서부터 순차 조회한다. | 목록 조건과 페이지 커서를 구분한다. 오래된 추가 페이지와 새 첫 페이지가 섞이는 상황을 따로 검토한다. |
| 기본값을 쓰면 무엇이 바뀌나? | [Important Defaults](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/important-defaults.md): 브라우저에서 기본적으로 즉시 stale, 마운트·포커스·연결 복구 시 stale 쿼리 재조회, 실패 시 재시도 3회, 비활성 캐시 기본 5분 보관. | 최신으로 간주하는 시간과 사용하지 않는 데이터를 보관하는 시간은 다르다. 추천의 AI 호출 가능성과 긴 목록의 재조회 비용에 맞춰 각각 판단한다. |

## 규격 초안: 같은 결과를 언제 재사용하고 언제 다시 요청할까?

아래는 브라우저 GET 조회에 한정한 제안이다. [API 규격](../../docs/tech/api-request.md)이 요청 한 번을 해석하고, Query가 그 결과의 재사용과 다음 요청을 담당한다.

### 1. Query Key: 같은 결과를 공유하는 단위

[공식 키 규칙](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-keys.md)은 JSON으로 직렬화 가능한 최상위 배열이다. 객체 속성 순서는 무관하지만 배열 순서와 문자열 내용은 다르면 다른 키다. 기능·조회 종류·결과 조건 순으로 묶으면 [접두사 또는 정확히 일치하는 키](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-invalidation.md)로 갱신 대상을 좁힐 수 있다.

| 조회 | 키 후보 | 같은 키를 써도 되는 조건 |
|---|---|---|
| 추천 | `['search', 'suggestions', search]` | API 규격대로 주소와 키에 같은 검색 문자열을 사용한다. 문자열은 파라미터 순서도 구분하므로 생성 순서를 고정한다. `drop`의 실제 영향은 아래 확인 사항 참조. |
| 추가 페이지 | `['feed', 'more', conditions, firstNext]` | `conditions`는 지역·분야·검색어·제외 조건·검색 상태 `s` 등 [실제 요청](../../src/app/feed/more/route.ts)에 맞춘다. 서버 첫 목록의 다음 커서 `firstNext`가 바뀌면 별도 목록으로 시작한다. |

[무한 조회](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/infinite-queries.md)에서는 `firstNext`가 `initialPageParam`이다. 이후 이동 커서는 `pageParam`으로만 넘긴다. `next: null`이면 종료한다. 첫 경계가 같아도 목록 변경이 가능하므로 커서만으로 최신성까지 보장되지는 않는다. 일반 조회와 무한 조회는 저장 형태가 달라 별도 키로 구분한다.

### 2. 캐싱: 최신성·보관·갱신을 따로 결정

- [기본 동작](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/important-defaults.md): `staleTime`이 지나면 재조회할 수 있는 상태가 된다. 그 시각에 자동 요청하거나 캐시를 지우는 타이머가 아니다. `gcTime`은 관찰자가 사라진 뒤 보관 시간이다. 브라우저 기본 5분을 비교 기준으로 삼고 긴 피드의 메모리와 재방문 요구에 따라 조정한다.
- [서버와 브라우저의 책임](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/advanced-ssr.md): 서버가 첫 목록을 표시하고 브라우저는 추가분만 관리하는 안이 현재 구조에 가깝다. Query 무효화는 서버가 그린 첫 목록을 갱신하지 않는다. 첫 목록까지 바뀐 경우 서버 갱신과 추가분 초기화를 함께 고려한다.
- [무효화](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-invalidation.md): 변경이 한 조건에만 영향을 주면 전체 키와 `exact: true`, 추천 전체에 영향을 주면 `['search', 'suggestions']` 접두사를 사용한다. 기본적으로 일치하는 활성 조회는 백그라운드에서 갱신한다.
- 긴 목록은 재조회 시 저장된 첫 페이지부터 순서대로 요청한다. 추가 조회는 `hasNextPage && !isFetching`일 때만 시작한다. 포커스 복귀 시 모든 추가 페이지를 다시 받을 가치가 있는지는 목록 길이와 최신성 요구를 비교해 정한다.

### 3. 재시도: 같은 요청을 다시 보내면 회복할 수 있는가?

[공식 재시도 규칙](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-retries.md): 브라우저 기본 3회는 최초 포함 최대 4번, 서버 기본은 추가 0번이다. 첫 재시도 판정의 `failureCount`는 0이다. 기본 대기는 1초부터 두 배씩 최대 30초다. `retry: false`는 실패 직후 반복을 끄며 포커스·재연결·화면 끝 감지가 시작하는 새 조회는 별도로 다룬다.

| 요청 결과 | 유잼 후보 | 이유 |
|---|---|---|
| 호출자 취소·정상 빈 결과 | 추가 시도 0회 | 취소는 전파하고 빈 결과는 성공으로 처리한다. |
| `decode`·`contract`, 400·401·403·404 | 같은 조건으로 추가 시도 0회 | 응답 규격이나 입력·권한이 달라져야 하는 경우가 많다. |
| 429 | 대기 지침을 읽을 수 있을 때만 제한적으로 재시도 검토 | 현재 공통 오류 규격에 `Retry-After` 전달이 정의돼 있지 않다. |
| `transport`·`timeout`, 408·500·502·503·504 | 비용이 낮은 GET만 제한적 재시도 후보 | 일시 장애 가능성과 반복 비용을 비교한다. 408·504는 `timeout`이 아니라 `http`다. |

추천은 AI 호출 비용을 고려해 자동 재시도 0회부터, 더보기는 일시 장애에 한해 1회(`failureCount < 1`)부터 비교하는 안이다. 공식 권장 횟수가 아니다. 기존 3초 타이머나 화면 끝 감지가 실패마다 새 조회를 만들면 이 상한이 무의미해진다. 수동 전환 조건까지 한 정책으로 정해야 한다.

## 실제 제품 비교

GitHub 기본 브랜치의 조사 당시 커밋에 링크했다. 별 수는 조회 당시 저장소 전체 기준이며 날짜는 해당 커밋의 UTC 날짜다. 배포 버전이나 해당 화면의 마지막 변경일은 아니다.

별은 저장소의 관심도이지 서비스 이용자 수가 아니다. [Supabase 고객 사례](https://supabase.com/customers)는 VideoGen의 330만 사용자 이전을 공개한다. 이는 플랫폼 사용 규모의 간접 근거이며 Studio 화면 이용자 수가 아니다. cal.diy의 [웹 패키지](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/package.json)는 Next 16.4.3·React 18.2.0·TS 5.9.3이다. 서버 화면 구조는 가깝지만 React 버전과 통신 계층이 다르다.

### 유잼과 버전이 가까운 두 제품

| 제품과 규모 근거 | 선언 버전 | 코드에서 확인한 정책과 적용 한계 |
|---|---|---|
| [Umami](https://api.github.com/repos/umami-software/umami) · 41,116 stars · [2026-12-03](https://github.com/umami-software/umami/commit/71b7be542490e6b7b342e4cf6873af592fbc1833) · [공식 홈페이지](https://umami.is/)는 수천 개 기업이 사용한다고 설명 | [Next 16.4.6·React ^19.3.1·TS ^6.0.3·Query ^5.108.0](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/package.json#L87-L170) | [앱 Provider](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/app/Providers.tsx#L12-L59)는 60초간 최신으로 취급하고 자동 재시도와 포커스 재조회를 끈다. 두 옵션을 따로 설정한 사례다. |
| [Formbricks](https://api.github.com/repos/formbricks/formbricks) · 13,463 stars · [2026-12-28](https://github.com/formbricks/formbricks/commit/55dc188a11c220ae7c99dbba8da8f89db674bbe8) · [공식 홈페이지](https://formbricks.com/)의 Opinodo 자체 호스팅 사례는 응답 수백만 건 | [Next 16.4.5·Query 5.99.2](https://github.com/formbricks/formbricks/blob/55dc188a11c220ae7c99dbba8da8f89db674bbe8/apps/web/package.json#L122-L232) · [React 19.2.6·TS 5.9.3](https://github.com/formbricks/formbricks/blob/55dc188a11c220ae7c99dbba8da8f89db674bbe8/pnpm-workspace.yaml#L36-L78) | [공통 팩토리](https://github.com/formbricks/formbricks/blob/55dc188a11c220ae7c99dbba8da8f89db674bbe8/apps/web/modules/api/lib/query-client.ts#L4-L42)는 수화 직후 중복 요청을 줄이려고 기본 30초를 쓴다. 재시도 함수에 상한 3을 전달한다. 주석은 무응답·5xx·일부 429를 구분한다. 서버 첫 목록을 단순 props로 받는 경우와 구분해야 한다. |

두 제품은 버전과 공통 설정 비교에 사용했다. Umami 화면 원문 조회는 가드 차단으로 중단했고 Formbricks의 실제 호출부와 재시도 함수 내부는 미확인이다. 화면별 키와 페이지 처리 근거는 아래 Studio 사례다.

### Supabase Studio: 브라우저가 관리하는 버킷 목록

[Supabase](https://github.com/supabase/supabase/commit/f526656890a0f4dc2d9d42cc3bc07010ace9551c) · 116,573 stars · 2026-12-29 · [React Query ~5.104.3](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/package.json#L77-L78). [TanStack Router 연동](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/router.tsx#L1-L46) 사례로 Next.js RSC 근거와 구분한다.

- [화면](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/components/interfaces/Storage/FilesBuckets/index.tsx#L59-L134) → [무한 쿼리](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/buckets-query.ts#L137-L173) → [GET](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/buckets-query.ts#L62-L96). 화면은 pages를 합치고 다음 페이지가 있으며 조회 중이 아닐 때만 추가 요청한다. 초기 로딩, 오류, 성공 후 빈 목록을 구분하고 검색어가 있을 때는 최초 빈 화면을 구분한다.
- [키](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/keys.ts#L1-L25)는 프로젝트와 버킷을 접두사로 두고 검색·정렬·페이지 크기를 붙인다. 이동하는 페이지 번호는 pageParam이다. 유잼은 번호 대신 서버가 준 다음 커서를 사용한다.
- GET에 signal을 전달하고 [공통 오류 처리](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/fetchers.ts#L288-L300)가 분류한 오류를 던진다. [공통 설정](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/query-client.ts#L39-L105)은 staleTime 60초, retryAfter를 반영한다. [버킷 정책](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/buckets-query.ts#L208-L230)은 429를 제외한 4xx와 일부 설정 오류를 재시도 대상에서 뺀다.
- [삭제 화면](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/components/interfaces/Storage/FilesBuckets/DeleteBucketModal.tsx#L34-L94) → [삭제 및 성공 처리](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/bucket-delete-mutation.ts#L15-L71). 해당 버킷 쿼리를 취소·제거하고 프로젝트 버킷 접두사로 목록을 무효화한다. 상세 화면에서는 목록이 비활성이라 해당 범위에 `refetchType: 'all'`을 쓴다. 이 선택은 화면 구조에 따른 비용을 수반한다.

### Cal.com 공개판 cal.diy: 서버 목록과 브라우저 보조 조회

[cal.diy](https://github.com/calcom/cal.diy/commit/f54cedca20f59de526c432f06d26e26ecd71b9ee) · 51,174 stars · 2026-12-25 · [React Query 5.17.19](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/package.json#L81). calcom/cal.com API의 반환 저장소이며 상용판과의 일치 여부는 미확인이다.

- [서버 페이지](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/%28use-page-wrapper%29/%28main-nav%29/availability/page.tsx#L24-L61)가 일정을 직접 읽어 props로 전달한다. 서버 재검증 설정은 3,600초다. [로딩](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/%28use-page-wrapper%29/%28main-nav%29/availability/loading.tsx#L1-L5)과 [오류](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/%28use-page-wrapper%29/%28main-nav%29/availability/error.tsx#L6-L9)는 라우트가, [빈 목록과 카드](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/modules/availability/availability-view.tsx#L125-L152)는 화면이 처리한다.
- 같은 화면의 [행사 유형 보조 조회](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/modules/availability/availability-view.tsx#L80-L96)는 [tRPC와 QueryClient를 공유](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/_trpc/trpc-provider.tsx#L1-L19)한다. [클라이언트 기본값](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/_trpc/query-client.ts#L7-L35)은 staleTime 1초, BAD_REQUEST·FORBIDDEN·UNAUTHORIZED 재시도 제외다. HTTP 숫자 대신 tRPC 오류 분류를 쓴다.
- [일정 삭제](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/modules/availability/availability-view.tsx#L30-L58) 시 이전 쿼리 값이 있을 때만 낙관적으로 갱신하고 실패 시 복원한다. 성공·실패 처리 후 목록 쿼리를 무효화하며 성공하면 [서버 액션](https://github.com/calcom/cal.diy/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps/web/app/%28use-page-wrapper%29/%28main-nav%29/availability/actions.ts#L1-L7)으로 경로도 재검증한다. Query 캐시 변경만으로 서버 props가 갱신된다는 근거는 없다.

## 유잼에 적용할 후보와 범위

| 공통화 후보 | 기능이 결정할 부분 | 과도한 구현을 피할 기준 |
|---|---|---|
| 요청 함수가 signal을 전달하고 HTTP 상태, 서버가 준 서비스 코드, 통신 실패, 응답 해석 실패, 사용자 취소를 구분 | 엔드포인트별 응답 형태와 어떤 실패를 화면에 보일지 | 현재 서버가 제공하지 않는 오류 원인은 알 수 없음으로 남긴다. 실제 API 하나로 확인한 뒤 공통 타입 범위를 정한다. |
| 결과가 같은 요청은 같은 키를 쓰고 목록·상세·사용자 범위를 구분 | 추천은 검색어·지역·분야와 실제 반영되는 조건, 더보기는 검색 상태와 첫 페이지 경계까지 검토 | 추천 클라이언트는 drop을 보내지만 현재 라우트는 이를 직접 사용하지 않는다. 전달값과 실제 응답 영향은 별도로 확인한다. |
| 재시도 가능 여부와 중단 조건을 공통으로 판정 | 호출 비용, 멱등성, 하위 SDK 재시도, 포커스·재연결 시 재조회 여부 | 사례의 1초·30초·60초 중 하나를 전역 기준으로 고를 근거는 없다. |
| 첫 로딩·성공한 빈 결과·기존 데이터가 있는 추가 요청·실패를 구분 | 추천은 조용히 숨김, 더보기는 기존 카드 유지 등 기능별 표현 | 한 가지 공통 화면보다 상태별 표시 책임을 먼저 정한다. |
| 변경 성공 시 영향받는 조회와 캐시 소유자를 명시 | 상세 제거·목록 재조회·서버 재검증 중 실제 화면에 필요한 것 | Query 도입만으로 기존 저장 로직이나 서버 캐시가 대체되지는 않는다. |

### 첫 적용 전에 결정할 차이

1. **추천:** [추천 라우트](../../src/app/search/suggestions/route.ts)는 예외를 빈 목록으로 반환한다. 화면에서 추천을 숨기는 요구와 내부 오류 감지는 별개다. 성공한 빈 추천과 일시 장애를 같은 기간 캐시해도 되는지 결정해야 한다.
2. **더보기:** [첫 페이지](../../src/app/feed-results.tsx)는 서버, [추가 페이지](../../src/app/feed-parts.tsx)는 브라우저가 읽는다. 실패 후 끝이 계속 보이면 3초마다 재시도한다. [오류 화면 명세](../../docs/design/briefs/error-states.md)의 수동 재시도와 차이가 있다. 자동 횟수와 수동 전환 시점을 정해야 한다.
3. **데이터 변경:** [저장 상태](../../src/components/saves-provider.tsx)는 항목별 직렬화와 세션 변경 처리가 이미 있다. 실제 변경 한 건이 영향을 주는 서버 목록·브라우저 상태를 표시한 뒤 무효화 필요성을 판단한다.

## 조사 한계

- 공통 설정을 비교한 제품은 네 곳이며 화면까지 추적한 사례는 Studio와 cal.diy다. 제품별 실제 트래픽과 유잼의 유사성은 확인하지 못했다. Bulletproof React·Dub·Twenty·추가 후보 Immich는 조회 차단으로 사용 여부를 판정하지 않았다. [React 공식 원문](https://github.com/reactjs/react.dev/blob/main/src/content/reference/react/useEffect.md)은 클라이언트 캐시의 한 예로 TanStack Query를 들고 요청 중복 제거와 응답 캐싱을 설명한다.
- Cal.diy의 tRPC 내부 키 직렬화와 보조 조회 오류 화면, Studio의 실제 SSR 실행은 미확인이다. 코드 경로를 비교했으며 네트워크 요청 수, 응답 지연, 비용, 캐시 적중률은 측정하지 않았다.
- [공통 요청·오류 규격](../../docs/tech/api-request.md)과 별개로 캐시 시간, 자동 재시도 횟수, 재방문 시 복원 범위는 미정이다. 패키지 도입과 동작 변경은 이번 조사 범위 밖이다.
