# 브라우저 JSON API 요청·응답 규격

**HTTP 상태로 성공과 실패를 구분하고, 본문에서 결과나 실패 원인을 읽는다.** 예를 들어 추천 문장이 없는 것은 성공이고, 서버가 추천 요청 전체를 처리하지 못한 것은 실패다.

유잼 웹사이트가 같은 출처의 JSON API를 호출할 때 적용한다. 서버의 직접 DB 조회, 서버 액션, 외부 서비스 호출은 각자의 규격을 따른다. 요청을 구현하는 함수 이름이나 공통 모듈은 지정하지 않는다.

## 1. 요청에 무엇을 보낼까?

**HTTP 표준** — [`Accept`](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5.1)는 원하는 응답 형식이고, [`Content-Type`](https://www.rfc-editor.org/rfc/rfc9110.html#section-8.3)은 실제로 보내는 내용의 형식이다.

**유잼 규칙**

| 항목 | 작성 기준 |
|---|---|
| 메서드와 경로 | 기능마다 정한다. 목록 조회는 `GET`을 사용한다. |
| 조회 조건 | 주소의 `?` 뒤에 이름과 값을 붙인다. 필수 여부와 허용 범위를 정하고 서버에서 검증한다. |
| 요청 헤더 | JSON 응답을 요청할 때 `Accept: application/json`을 보낸다. |
| 요청 본문 | `GET`은 본문 없이 보낸다. JSON 본문을 보낼 때는 `Content-Type: application/json`을 지정한다. |

**예시 — 검색 추천 요청**

```ts
const params = new URLSearchParams({ q: "전시" });
const url = `/search/suggestions?${params}`;
```

`q`는 검색어다. `URLSearchParams`가 ‘전시’를 주소에 맞게 변환한다. 지역·분야 등 추가 조건은 [검색 요청 규격](../../src/lib/search/request.ts)에 맞춘다.

## 2. 성공과 실패는 어떻게 구분할까?

**HTTP 표준** — [RFC 9110의 상태 코드](https://www.rfc-editor.org/rfc/rfc9110.html#section-15)는 `2xx`를 성공, `4xx`를 클라이언트 측 오류, `5xx`를 서버 측 오류로 구분한다. [`204 No Content`](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.5)는 성공이지만 본문이 없다.

**유잼 규칙** — JSON 응답은 `Content-Type: application/json`을 사용한다. 아래 본문 구조와 필드 이름은 유잼이 정한 약속이다.

| 상황 | HTTP 상태 | 응답 본문 예시 |
|---|---|---|
| 추천할 문장이 없음 | `200 OK` | `{"suggestions": []}` |
| 더 읽을 카드가 없음 | `200 OK` | `{"items": [], "next": null}` |
| 본문 없이 성공하도록 정한 API | `204 No Content` | 본문 없음 |
| 서버가 요청 전체를 처리하지 못함 | `500 Internal Server Error` | `{"code": "INTERNAL_ERROR", "message": "Internal server error"}` |

- **성공:** 기능 데이터를 그대로 보낸다. `suggestions`는 문자열 배열이다. 더보기 응답의 `next`는 다음 페이지의 시작 위치이며 `null`이면 마지막 페이지다.
- **실패:** 서버는 `code`와 `message`를 문자열로 보낸다. `code`는 프로그램이 비교하는 고정 이름이고, `message`는 개발자가 읽는 설명이다. 상세 예외와 스택은 서버 내부에만 남긴다.

**현재 구현과의 차이:** [검색 추천 API](../../src/app/search/suggestions/route.ts)는 일부 장애에도 `200`과 빈 배열을 보낸다. 브라우저는 이를 정상 빈 결과와 구별할 수 없다. 위 표의 `500`은 요청 전체가 실패했을 때 적용할 규격이다. 후보를 검사한 결과 추천할 문장이 하나도 없는 경우는 정상이다.

## 3. 오류 코드는 어떻게 사용할까?

**유잼 규칙** — 같은 원인에는 같은 코드를 사용한다. 새 원인을 구분해야 할 때만 영문 대문자와 밑줄로 이름을 짓고 이 표에 추가한다.

| HTTP 상태 | `code` | 의미 |
|---|---|---|
| 400 | `INVALID_REQUEST` | 요청 입력 오류 |
| 401 | `UNAUTHORIZED` | 인증 필요 |
| 403 | `FORBIDDEN` | 권한 부족 |
| 404 | `NOT_FOUND` | 대상 없음 |
| 429 | `RATE_LIMITED` | 요청 한도 초과 |
| 500 | `INTERNAL_ERROR` | 서버 내부 오류 |

알려진 코드가 실제 상태와 맞으면 해당 원인에 맞게 처리한다. 코드가 없거나 낯설거나 상태와 맞지 않으면 실제 HTTP 상태를 따른다. 사용자에게 보여 줄 문구는 화면에서 관리한다. `message`가 바뀌어도 프로그램의 동작은 달라지지 않는다.

## 4. 브라우저는 응답을 어떻게 확인할까?

**Fetch 표준** — [`Response.ok`](https://fetch.spec.whatwg.org/#dom-response-ok)는 상태가 200~299일 때 참이다. `fetch`는 `404`나 `500` 응답을 받아도 응답 객체를 돌려주므로 [상태를 직접 확인한다](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_response_status).

**유잼 규칙** — 취소와 실패를 구분하고, 성공한 응답도 본문 형식과 필드를 확인한 뒤 사용한다. 아래 분류는 브라우저가 구분할 상황이지 서버가 보내는 `code`나 필수 타입 이름이 아니다.

| 확인한 상황 | 처리 방법 |
|---|---|
| 호출자가 요청을 취소함 | 취소 사유를 전달한다. 오류 화면으로 바꾸지 않는다. |
| 브라우저가 정한 제한 시간을 넘김 | 시간 초과로 구분한다. 서버가 보낸 `408`·`504`는 HTTP 오류다. |
| 최종 응답이 `2xx` 밖임 | 오류 본문이 비었거나 HTML이어도 실제 HTTP 상태를 유지한다. |
| 연결 또는 본문 수신 실패 | 통신 실패로 구분한다. 받지 못한 HTTP 상태를 만들어 내지 않는다. |
| 본문 없는 성공을 약속함 | `204`인지 확인하고 JSON으로 읽지 않는다. |
| JSON을 약속했지만 형식이 다르거나 비어 있거나 문법이 틀림 | 응답을 해석할 수 없는 경우다. `Content-Type`은 `;` 뒤의 매개변수를 제외하고 비교한다. |
| JSON이지만 필요한 필드나 타입이 다름 | 응답 규격 불일치다. 예를 들어 `suggestions`가 문자열 배열인지 확인한다. |

## 5. 새 API를 연동할 때 확인할 것

- [ ] 메서드·경로·입력 조건과 서버의 검증 기준이 정해져 있는가?
- [ ] 성공 본문, 정상 빈 결과, 실패 상태와 코드가 구분되는가?
- [ ] 브라우저가 응답 상태와 본문을 확인하고 취소와 실패를 구분하는가?
- [ ] 캐시나 재시도가 필요한 조회라면 [TanStack Query 연동 규칙](tanstack-query.md)을 확인했는가?

[조사 근거: HTTP·Fetch 표준과 실제 API 구현 비교](../../research/api-request-contract/report.md)
