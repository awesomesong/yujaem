# 브라우저 API 요청: 공통 함수, 응답 구조, 오류 분류

**조사 결론:** 유잼에서는 서버의 성공 본문을 하나로 감싸기보다, 브라우저 조회 함수가 **검증한 데이터를 반환하거나 원인을 구분할 수 있는 예외를 던지는 방식**을 통일하는 편이 변경 범위가 작다. 서버의 오류 본문은 이와 별개다. 채택한 기준은 [브라우저 API 요청과 오류 처리 규격](../../docs/tech/api-request.md)에 있다. 이 조사는 코드 적용 결과가 아니다.

## 1. 공통 요청 함수는 어디까지 맡는가?

| 담당 | 사용 순서와 책임 |
|---|---|
| 기능별 조회 함수 | 검색 조건이나 커서로 URL을 만들고 예상 응답 형식과 Query가 넘긴 `signal`을 요청 함수에 전달한다. |
| 공통 요청 함수 | `fetch`에 신호를 연결한다. 실제 HTTP 상태와 본문 유무·미디어 타입을 확인하고 본문을 한 번 읽는다. 실패하면 확인된 상태·원인을 보존해 전달한다. |
| 기능별 응답 해석 | 파싱된 값이 해당 API의 필드·타입에 맞는지 판단한다. API가 HTTP 200 안에서 업무 실패를 별도로 정의하면 이 단계에서 판정한다. |
| TanStack Query와 화면 | 조회 함수가 반환한 데이터나 예외를 받는다. 추천 숨김, 기존 카드 유지 등 표시 방법은 기능이 결정한다. |

예를 들어 더보기에서는 `queryFn`의 `pageParam`을 커서로, `signal`을 취소 신호로 사용한다. 공통 요청 함수가 받은 JSON을 더보기 전용 함수가 `FeedPage`로 확인해 반환한다. `next: null`은 조회 실패가 아니라 마지막 페이지다. 이는 사용 흐름 예시이며 실제 구현은 기존 `fetch` 방식이다.

