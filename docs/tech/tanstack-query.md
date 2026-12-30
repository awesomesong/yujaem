# TanStack Query로 브라우저 조회 관리하기

**같은 조건으로 다시 조회할 때 이전 결과를 바로 쓸 수 있도록 보관하는 곳이 캐시다.** TanStack Query는 어떤 결과를 함께 쓰고, 언제 다시 읽고, 실패하면 다시 시도할지를 관리한다.

이 문서는 유잼에 적용할 연동 가이드다. **공식 동작**은 라이브러리가 제공하는 기능이고, **유잼 규칙**은 이 프로젝트에서 사용하는 방식이다. HTTP 요청·응답 형식은 [API 규격](api-request.md)을 따른다.

## 1. 어떤 조회에 사용할까?

**유잼 규칙** — 서버가 그린 첫 페이지는 서버가 맡고, 브라우저에서 추가로 읽는 데이터에 Query를 사용한다.

| 필요한 데이터 | 사용할 방식 | 관리 범위 |
|---|---|---|
| 피드·검색 첫 화면 | Next.js 서버 컴포넌트 | 처음 보여 줄 카드 |
| 검색 추천 | `useQuery` | 검색 조건 하나에 추천 목록 하나 |
| 피드·검색 더보기 | `useInfiniteQuery` | 같은 목록에 이어 붙일 여러 페이지 |

