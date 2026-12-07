# 수집과 저장

무료 항목을 출처에서 모아 Supabase에 저장하는 방식. 출처별 API와 이용 조건은 `research/자동 수집 출처/report.md`, 실제 응답과 양은 `research/실데이터 수집량 점검/report.md`. 마이그레이션이 생기면 아래 칸 목록은 지우고 결정과 이유만 남긴다.

## 1. 흐름
출처 하나 = `Source` 구현 하나. 매일 아래 순서로 돈다.

1. **가져오기** `fetch(since)`: 출처 API를 페이지로 부른다. 원본 응답은 Zod로 검사하고, 모양이 다르면 그 출처만 실패로 기록한다(https://zod.dev)
2. **고르기** `normalize(raw)`: 원본 한 건을 `ItemDraft` 또는 `Rejected(이유)`로 바꾼다. 무료 판정·분야·지역·날짜를 여기서 정한다(3절). `Rejected`는 어느 테이블에도 저장하지 않는다(원본 포함). 남는 것은 `collect_runs`의 이유별 건수뿐이다
3. **저장**: `(source_id, source_item_id)` 기준 upsert. 처음 보면 넣고, 있으면 바뀐 칸만 고친다(https://supabase.com/docs/reference/javascript/upsert)
4. **끝난 것 내리기**: `ends_on`이 지난 항목은 `status = 'ended'`
5. **기록**: `collect_runs`에 받은 수·무료 수·넣은 수·고친 수·거른 이유별 수·오류. 이 표가 harness.md L1 계약 점검의 숫자다

상세 조회가 필요한 출처(한눈에보는문화정보 `detail2`, 관광공사 `detailIntro2`)는 처음 보는 항목만 상세를 부른다. 이미 본 항목은 목록 값만 비교한다.

## 2. 일정과 한도
- Vercel Cron, 출처마다 cron 하나, 하루 한 번. Hobby 요금제는 하루 한 번까지, 시각은 ±59분(https://vercel.com/docs/cron-jobs/usage-and-pricing)
- 함수 한 번은 최대 300초(https://vercel.com/docs/functions/configuring-functions/duration). 누적이 큰 표준데이터(평생학습 3만 건, 공연행사 1만 건)는 한 번에 다 못 받을 수 있으니 `source_cursors`에 다음 페이지를 남기고 이어 받는다. 표준데이터는 분기 갱신이라 전체를 다시 받는 것은 주 1회면 된다
- 호출 한도: 공공데이터포털 개발계정 한눈에보는문화정보 10,000/일, 관광공사 1,000/일. 새 항목만 상세를 부르면 하루 수십 번이다
- 크론 요청은 `CRON_SECRET`으로 확인한다(https://vercel.com/docs/cron-jobs/manage-cron-jobs)

## 3. 출처별 고르기 규칙
| 출처 | 무료 판정 | 오늘 이후 | 분야 | 지역 | 사진 |
|---|---|---|---|---|---|
| 전국평생학습강좌표준데이터 | `lctreCost`가 0·무료이고 재료비 규칙(아래)에 걸리지 않음 | `rceptEndDate`(없으면 `edcEndDay`) ≥ 오늘 | 오프라인·혼합 → 무료 교육, 온라인 → 공부 | `edcRdnmadr` 주소, 온라인은 지역 없음 | 없음 → 글자 표지 |
| 전국공연행사정보표준데이터 | `chrgeInfo` = 무료 | `eventEndDate` ≥ 오늘 | 전시·공연 | `rdnmadr`·`lnmadr` 주소 | 없음 |
| 한눈에보는문화정보 | `detail2`의 `price`에 '무료' | `period2` 기간 조회 | `realmName`: 전시·연극·음악·무용·국악·뮤지컬 → 전시·공연, 교육/체험 → 무료 교육, 행사/축제 → 여행·나들이, 체육 → 운동·야외 | `area`·`sigungu` | `thumbnail`, 이용 허락 확인 전엔 안 보임 |
| 관광공사 국문 관광정보(축제) | `detailIntro2`의 `usetimefestival`이 무료로 시작. '일부 유료'는 거름 | `eventenddate` ≥ 오늘, `progresstype` 취소·연기 거름 | 여행·나들이 | `lDongRegnCd`·`lDongSignguCd` | `firstimage`, `cpyrhtDivCd` Type1·Type3만, Type3은 자르기 없이 |
| 전국문화축제표준데이터 | 요금 칸 없음 → 단독으로는 넣지 않고 관광공사 축제와 이름·날짜로 맞을 때 겹침 확인용 | | | | |
| 서울 문화행사 정보 | `IS_FREE` = 무료 | `END_DATE` ≥ 오늘 | `CODENAME` 대응표 | 서울 + `GUNAME` | `MAIN_IMG`(공공누리 1유형) |
| 서울 공공서비스예약 | `PAYATNM` = 무료 | `SVCSTATNM`이 접수종료가 아님 | 문화행사·교육은 `MINCLASSNM` 대응표, 체육시설(OA-2266)은 운동·야외 + `conditions`에 시설 예약 | 서울 + `AREANM` | `IMGURL` |
| K-MOOC | 출처가 무료로 밝힌 곳 확인 전 | 수강신청 기간 안 | 공부 | 없음(온라인) | `course_image` |
| 도서관 정보나루 | 조각 5에서 정한다 | | 책 (소장 여부만, 대출 가능 여부 API는 부르지 않는다) | | |
| 요리(무료 쿠킹 클래스) | 교육 출처(평생학습·서울 공공서비스예약 교육)에서 요리 강좌를 요리 분야로 나눈다. 무료·재료비 규칙은 위와 같다 | | 요리 | | |

- **재료비 규칙(모든 출처)**: 요금 칸이 무료여도 제목·내용·요금 글에 '재료비', '재료 구입', '재료 실비', '자부담', '실비'가 있으면 `Rejected(재료비)`로 수집하지 않는다. '재료비 없음', '재료 제공'처럼 없다고 밝힌 경우만 통과. 보증금·구매 조건 증정도 같은 방식으로 거른다. 2026-12-07 평생학습 무료·접수중 746건에서는 걸린 것이 0건이었다(요금 칸에 금액이 들어가 이미 빠지는 것으로 보임)
- 사전 신청·선착순·추첨·시설 예약은 거르지 않고 `conditions`에 담아 딱지로 보인다(04-spec.md 수용 조건 3)
- 같은 행사가 여러 출처에 있으면 제목·시작일·시·군·구가 같은 것을 하나로 보고, 사진이 있는 쪽을 보인다

## 4. 테이블
Supabase Postgres, SQL 마이그레이션으로 만든다(https://supabase.com/docs/guides/deployment/database-migrations). 모든 테이블 RLS를 켠다(https://supabase.com/docs/guides/database/postgres/row-level-security).

**items**: 피드에 보이는 무료 항목. 무료가 아닌 것은 넣지 않는다
| 칸 | 뜻 |
|---|---|
| `id` uuid PK | |
| `source_id` → sources, `source_item_id` text | 출처와 출처의 원래 id. 둘을 묶어 unique |
| `category` | 분야 10개 enum |
| `title` | 제목 |
| `creator_text` | 책의 저자·출판사. 다른 분야는 비움 |
| `starts_on`, `ends_on`, `apply_ends_on` date, `time_text` | 기간, 신청 마감, 시간 글 |
| `place_name`, `address`, `sido_code`, `sigungu_code`, `is_online`, `lat`, `lng` | 장소. 온라인은 지역 칸이 비고 `is_online` |
| `target_text` | 대상 글(예: 누구나, 성인). 없으면 비움 |
| `conditions` text[] | 신청 필요(평생학습 `rceptMthType`·`rceptEndDate`, 서울 공공서비스예약 전부), 선착순·추첨(평생학습 `slctnMthType`), 시설 예약(서울 체육시설). 출처 칸에 값이 있을 때만 넣는다. 예약 없이 들어가는지 밝히는 칸은 어느 출처에도 없다(research/입장 방법 데이터/report.md). 딱지 말은 `design/guides/card-copy.md` |
| `free_basis` text | 무료로 본 근거(예: `IS_FREE=무료`, `lctreCost=0`) |
| `original_url` | 원문 링크 |
| `image_url`, `image_license` | 쓸 수 있는 사진만, 없으면 글자 표지 |
| `popularity`, `popularity_basis` | 출처가 주는 인기 숫자와 종류 |
| `status` | visible, hidden, ended |
| `raw` jsonb, `first_seen_at`, `updated_at` | 원본과 시각 |

인덱스: 피드 조회 `(status, category, sido_code, sigungu_code, ends_on)`.

**sources**: 출처 id, 이름, 출처 표시 문구, 켜짐 여부.
**regions**: 시·군·구 코드(5자리), 시·도 코드(2자리), 시·도 이름, 시·군·구 이름. 주소 글을 이 표로 바꾼다.
**source_cursors**: 출처별 다음 페이지·마지막 성공 시각.
**collect_runs**: 출처, 시작·끝 시각, 받은 수, 무료 수, 넣은 수, 고친 수, 거른 이유별 수(jsonb), 오류.
**saves**: `user_id`(auth.users), `item_id`, 저장 시각. 둘을 묶어 PK.

## 5. 권한
- items·sources·regions: 누구나 `status = 'visible'`인 것만 읽기. 쓰기는 수집 작업의 service role만
- saves: 로그인한 사람이 자기 줄만 읽고 쓰고 지우기
- source_cursors·collect_runs: 아무도 못 읽음(service role만)
- 확인은 harness.md L1 DB(pgTAP)
