# TanStack Query 조회 가이드

TanStack Query는 한 번 조회한 데이터를 저장해 두었다가 같은 요청에 다시 사용한다. 이렇게 결과를 임시로 저장하는 곳을 **캐시**라고 한다. 기존 데이터를 그대로 쓸지, 서버에 다시 요청할지, 요청에 실패하면 몇 번 더 시도할지 정할 수 있다.

## 1. 공식 동작 — 조회 결과를 어떻게 관리하나?

### 어떤 데이터를 어디서 가져오나?

- [조회 키(`queryKey`)](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-keys.md)는 캐시에서 데이터를 구분하는 이름이다. 같은 캐시에서 같은 키를 쓰면 여러 컴포넌트가 하나의 조회 결과를 함께 사용한다.
- [조회 함수(`queryFn`)](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md)는 데이터를 가져오는 함수다. TanStack Query는 이 함수가 반환한 `Promise`를 통해 조회 결과를 받는다. 함수가 예외를 던지거나 `Promise`가 오류로 끝나면 조회에 실패한 것으로 처리한다.

### 캐시에 데이터가 있는데 왜 다시 요청하나?

**데이터를 다시 확인할 시점과 캐시에서 지울 시점은 서로 다르다.** 그래서 이전 결과를 화면에 보여 주면서 동시에 서버에 최신 데이터를 요청할 수 있다.

| 설정 | 의미 | [브라우저 기본값](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/important-defaults.md) |
|---|---|---|
| `staleTime` | 조회에 성공한 뒤, 서버에 다시 확인하지 않고 기존 결과를 그대로 써도 되는 시간 | 0초. 조회 직후부터 다시 확인할 수 있다. |
| `gcTime` | 조회 결과를 사용하는 곳이 하나도 없어진 뒤, 캐시에서 지우기까지 기다리는 시간 | 5분. 그 안에 다시 사용하면 남아 있는 결과를 읽을 수 있다. |

`staleTime`이 지나면 TanStack Query는 기존 결과를 다시 확인할 수 있는 상태(`stale`)로 본다. **실제로 데이터가 바뀌었다는 뜻도, 시간이 끝나자마자 다시 요청한다는 뜻도 아니다.** 기본 설정에서는 다음과 같은 때에 이 상태의 데이터를 다시 조회한다.

- 해당 데이터를 사용하는 컴포넌트가 화면에 새로 나타날 때
- 다른 탭이나 창에서 원래 화면으로 돌아올 때
- 끊겼던 네트워크 연결이 복구될 때

### 재조회와 재시도는 어떻게 다른가?

- **재조회**는 같은 조건으로 데이터를 다시 요청하는 일이다. 데이터가 바뀐 사실을 알고 있다면 [`invalidateQueries`](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-invalidation.md)로 해당 결과를 다시 확인하도록 표시할 수 있다. 이를 **캐시 무효화**라고 한다. 캐시에서 바로 지우는 대신, 기본적으로 사용 중인 데이터는 화면에 그대로 보여 주면서 새로 가져온다.
- **[재시도(`retry`)](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-retries.md)**는 요청에 실패했을 때 같은 요청을 다시 보내는 일이다. 기본적으로 첫 요청 외에 브라우저에서는 최대 3번 더 시도하고, 서버에서는 추가로 시도하지 않는다. `retry: false`로 재시도를 꺼도 탭으로 돌아올 때 시작되는 재조회까지 꺼지지는 않는다.

## 2. 준수 규칙 — Query를 사용할 때 지킬 것

