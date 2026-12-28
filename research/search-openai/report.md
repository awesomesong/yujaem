# 자연어 검색을 OpenAI API로

질문: 조각 7의 문장 검색(문장 → 분야·지역·날짜·찾을 말 조건 + 추천 문장)을 Claude API 대신 OpenAI API로 할 때, 무엇으로 부르고 실패는 어떻게 다루나. 사용자 결정: OpenAI로 바꾸고 키는 `OPENAI_API_KEY_APP`(Vercel 운영·로컬에 있음).

## 공식 문서 (2026-12-21에 열어 봄)
| 무엇 | 문장 요약 | URL |
|---|---|---|
| Node SDK 구조화 출력 | `client.responses.parse()`에 `text.format: zodTextFormat(스키마, 이름)`을 주고 `response.output_parsed`를 읽는다. 해석된 출력이 없으면 `null`(덜 온 응답은 해석하지 않고 `status`·`incomplete_details`를 남김). `zod/v3`·`zod/v4` 모두 됨 | https://github.com/openai/openai-node/blob/master/docs/structured-outputs.md |
| 예제 | `import { zodTextFormat } from 'openai/helpers/zod'`, `rsp.output_parsed` | https://github.com/openai/openai-node/blob/master/examples/responses/structured-outputs.ts |
| 구조화 출력 가이드 | 완료되고 거절이 아닌 출력만 스키마를 지킨다. 앱은 거절·덜 온 응답·API 오류를 따로 다뤄야 한다. 모든 칸은 required여야 하고(없을 수 있는 칸은 null과 합친 형), 배열은 `minItems`·`maxItems`를 쓸 수 있다 | https://platform.openai.com/docs/guides/structured-outputs |
| 모델 | `gpt-6-luna`: "Our most efficient model for focused, high-volume tasks.", 입력 $0.1·출력 $0.5(100만 토큰), reasoning none~max. `gpt-6.1-terra` $1/$5, `gpt-6.2-sol` $2/$10. `gpt-5.4-mini`는 이 페이지에 없음 | https://developers.openai.com/api/docs/models |
| 지출 한도 | 한도 페이지에서 지출 알림을 걸 수 있고, 월 상한은 hard spend limit으로 건다. 한도에 닿으면 해당 API 호출이 멈춘다 | https://platform.openai.com/docs/guides/production-best-practices |

저장소 상태: openai/openai-node 별 약 1.1만, 2026-12-20 갱신.

## 문장에 지역이 없는 경우와 해석 실패를 구별할 수 있나?

