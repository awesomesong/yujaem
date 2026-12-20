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

## Claude API 때와 달라지는 점
- 호출: `client.messages.parse` + `zodOutputFormat` → `client.responses.parse` + `zodTextFormat`
- 실패 판단: `stop_reason` → `output_parsed`가 `null`이거나 예외(거절·덜 온 응답·API 오류·한도 초과)
- 추천 3개: Claude는 `maxItems`를 못 써 코드에서 앞 3개만 썼지만, OpenAI는 스키마 `maxItems: 3`으로 정할 수 있다

## 확인 못 한 것
- 모델: `gpt-6-luna`로 정했다. 하위 창 계획에서 Claude는 `gpt-6-luna`, Codex는 `gpt-5.4-mini`를 골랐으나 후자는 공식 모델 페이지에 없어 뺐다. 한국어 시험 문장 30개로 `gpt-6.1-terra`와 칸 정확도·지연을 비교하는 것은 조각 7에서 한다
- 프로젝트 hard spend limit이 실제로 호출을 막는지: 공식 문서는 막는다(429 `project_spend_limit_exceeded`, 즉시는 아님)고 하고, 포럼에는 알림만 됐다는 보고가 있다(https://community.openai.com/t/project-limits-not-being-respected/1300634). 작은 한도로 사람이 한 번 확인한다
- 한국어 문장을 조건으로 바꾸는 정확도와 걸리는 시간은 조각 7에서 가짜 구현 테스트와 별도로 실제 문장 몇 개로 잰다