1. **조회 결과가 달라지는 조건은 키에도 넣는다.** 지역에 따라 응답이 다르면 요청뿐 아니라 키에도 지역을 포함한다. [키는 JSON으로 변환할 수 있는 배열](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-keys.md)로 작성한다.
2. **결과가 없는 경우와 조회에 실패한 경우를 구분한다.** 정상적으로 조회한 목록이 비었다면 빈 목록을 반환한다. 성공한 조회의 반환값으로 `undefined`는 쓸 수 없다. [`fetch`는 HTTP 오류 응답을 받아도 예외를 던지지 않으므로](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md) 유잼의 같은 출처 JSON API는 [공통 규격](api-request.md)에 따라 상태와 본문을 확인하고, 실패하면 오류를 던진다.
3. **조회를 취소하면 실제 요청도 중단할 수 있게 한다.** TanStack Query에서 받은 [취소 신호(`signal`)](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-cancellation.md)를 `fetch` 등 실제 통신을 담당하는 함수까지 전달한다. 요청을 취소한 경우와 통신에 실패한 경우는 구분한다.
4. **서버에서는 요청마다 Query 캐시를 분리한다.** 여러 사용자의 요청에 [같은 Query 캐시를 사용하면](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/ssr.md) 한 사용자의 데이터가 다른 사용자에게 전달될 수 있다.

## 3. 선택 가이드 — 기능에 맞는 조회 방식과 설정 고르기

### 서버와 브라우저 중 어디서 조회할까?

처음 화면을 만들 때 데이터가 필요한지, 그 뒤에 브라우저가 해당 데이터만 따로 갱신해야 하는지에 따라 결정한다. 한 화면에서도 데이터마다 다른 방식을 쓸 수 있다.