| 확인한 근거 | 확인한 내용 | 해석 범위 |
|---|---|---|
| [OpenAI 구조화 출력 가이드](https://platform.openai.com/docs/guides/structured-outputs) | 모든 필드를 필수로 지정하되 값이 없을 수 있는 필드는 `null`을 허용한다. | 해석된 결과 안에서 지역 값만 비어 있을 수 있다. |
| [Node SDK 문서](https://github.com/openai/openai-node/blob/master/docs/structured-outputs.md)와 [공식 예제](https://github.com/openai/openai-node/blob/master/examples/responses/structured-outputs.ts) | `responses.parse`에 `zodTextFormat`을 쓰고 `output_parsed`를 읽는다. 해석된 출력 자체가 없으면 `output_parsed`가 `null`이다. | 응답 전체를 해석하지 못한 경우와 특정 조건만 생략한 경우를 구분할 수 있다. |

해석 결과의 지역 값이 비어 있어도 이용자가 선택한 지역이 있을 수 있다. [선택 지역과 검색어 속 지역을 함께 적용하는 기준](../../docs/decisions/0016-search-combine-regions.md)은 SDK가 아닌 유잼에서 정한다. 위 근거는 한국어 지역명 추출 정확도나 서비스 동작을 입증하지 않는다.

## Claude API 때와 달라지는 점
- 호출: `client.messages.parse` + `zodOutputFormat` → `client.responses.parse` + `zodTextFormat`
- 실패 판단: `stop_reason` → `output_parsed`가 `null`이거나 예외(거절·덜 온 응답·API 오류·한도 초과)
- 추천 3개: Claude는 `maxItems`를 못 써 코드에서 앞 3개만 썼지만, OpenAI는 스키마 `maxItems: 3`으로 정할 수 있다

## 확인 못 한 것
- 모델: `gpt-6-luna`로 정했다. 하위 창 계획에서 Claude는 `gpt-6-luna`, Codex는 `gpt-5.4-mini`를 골랐으나 후자는 공식 모델 페이지에 없어 뺐다. 한국어 시험 문장 30개로 `gpt-6.1-terra`와 칸 정확도·지연을 비교하는 것은 조각 7에서 한다
- 프로젝트 hard spend limit이 실제로 호출을 막는지: 공식 문서는 막는다(429 `project_spend_limit_exceeded`, 즉시는 아님)고 하고, 포럼에는 알림만 됐다는 보고가 있다(https://community.openai.com/t/project-limits-not-being-respected/1300634). 작은 한도로 사람이 한 번 확인한다
- 한국어 문장을 조건으로 바꾸는 정확도와 걸리는 시간은 조각 7에서 가짜 구현 테스트와 별도로 실제 문장 몇 개로 잰다

## 실제로 돌려 본 시험(버리는 코드, 저장소에 남기지 않음)
**PGroonga 3.2.5(로컬 Supabase)**: 시험 표에 행사 7개를 넣고 `TokenNgram("loose_blank", true, "loose_symbol", true)` 인덱스를 제목·장소에 따로 걸어 돌린 뒤 되돌렸다.

| 확인 | 결과 |
|---|---|
| '독서모임'으로 '청년 독서 모임'·'독서모임 함께해요' | 둘 다 걸림 |
| '독서 모임'(두 낱말 모두) | 둘 다 걸림 |
| '전시회를' 그대로 | 안 걸림 → '전시회를 OR 전시회'로 묶으면 걸림(조사 떼기 필요) |
| '홍대'+'전시'가 제목·장소에 나뉜 항목 | 걸림(낱말마다 제목 OR 장소, 낱말끼리 AND) |
| 정렬: 제목에 있음 → 저장 수 → 최근 | 장소에만 '전시'가 있는 항목(저장 9)이 제목 항목들(저장 5·0·0) 뒤로 감 |
| 실행 계획(`enable_seqscan = off`) | 두 인덱스를 BitmapOr로 씀 |
| 저장 수 트리거(넣기 3·넣고 지우기 1) | 3과 0으로 맞음 |
| `pgroonga_query_escape('(전시 OR -')` | 오류 없이 검색됨 |

**OpenAI `gpt-6-luna` + `responses.parse` + `zodTextFormat`**: 실제 키로 세 문장을 effort `none`·`low`로 불렀다(호출 9번, 한 번에 입력 약 600·출력 약 300토큰).

| 문장 | 조건(low) |
|---|---|
| 이번 주말 홍대 근처에서 혼자 갈 만한 전시 | exhibition, 마포구, this_weekend, 찾을 말 없음('혼자' 안 넣음) |
| 다음 주 해운대에서 하는 무료 요리 수업 | cooking, 해운대구, next_week, 찾을 말 없음 |
| 12월 25일 서울 크리스마스 공연 | exhibition, 서울, 12/25, 찾을 말 '크리스마스' |

- 추천은 늘 3개 이하(`maxItems`), 모두 `status=completed`
- 걸린 시간: low 1.8~2.2초(첫 시험에서 한 번 4.7초), none 1.5~3.9초. 5초 제한 안이지만 첫 호출이 느릴 수 있어 실제 운영에서 다시 잰다
- 첫 프롬프트에서는 분야와 같은 말('요리', '수업', '공연')과 '무료'를 찾을 말에 넣었다. 규칙을 프롬프트에 적자 빠졌다 → 코드에서도 한 번 더 뺀다


## 구현하며 찾은 PGroonga의 까다로운 점(로컬 3.2.5)
1. 색인 없이 훑는 실행 계획(행이 적을 때)에서는 색인의 토크나이저가 쓰이지 않아 '독서모임'이 '독서 모임'을 못 찾았다. 조건에 색인 이름을 넣으면(`(검색어, null, '색인 이름')::pgroonga_full_text_search_condition`) 훑을 때도 색인 설정을 쓴다. 3.1.6부터는 `pgroonga_condition(index_name => ...)`도 있지만 운영 버전을 몰라 옛 표기를 쓴다(https://pgroonga.github.io/reference/functions/pgroonga-condition.html)
2. 위 조건의 검색어를 함수 안의 표(CTE)에서 행마다 꺼내 쓰면 색인 설정이 적용되지 않아 아무것도 걸리지 않았다(함수 인자나 값을 바로 쓰면 됨). 그래서 `search_items`는 검색어를 값으로 박은 문장을 `format(%L)`로 만들어 실행한다
3. 조건을 `coalesce(...) = true` 같은 식 안에 넣으면 늘 false가 됐다. WHERE에 바로 두거나 같은 항목을 다시 찾는 하위 조회의 WHERE로 둔다
