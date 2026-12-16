# 원문 링크 점검 근거

질문: 원문 링크가 죽었는지 무엇으로 판정하고, 남의 누리집을 어떻게 부르나(`docs/tech/collection.md` 1절 원문 점검). 2026-12-14에 연 페이지.

## 공식 문서
| 무엇 | 요약 | URL |
|---|---|---|
| 404 | 지금 대상을 찾지 못함. 일시적인지 영구적인지 말하지 않음 → 하루 결과로 숨기지 않고 서로 다른 날 두 번 이어질 때만 | https://httpwg.org/specs/rfc9110.html#status.404 |
| 410 | 더 이상 없고 영구적일 가능성이 큼 | https://httpwg.org/specs/rfc9110.html#status.410 |
| 403 | 서버가 이해했지만 거부함 → 봇 차단일 수 있어 죽은 링크로 보지 않음 | https://httpwg.org/specs/rfc9110.html#status.403 |
| 429 | 정해진 시간에 너무 많이 부름(호출 제한) → 판정하지 않음 | https://www.rfc-editor.org/rfc/rfc6585#section-4 |
| fetch `redirect` | 기본 `follow`가 리다이렉트를 따라감 | https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#redirect |
| 시간 초과 | `AbortSignal.timeout(ms)` | https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static |

## 실사례
| 저장소 | 무엇 | 기본값 |
|---|---|---|
| lycheeverse/lychee (별 4.2천, 2026-12-14 커밋) | 링크 점검 CLI·GitHub Action | 방법 `GET`(HEAD를 거부하는 서버가 있어 `head,get` 대체 옵션), 리다이렉트 10번, 시간 초과 20초, 다시 부르기 3번, 받는 코드는 `--accept`로 고름, 429 같은 코드는 캐시에서 뺄 수 있음 (https://github.com/lycheeverse/lychee README 옵션 목록) |

## 서로 다른 점
- lychee는 한 번 실행에서 다시 부르기로 일시 장애를 거른다. 유잼은 하루 한 번 돌므로 다른 날 두 번 이어질 때만 숨겨 같은 목적을 이룬다.
- lychee 기본 동시 요청은 128이다. 유잼은 공공기관 누리집 하나에 여러 항목이 몰려 있어 같은 누리집은 2건까지로 줄였다.

## 정부24 원문 시험 (2026-12-16)
서비스 이름에 취업·면접·자격증·일경험이 든 사업 40개의 `상세조회URL`을 GET으로 열었다(우리 고르기 규칙을 통과한 항목만 고른 것은 아님). 40개 모두 응답 HTML에 사업 제목이 없었다. 없는 ID(`GFAKE0001`, `000000000000`)도 404가 아니라 200과 같은 크기의 빈 틀을 줬다. 화면 내용을 스크립트로 나중에 채우는 것으로 보인다. 그래서 죽은 링크도 유료 문구도 판정할 수 없어 점검 대상에서 뺀다.

## 확인 못 한 것
- 온통청년 원문은 정부24처럼 빈 틀이다(2026-12-16, 없는 정책 번호에도 200과 같은 크기의 틀, 응답 HTML에 제목 없음. `../job-support-sources/report.md`). 두 규칙 모두 판정하지 못하므로 원문 점검을 만들 때 정부24와 함께 뺀다
- 같은 누리집 동시 2건·1초 간격·15초 시간 초과는 근거 없이 정한 값이다. 조각 13의 실제 출처 실행에서 시간 초과·429 수를 보고 고친다.
- 유료 문구 규칙(요금 말 뒤 30자 안 금액, 제목이 본문에 있을 때만)이 무료 항목을 잘못 숨기는 비율은 실제 출처로 돌려 걸린 항목 20개를 사람이 원문과 맞춰 봐야 안다(04-spec.md 조각 13).