| 필요한 경우 | 조회 방식 |
|---|---|
| 처음부터 데이터가 필요하지만, 페이지를 보고 있는 동안에는 따로 갱신할 필요가 없다. | **[서버 컴포넌트에서 직접 조회](https://nextjs.org/docs/app/getting-started/server-and-client-components)**한다. 서버가 데이터를 읽어 화면을 만들거나 다른 컴포넌트에 값을 전달한다. 브라우저에서 같은 데이터를 다시 조회할 필요가 없다. |
| 첫 화면을 먼저 보여 줘도 되거나, 검색어처럼 조회에 필요한 조건이 나중에 정해진다. | **[브라우저에서 조회](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/query-functions.md)**한다. 데이터가 필요한 시점에 요청하고 응답이 오면 화면에 표시한다. |
| 처음부터 데이터가 필요하고, 이후에는 브라우저에서 그 데이터만 따로 갱신해야 한다. | **[서버에서 미리 조회한 결과를 브라우저가 이어서 사용](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/advanced-ssr.md)**한다. 서버가 조회 결과로 첫 화면을 만들고(SSR), 브라우저는 서버에서 넘겨받은 결과를 Query 캐시에 넣어 사용한다(Hydration). |

서버가 보낸 값을 화면에 표시하는 것과 그 값을 브라우저의 Query 캐시에 넣는 것은 별개다. **브라우저에서 목록을 다시 조회해도 서버가 따로 계산해 표시한 총건수는 바뀌지 않는다.** [목록과 총건수가 서로 달라질 수 있다면](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/advanced-ssr.md#data-ownership-and-revalidation) 두 값을 어떻게 함께 갱신할지 정한다.

### 얼마나 오래 보관하고 몇 번 다시 시도할까?

| 판단 기준 | 설정 방법 |
|---|---|
| 변경된 내용이 화면에 얼마나 늦게 반영돼도 괜찮은가? | 변경을 빨리 확인해야 하면 `staleTime`을 짧게, 기존 결과를 오래 써도 되면 길게 잡는다. 화면을 계속 열어 둔 상태에서도 갱신해야 한다면 언제 새 요청을 보낼지도 별도로 정한다. |
| 한 번 읽은 결과를 다시 쓸 가능성이 얼마나 큰가? | 보통 얼마 만에 같은 데이터를 다시 사용하는지, 그동안 메모리를 얼마나 차지하는지 비교해 `gcTime`을 정한다. |
| 탭으로 돌아오거나 연결이 복구될 때 다시 읽을 필요가 있는가? | [여러 페이지를 이어 붙인 목록](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/infinite-queries.md)은 보관 중인 첫 페이지부터 차례로 다시 요청한다. 전체 요청량을 고려해 탭 복귀와 연결 복구 시 자동으로 조회할지 각각 정한다. |
| 같은 요청을 다시 보내면 문제가 해결될 수 있는가? | 잘못된 입력은 먼저 고쳐야 한다. 일시적인 통신 장애라면 기다릴 수 있는 시간과 요청 비용에 맞춰 재시도 횟수(`retry`)와 간격(`retryDelay`)을 정한다. 별도 타이머가 반복하는 요청도 함께 고려한다. |

## 4. 사용 예시 — 유잼과 오픈소스

### 유잼: 검색 추천과 더보기

현재 유잼은 [첫 목록](../../src/app/feed-results.tsx)을 서버에서 읽고 [검색 추천과 추가 페이지](../../src/app/feed-parts.tsx)를 브라우저에서 `fetch`로 요청한다. 아래는 이 구조에 TanStack Query를 적용하는 예시다. `loadSuggestions`와 `loadPage`는 설명을 위해 붙인 함수 이름이다.

**검색 추천**은 검색 조건 하나에 추천 목록 하나가 필요하므로 `useQuery`를 쓴다. 요청 주소에 붙이는 검색 조건 문자열(`search`)을 조회 키에도 넣어 조건별로 결과를 구분한다.

```tsx
const picks = useQuery({
  queryKey: ["search", "suggestions", search],
  queryFn: ({ signal }) => loadSuggestions(search, signal),
});
```

[현재 추천 API](../../src/app/search/suggestions/route.ts)는 일부 장애에도 성공 상태인 `200`과 빈 배열을 보낸다. 브라우저는 이를 정상적인 빈 목록과 구별할 수 없으므로 실패했을 때의 재시도 설정도 적용되지 않는다.

**더보기**는 여러 페이지를 한 목록으로 관리하므로 [`useInfiniteQuery`](https://github.com/TanStack/query/blob/main/docs/framework/react/guides/infinite-queries.md)를 쓴다. 서버가 다음 페이지를 어디서부터 읽을지 알려 주는 값을 **커서**라고 한다. 아래는 서버가 첫 목록과 함께 다음 페이지의 커서(`firstNext`)를 보낸 경우다.

```tsx
const more = useInfiniteQuery({
  queryKey: ["feed", "more", conditions, firstNext],
  enabled: reachedEnd,
  initialPageParam: firstNext,
  queryFn: ({ pageParam, signal }) => loadPage(conditions, pageParam, signal),
  getNextPageParam: (page) => page.next,
});
```

- `queryKey`는 **어느 목록인지** 구분한다. 지역·검색어 등 조회 조건(`conditions`)이 같아도 추가 페이지를 읽기 시작한 위치(`firstNext`)가 다르면 별도로 보관한다.
- `pageParam`은 **그 목록의 어디부터 읽을지** 나타낸다. 처음 목록 끝에 도달하면(`reachedEnd`) `firstNext`부터 읽는다. 이후에는 직전 응답의 `next`를 사용한다. `next`가 `null`이면 마지막 페이지다.
- 다음 페이지가 있고 현재 요청이 진행 중이지 않을 때(`more.hasNextPage && !more.isFetching`) `more.fetchNextPage()`로 다음 페이지를 요청한다.

### 오픈소스: 서비스마다 다르게 정한 설정

- [Umami](https://github.com/umami-software/umami/blob/71b7be542490e6b7b342e4cf6873af592fbc1833/src/app/Providers.tsx#L12-L59)는 조회 후 60초 동안 기존 결과를 그대로 쓴다. 요청 실패 시 재시도와 창으로 돌아왔을 때의 자동 재조회를 각각 꺼 두었다.
- [Formbricks](https://github.com/formbricks/formbricks/blob/55dc188a11c220ae7c99dbba8da8f89db674bbe8/apps/web/modules/api/lib/query-client.ts#L4-L42)는 서버에서 읽은 데이터를 브라우저가 곧바로 다시 요청하는 일을 줄이려고 `staleTime`의 기본값을 30초로 정했다. 재시도 여부는 오류 종류에 따라 결정한다.
- [Supabase Studio](https://github.com/supabase/supabase/blob/f526656890a0f4dc2d9d42cc3bc07010ace9551c/apps/studio/data/storage/buckets-query.ts#L137-L173)는 저장 공간 목록을 조회할 때 검색 조건은 키에 넣고, 읽을 페이지 번호는 `pageParam`으로 따로 전달한다.

[조사 보고서: 공식 문서와 오픈소스 적용 사례 비교](../../research/tanstack-query-patterns/report.md)