[MDN Fetch: 응답 처리](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#handling_the_response)에 따르면 `fetch`는 404도 Response로 반환한다. [취소](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#canceling_a_request)는 본문을 읽는 중에도 발생한다. [TanStack Query Functions](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md)는 실패를 `throw` 또는 거부된 Promise로 전달하도록 요구한다. 따라서 `{data, error}`를 반환하는 SDK를 쓰더라도 조회 함수 경계에서 오류를 예외로 바꿔야 Query가 실패로 인식한다.

## 2. 성공·실패 응답 구조

| 관측한 응답 | 브라우저 처리 후보 |
|---|---|
| 2xx, 약속한 JSON | 기능의 데이터 구조를 확인하고 반환. 결과가 없는 정상 목록은 빈 배열로 유지한다. |
| HEAD, 204, 205 | 본문 파싱을 건너뛴다. 본문 없는 성공이 허용된 Query라면 `null` 등 명시한 값으로 변환한다. Query의 성공값은 `undefined`일 수 없다. |
| 2xx, JSON 필수인데 본문이 비거나 HTML·잘못된 JSON | 정상 빈 목록과 구별되는 응답 형식 오류. 유효한 JSON이지만 필드가 다르면 계약 오류다. |
| 4xx·5xx, 구조화된 오류 | 실제 HTTP 상태를 보존하고 식별 가능한 문제 유형을 추가한다. |
| 4xx·5xx, 빈 본문·HTML·깨진 JSON | HTTP 오류로 유지한다. 부가 설명을 읽지 못해도 원래 상태는 남는다. |

[HTTP 의미론 RFC 9110 §6.4.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-6.4.2), [§8.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-8.3), [§15](https://www.rfc-editor.org/rfc/rfc9110.html#section-15)는 상태와 본문 의미를 규정한다. 모든 성공을 `{data}`나 `{success, data, error}`로 감싸는 것은 애플리케이션 선택이다. 304는 본문 없는 캐시 재검증 응답으로 일반 목록 성공과 의미가 다르다.

**문자열 코드 방식(유잼 선택):** [Microsoft Graph](https://learn.microsoft.com/en-us/graph/errors)는 분기용 `code`와 변경 가능한 설명 `message`를 구분한다. [Supabase Auth](https://github.com/supabase/auth/blob/master/internal/api/errors.go#L76-L92)에는 두 필드를 쓰는 응답 구조가 있다. 유잼의 최상위 두 필드와 대문자 표기는 자체 선택이다.

**비교한 대안:** [RFC 9457 §3 Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html#section-3)다. 채택 시 JSON 미디어 타입은 `application/problem+json`이다.

- `type`: 기계가 판별하는 문제 유형 URI. 생략하면 `about:blank`로 HTTP 상태 이외의 구체적 업무 원인은 알 수 없다.
- `status`: 본문에 제공한다면 생성자가 실제 HTTP 상태와 일치시킨다. 클라이언트가 받은 HTTP 상태가 우선이며 본문 값은 보조 정보다.
- `title`, `detail`: 사람을 위한 요약과 개별 설명. 화면 문구나 프로그램 분기용 코드와 역할이 다르다. `instance`는 개별 발생 건의 식별자다.
- [§3.2 확장](https://www.rfc-editor.org/rfc/rfc9457.html#section-3.2): `code`는 프로젝트가 추가할 수 있는 필드다. `type`과 같은 뜻이면 두 식별자를 따로 관리할 실익이 작다. 수신자는 모르는 확장을 무시한다.

## 3. 오류 코드와 분류 체계

세 가지 질문을 나누면 HTTP 응답을 받지 못한 실패에 가상의 500을 붙일 필요가 없다. 서비스 코드 목록은 [유잼 규격 4절](../../docs/tech/api-request.md)에 둔다.

| 질문 | 값의 의미 | 적용 사례 |
|---|---|---|
| 어디에서 실패했나? | 클라이언트의 `kind` | 취소, 시간 초과, 요청 실행 실패, HTTP 실패, 응답 형식 오류, 데이터 계약 오류 |
| 서버가 어떤 상태를 보냈나? | 실제 응답이 있을 때만 `status` | 401 인증 필요, 403 접근 거부, 404 대상 없음, 503 일시적 서비스 불가 등 |
| 같은 상태 안에서 무엇을 구별해야 하나? | 서버가 정의한 서비스 `code` | 같은 HTTP 상태라도 기능이 서로 다른 처리를 해야 할 때만 구체화 |

취소는 신호의 사유로 확인하고, 시간 초과도 식별 근거가 있을 때만 분리한다. `fetch` 거부만으로 오프라인이나 서버 장애를 단정할 수 없다. 상태를 받은 후 본문 읽기가 취소되면 확인된 상태도 보존할 수 있다. 오류 메시지 문자열보다 유형을 기준으로 처리한다.

## GitHub의 실제 구현 비교

| 경로 | 확인한 방법 | 유잼과 다른 점 |
|---|---|---|
| Supabase Studio [버킷 조회](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/buckets-query.ts#L62-L96) → [handleError](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/fetchers.ts#L253-L300) | 조회 함수가 `signal`을 전달하고 HTTP 오류 값을 발견하면 공통 함수에서 분류한 예외를 던진다. [통신 실패](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/fetchers.ts#L32-L45)는 더 아래에서 처리한다. | 동일 파일의 [기존 fetchGet](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/fetchers.ts#L305-L393)은 오류 값을 반환하기도 한다. 버킷 사례를 저장소 전체 규칙으로 일반화하기 어렵다. |
| Octokit [요청 실행](https://github.com/octokit/request.js/blob/cdc1aa1ebb41f4743809e647298fbba7a07028b9/src/fetch-wrapper.ts#L41-L84) → [상태 및 본문 분기](https://github.com/octokit/request.js/blob/cdc1aa1ebb41f4743809e647298fbba7a07028b9/src/fetch-wrapper.ts#L111-L192) | `signal`을 전달하고 일반 요청에서 304와 400 이상을 래퍼가 예외로 바꾼다. JSON 파싱 실패 시 문자열을 반환할 수 있다. | 범용 SDK는 응답 없는 일부 오류에도 500을 부여한다. 유잼 목록에서는 실제 서버 상태와 구분하고 JSON 전용 계약을 별도로 확인하는 편이 명확하다. |

두 사례의 차이는 오류를 예외로 바꾸는 **위치**다. 두 경로에서 성공 데이터의 업무 스키마까지 자동 검증하는 공통 규칙은 확인되지 않았다.

## 유잼에 대입한 결과

- **추천:** [라우트](../../src/app/search/suggestions/route.ts)는 검색어 없음, 해석 결과 없음, 잡힌 예외 모두 `{suggestions: []}`로 응답한다. [추천 후보 검사](../../src/lib/search/suggest.ts)에서도 개별 실패를 제외한다. 화면을 조용히 유지하는 것과 서버 실패를 정상 빈 결과로 보내는 것은 별도 결정이다. 현재 본문만으로 실패를 복구할 수 없고, 라우트의 catch만 바꿔도 모든 원인이 구분되지는 않는다.
- **더보기:** [라우트](../../src/app/feed/more/route.ts)와 [FeedPage](../../src/lib/feed-db.ts)의 성공 형식은 `{items, next}`다. [브라우저 호출부](../../src/app/feed-parts.tsx)는 비정상 HTTP 상태와 파싱 실패를 같은 catch로 처리하며 `as FeedPage`는 런타임 검증이 아니다. 먼저 실제 HTTP 상태와 응답 해석 실패를 나눌 수 있다.
- **별도 범위:** 오류별 사용자 문구·재시도·캐시 정책은 [TanStack Query 사례 비교](../tanstack-query-patterns/report.md)를 참고한다.

원문과 코드의 정적 비교다. 실제 장애 응답, 배포 환경 동작, 성능은 측정하지 않았다. 서버 액션·수집기·외부 API 전체에 동일한 응답 형식을 적용하는 문제는 범위 밖이다.