[서버와 브라우저의 역할](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/advanced-ssr.md#data-ownership-and-revalidation)을 나누면 브라우저가 첫 페이지를 중복 요청할 필요가 없다. 하트 저장은 기존 서버 액션을 사용한다.

## 2. 어떤 결과를 함께 쓸 수 있을까? — `queryKey`

**공식 동작** — [`queryKey`](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-keys.md)는 캐시에서 결과를 찾는 배열이다. 조회 결과를 바꾸는 변수를 키에 포함한다. 예를 들어 같은 검색어라도 지역이 달라지면 추천 목록을 구분해야 한다.

**유잼 규칙** — `[기능, 조회 종류, 결과를 바꾸는 조건, …]` 순서로 쓴다.

| 조회 | 키 예시 | 조건의 의미 |
|---|---|---|
| 검색 추천 | `["search", "suggestions", search]` | `search`는 요청 주소에 붙이는 검색 조건 문자열이다. |
| 더보기 | `["feed", "more", conditions, firstNext]` | `conditions`는 커서를 뺀 요청 조건이다. `firstNext`는 첫 추가 페이지의 시작 위치다. |

키와 요청 주소에 같은 조건을 사용한다. 문자열은 매개변수 순서만 달라도 다른 키가 되므로 항상 같은 순서로 만든다.

## 3. 조회 함수는 무엇을 돌려줄까? — `queryFn`

**공식 동작** — [`queryFn`](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md)은 실제로 데이터를 읽는 함수다. 특정 HTTP 라이브러리나 공통 함수가 필요하지 않다.

| 상황 | 조회 함수가 할 일 | Query에서 읽는 값 |
|---|---|---|
| 성공 | 검증한 데이터를 반환한다. 성공값으로 `undefined` 대신 명시적인 값이나 `null`을 쓴다. | `data` |
| 실패 | 오류를 던지거나 거부된 Promise를 반환한다. | `error` |
| 취소 | Query가 제공한 [`signal`](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-cancellation.md)을 실제 요청까지 전달한다. | 진행 중인 요청을 중단할 수 있다. |

**유잼 규칙** — [API 규격 4절](api-request.md)에 따라 응답을 확인한다. 정상 빈 목록은 성공이다. 실패를 임의로 빈 목록으로 바꾸면 Query가 실패를 감지할 수 없다.

**예시 — 검색 추천**

```tsx
const picks = useQuery({
  queryKey: ["search", "suggestions", search],
  queryFn: ({ signal }) => loadSuggestions(search, signal),
});
```

`loadSuggestions`는 예시 이름이다. 이 자리에 `/search/suggestions`를 조회해 `{ suggestions: string[] }`을 돌려주는 함수를 연결한다. [현재 추천 API](../../src/app/search/suggestions/route.ts)가 장애에도 `200`과 빈 배열을 보내면 브라우저에서는 정상 빈 결과와 구별할 수 없다.

## 4. 언제 다시 조회할까? — 캐싱

**공식 동작** — [브라우저 기본값](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/important-defaults.md)에서 최신으로 보는 시간과 보관하는 시간은 다르다.

| 설정 | 기본값 | 의미 |
|---|---|---|
| `staleTime` | 0초 | 조회 직후부터 다시 확인할 수 있는 상태가 된다. |
| `gcTime` | 5분 | 조회를 사용하는 곳이 모두 사라진 뒤에도 결과를 5분간 보관한다. |

예를 들어 기본 설정에서 검색 화면을 떠났다가 1분 뒤 돌아오면 남아 있는 추천을 보여 주면서 새 추천을 요청할 수 있다. `staleTime`이 지난 순간에 요청하는 것은 아니다. 기본적으로 화면을 다시 열거나 탭으로 돌아오거나 네트워크가 복구될 때 갱신 대상인 데이터를 다시 읽는다.

**유잼 규칙** — 기능별로 최신성이 필요한 시점과 한 번 갱신할 때의 요청 수를 확인한다.

| 조회 | 설정 전에 확인할 점 |
|---|---|
| 검색 추천 | 서버가 저장한 AI 해석과 지금 표시할 추천은 다르다. 추천 API는 현재 조건에 맞는 콘텐츠가 있는지 다시 확인한다. |
| 더보기 | [한국 날짜](../../src/lib/feed.ts)나 [수집·원문 점검](../../vercel.json)에 따라 목록이 바뀐다. 긴 목록을 갱신하면 보관한 여러 페이지를 다시 읽을 수 있다. |

[현재 화면](../../src/app/feed-parts.tsx)은 탭 복귀나 연결 복구만으로 두 조회를 다시 실행하지 않는다. 이 동작을 유지하려면 `refetchOnWindowFocus`와 `refetchOnReconnect`를 각각 `false`로 지정한다. 화면을 새로 열 때의 조회는 `refetchOnMount`로 따로 정한다.

## 5. 실패하면 다시 시도할까? — `retry`

**공식 동작** — [자동 재시도](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-retries.md)는 실패한 요청을 같은 조건으로 다시 보내는 일이다. 브라우저 기본값은 추가 3회로 최초 요청까지 최대 4번이다. `retry: false`는 이 반복만 끈다. 탭 복귀나 화면 끝 감지가 시작하는 새 조회는 별개다.

**유잼 규칙** — 같은 요청을 다시 보내면 해결될 수 있는지 먼저 판단한다.

| 상황 | 처리 기준 |
|---|---|
| 호출자가 취소함 | 취소를 전달하고 재시도하지 않는다. |
| 응답 해석·규격 오류, HTTP 400·401·403·404 | 요청 조건이나 응답 형식을 확인한다. 같은 요청을 자동으로 반복하지 않는다. |
| HTTP 429 | 서버의 대기 지침을 따를 수 있을 때까지 자동 재시도를 보류한다. |
| 통신 실패·시간 초과, HTTP 408·500·502·503·504 | 일시 장애일 수 있다. 반복 비용이 낮고 횟수 상한을 정한 조회에만 재시도를 허용한다. |

검색 추천은 AI 호출이 발생할 수 있다. 현재처럼 실패 직후 자동 재시도를 하지 않으려면 `retry: false`를 쓴다. 더보기는 기존 3초 타이머와 Query가 각각 요청을 반복하지 않도록 재시도를 한 곳에서 관리한다.

## 6. 다음 페이지는 어떻게 읽을까? — `useInfiniteQuery`

**공식 동작** — [무한 조회](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/infinite-queries.md)는 여러 페이지를 하나의 키에 저장한다. `pageParam`은 이번에 읽을 위치다. 다음 위치가 `null`이나 `undefined`이면 마지막 페이지다.

**유잼 규칙** — 서버가 첫 화면과 함께 준 다음 위치를 **커서**라고 한다. 첫 커서 `firstNext`가 `null`이면 더보기가 필요 없다. 이후 커서는 키를 바꾸지 않고 `pageParam`으로만 전달한다.

```tsx
const more = useInfiniteQuery({
  queryKey: ["feed", "more", conditions, firstNext],
  enabled: reachedEnd,
  initialPageParam: firstNext,
  queryFn: ({ pageParam, signal }) => loadPage(conditions, pageParam, signal),
  getNextPageParam: (page) => page.next,
});
```

`loadPage`도 예시 이름이다. [더보기 API](../../src/app/feed/more/route.ts)에 `pageParam`을 `cursor`로 보내고 `{ items, next }`를 반환한다. 예시는 첫 커서가 있는 경우의 연결만 보여 준다. 생략한 옵션에는 공통 설정이나 라이브러리 기본값이 적용된다.

1. 첫 화면 끝에 도달하면 `reachedEnd`가 참이 되어 첫 추가 페이지를 읽는다. `more.data.pages`에는 추가 페이지들만 들어간다.
2. 이후 화면 끝에서 다음 페이지가 있고 조회 중이 아닐 때(`more.hasNextPage && !more.isFetching`) `more.fetchNextPage()`를 호출한다.
3. 실패하면 화면 끝 감지로 새 요청을 반복하지 않는다. [오류 화면 명세](../design/briefs/error-states.md)에 따라 기존 카드와 커서를 유지하고 다시 시도할 수 있게 한다.

## 7. 데이터가 바뀌면 무엇을 갱신할까? — 캐시 무효화

**공식 동작** — [무효화](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-invalidation.md)는 저장된 결과를 다시 확인해야 한다고 표시하는 일이다. 기본적으로 화면에서 사용 중인 조회는 백그라운드에서 다시 읽는다.

**유잼 규칙** — 변경에 영향을 받는 범위만 선택한다.

```ts
// 현재 조건의 추천만 바뀐 경우: 키 전체가 일치하는 조회만 선택한다.
queryClient.invalidateQueries({ queryKey: ["search", "suggestions", search], exact: true });

// 모든 조건의 추천이 바뀐 경우: 같은 접두사로 시작하는 조회를 선택한다.
queryClient.invalidateQueries({ queryKey: ["search", "suggestions"] });
```

브라우저 캐시 무효화는 서버가 그린 첫 페이지를 바꾸지 않는다. 첫 페이지도 바뀌었다면 서버 결과를 갱신하고 기존 추가 페이지를 이어 붙일 수 있는지 확인한다.

[조사 근거: 공식 문서와 실제 제품 4개 비교](../../research/tanstack-query-patterns/report.md)
