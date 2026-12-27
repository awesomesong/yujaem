# 유잼은 11개 공공데이터 출처의 정보를 어떻게 저장할까?

> **구현 전 설계안.** 이 문서를 병합해도 수집 방식, 화면, 운영 데이터는 바뀌지 않는다. 5절은 향후 서비스 항목(`items`)을 한 번 비우고 다시 수집할 때의 영향을 다룬다. 이때 사용자의 저장 내역도 함께 삭제되며 자동으로 복원되지 않는다.

유잼은 여러 기관에서 행사·강좌·도서·지원 정책을 수집해 무료로 이용할 수 있는 항목을 보여 준다. 기관마다 제목을 `TITLE`(서울 문화행사), `lctreNm`(평생학습강좌)처럼 다른 이름으로 보내지만 유잼은 모두 `title`로 읽는다. **상세 설명과 신청 정보도 이렇게 이름을 통일하고, 기관이 보낸 원본은 한 곳에만 보관한다.**

**설계 근거는 2026-12-27에 비공개 파일 저장소(Storage)에 보관한 11개 출처의 API 응답 원본이다.** 기존 필터가 잘못 제외한 항목도 살펴볼 수 있도록 운영 DB의 통과·노출 여부와 관계없이 받은 응답 전체를 집계했다. 서비스 변화는 1절과 2.3절, 저장할 정보는 2~4절과 부록, 운영 전환은 5~6절을 본다.

## 1. 무엇을 바꾸는가
기관이 보내는 데이터 묶음을 **API 응답**, 그 안의 제목·요금 같은 개별 정보를 **필드**라고 한다. 유잼은 행사 한 건이나 도서 한 권을 데이터베이스(DB)의 `items` 표에 한 행으로 저장한다. 제목·날짜 등을 담는 열이 **칼럼**이다.

| 질문 | 현재 | 설계안에서 정한 방식 |
|---|---|---|
| 원본은 어디에 있나? | 비공개 파일 저장소(Storage)에 응답을 보관하고, 저장한 항목의 원본 일부 또는 전체를 `items.raw` 한 칸에도 담는다(JSONB 형식) | 응답 원본은 Storage에만 보관한다. 도서를 포함해 `items.raw`를 없애고 `source_details` 등 다른 JSONB 칼럼으로 옮기지 않는다 |
| 설명과 접수 정보는 어떻게 찾나? | 일부 정보는 출처마다 `items.raw`에서 다른 이름으로 찾아야 한다 | 11개 출처 모두 `public.items`의 `description`(상세 설명), `apply_ends_on`(신청 마감일) 등 공통 칼럼을 읽는다 |
| 어디서 설명을 읽나? | 상세 화면에서 제공기관 원문으로 이동한다 | 게시 허락을 확인한 설명은 상세 화면에서도 보여 준다. 원문 링크는 유지하고 `additional_info`에 본문을 복제하지 않는다 |
| 기존 항목은 어떻게 되나? | 저장한 상세 정보를 다음 수집 때 다시 쓴다 | 상세 정보 재확보와 복구 방법을 확인한 뒤, `items.raw`에서 값을 옮기지 않고 한 번만 비우고 다시 수집·판정한다 |

**수집 흐름**
1. 같은 응답도 받을 때마다 Storage의 `raw-data`에 실행별로 무손실 압축(gzip)해 보관한다. 저장에 실패해도 판정과 DB 저장은 계속한다. 원본 보관 기준은 30일이며 현재는 만료 예정일만 기록한다. 자동 삭제는 별도 작업이고 통계 보관 기한은 미정이다.
2. 메모리에서 목록과 필요한 상세 정보를 연결해 공통 형식으로 바꾼 뒤 기존 기준으로 판정한다. 중간 테이블·변환 파일·새 상세 캐시는 두지 않는다. 무료 여부·마감·대상·분야·지역 판정 개선은 후속 작업이다.
3. **통과**한 항목만 `(source_id, source_item_id)`로 식별해 저장한다. 중복·검토 상태까지 반영해야 **화면 노출** 여부가 정해진다. 제외한 항목은 사유별 통계만 남긴다. 기존 `summary.json`과 `collect_runs`는 실행 통계용이며 수신·압축 용량과 실패 통계도 유지한다.

## 2. 공통 칼럼 사전
아래는 저장할 정보와 이름이다. 최종 SQL 정의(제약 조건·인덱스 등)와 표시 형식은 구현 전 확인한다. `NULL`은 제공되지 않았거나 확인되지 않은 값이다. 0원, 자정, 거짓, 빈 문자열과 다르다.

### 2.1 항목과 설명
| 칼럼 | 의미와 저장 기준 |
|---|---|
| `id`, `source_id`, `source_item_id` | 유잼의 항목 ID, 출처 ID, 해당 출처에서의 항목 ID. 같은 제목만으로 합치지 않는다 |
| `title`, `category`, `creator_text` | 제목, 유잼 분야, 저자·창작자 표시용 정보 |
| `description` | 상세 설명 본문(`text`). 제목이나 AI가 생성한 설명으로 빈 값을 채우지 않는다. 출처별 게시 허용 여부를 확인하고 외부 HTML을 그대로 실행하지 않는다 |
| `image_url`, `thumbnail_url`, `image_license` | 대표 이미지, 별도 썸네일, 이용허락 정보. URL이 있다고 게시 권리가 확인된 것은 아니다 |
| `original_url`, `original_site` | 항목 원문과 원문 사이트 표시명 |
| `organization_url`, `venue_url`, `application_url` | 기관, 장소, 신청 페이지를 구분한다. 대표 링크를 하나 선택하더라도 서로 다른 용도의 URL을 덮어쓰지 않는다 |
| `status` | 유잼의 노출·검토 상태. 제공기관의 접수 상태와 구분한다 |

본문 게시 결정은 상세 화면에 한한다. 피드에 새 소개 문장을 만들거나 외부 홈페이지를 크롤링한다는 결정은 아니다. 설명이 없는 항목을 자동으로 제외하지 않는다.

### 2.2 서비스 날짜와 제공기관 날짜
| 칼럼 | 타입 기준 | 의미 |
|---|---|---|
| `listed_on` | `date` | 유잼 등록일이자 최근 등록순의 기준. 일반 재수집·수정 시에는 유지하고, 초기화 후 다시 등록하면 새 등록일을 쓴다 |
| `last_seen_at` | `timestamptz` | 수집에서 해당 항목을 통과 항목으로 마지막 확인한 시각. 사용자 열람 시각이 아니다 |
| `updated_at` | `timestamptz` | 최초 등록 또는 관리하는 내용이 마지막으로 수정된 시각. 단순 재확인 시 갱신하지 않는다. 변경 전후 내용의 이력은 아니다 |
| `source_created_at`, `source_updated_at` | 제공기관이 준 날짜 또는 일시 | 기관의 최초 등록·수정 시점. 유잼의 `listed_on`, `updated_at`과 구분한다. 제공된 시각·시간대만 사용한다 |
| `source_reference_date` | `date` | 제공기관의 데이터 기준일 |
| `first_seen_at` | **삭제** | 유잼 최초 발견 시각. 중복 항목 중 대표를 고르는 SQL에서 이 값을 대체할 기준을 먼저 정한다(6절) |

### 2.3 행사 일정과 신청 기간
| 칼럼 | 타입 기준 | 의미 |
|---|---|---|
| `starts_on`, `ends_on` | `date` | 행사·교육 등 실제 운영 시작일과 종료일 |
| `starts_time`, `ends_time` | `time` | 시작·종료 시각이 별도로 명확한 경우 |
| `time_text`, `duration_text` | `text` | 복합 운영 시간 안내, 관람·이용 소요 시간 |
| `apply_starts_on`, `apply_ends_on` | `date` | 신청 시작일·마감일. 유잼 등록일과 다른 정보다 |
| `apply_starts_time`, `apply_ends_time` | `time` | 신청 시작·종료 시각. 날짜만 주면 `NULL` |
| `application_period_text` | `text` | **날짜로 표현할 수 없는 신청기한 안내**. 날짜로 저장한 값을 같은 문자열로 반복 저장하지 않는다 |
| `application_period_type` | `text` | **PostgreSQL에 저장하는 일반 칼럼**. 출처가 달라도 같은 의미로 조회할 수 있는 신청 기간 유형 |
| `application_status` | `text` | 접수중·예약마감 등 실제 접수 상태. 신청 기간 유형이나 유잼 노출 상태와 다르다 |
| `application_method`, `application_url`, `selection_method` | `text` | 신청 방법, 신청 페이지, 선발 방법 |

**실제 신청 마감 예시:** 아래 서울 교육예약 건은 마감 시각이 자정이다. 반면 평생학습강좌 건은 마감일만 제공돼 시각을 `NULL`로 둔다. 그래야 이용자에게 자정에 마감한다고 잘못 안내하지 않는다. 신청 기간 유형은 저장하되 아래 영문 코드는 아직 후보다.

| API에서 받은 값 | 시작일 → 마감일 | 시작 → 종료 시각 | `application_period_text` | `application_period_type` 후보 |
|---|---|---|---|---|
| 서울 교육예약 `2026-12-16 10:00:00.0` / `2026-12-29 00:00:00.0` | 2026-12-16 → 2026-12-29 | 10:00 → 00:00 | `NULL` | `dated` |
| 평생학습 `2026-08-10` / `2026-10-19` | 2026-08-10 → 2026-10-19 | 둘 다 `NULL` | `NULL` | `dated` |
| 온통청년 `20260101 ~ 20261231` | 2026-01-01 → 2026-12-31 | 둘 다 `NULL` | `NULL` | `dated` |
| 정부24 `상시신청` | 둘 다 `NULL` | 둘 다 `NULL` | 상시신청 | `always` |
| 정부24 `접수기관 별 상이` | 둘 다 `NULL` | 둘 다 `NULL` | 접수기관 별 상이 | `varies_by_agency` |

- 정부24 서비스와 지원조건 응답은 각각 10,852행이며 `서비스ID`가 일대일로 일치했다. 모든 서비스에 `신청기한`이 있었지만 `신청기한유형`은 모두 `null`이었다. 앞뒤 공백을 뺀 기한에 숫자(0~9)가 없는 8,663건은 `상시신청` 6,402건, `접수기관 별 상이` 864건, 그 밖의 문구 1,397건이다. 숫자가 있는 2,189건이 모두 날짜로 변환된다는 뜻은 아니다.
- 한 응답에 여러 차수가 있어도 새 테이블이나 차수별 항목을 만들지 않는다. 전체 날짜 문자열은 Storage에만 남기고 일반 날짜 칼럼에는 프로그램이 선택한 기간을 반영한다. 날짜와 안내 문구가 섞인 경우는 기존 필터 통과 여부와 관계없이 원본 사례를 검토해 처리 기준을 정한다.
- 매일 같은 원본을 받아도 선택된 날짜가 바뀌면 기존 항목을 수정한다. 이 목적을 위해 `raw.period`를 다시 저장하지 않는다. 접수 기간의 공백 처리 등 판정 개선은 이번 범위 밖이다.

### 2.4 장소·지도·지원 지역
| 공통 이름 | 보존할 정보 |
|---|---|
| `place_name`, `location_guide` | 장소명과 행사장 위치 안내. 쉼표가 있다고 여러 장소로 자동 분리하지 않는다 |
| `address`, `road_address`, `lot_address`, `address_detail`, `postal_code` | 대표 주소, 도로명, 지번, 상세 주소, 우편번호. 도로명·지번을 구분하고 대표 주소의 동일 문구 중복은 피한다 |
| `lat`, `lng` | 위도·경도. 제공된 위치만 보존하며 임의로 좌표를 추가하지 않는다 |
| `sido_code`, `sigungu_code`, `region_text` | 유잼 지역 코드와 출처 지역명 |
| `source_region_codes` | 출처가 제공한 복수 지역 코드. 유잼이 참여 자격을 보증하는 값이 아니다. 저장 타입은 별도 확인 |
| `is_online`, `is_nationwide` | 온라인·전국 대상 여부. 위치가 비었다는 이유로 전국으로 판단하지 않는다 |

복수 지역용 테이블은 만들지 않는다. 지역 코드만으로 혜택을 합치거나 정책을 여러 건으로 복제하지 않는다. 정책 지원 지역과 실물 행사장 좌표도 구분한다. `mlevel`·`source_map_level`은 DB에서 제외한다. 지도 화면 구현은 별도다.

### 2.5 기관·비용·편의 정보
| 공통 칼럼 | 의미 |
|---|---|
| `host_name`, `organizer_name`, `operator_name` | 각각 주최·주관·운영 기관의 이름 |
| `organizer_code`, `operator_code` | 각각 주관·운영 기관의 코드 |
| `organization_name`, `organization_code` | 역할이 따로 명시되지 않은 기관명과 코드. 이름과 코드가 같은 기관인지 확인한다 |
| `organization_url`, `contact_phone` | 기관 홈페이지와 문의 전화 |
| `source_fee_status`, `fee_text`, `fee_amount`, `discount_text`, `free_basis` | 출처의 요금 구분, 요금 설명, 명시된 금액, 할인, 유잼의 무료 판정 근거를 구분한다. 금액 불명은 0원이 아니다 |
| `target_text`, `min_age`, `max_age`, `eligibility_text`, `conditions` | 대상, 최소·최대 연령, 추가 자격과 유잼 조건 표시 |
| `capacity`, `seat_count`, `has_parking` | 모집 정원, 객석 수, 주차장 여부. 정원과 객석 수는 다른 정보다 |
| `instructor_name`, `credit_bank_recognized`, `learning_account_recognized` | 강사, 학점은행제·학습계좌 인정 여부 |

기관 테이블은 만들지 않고, 없는 역할을 다른 기관명으로 채우지 않는다. 기관 계층을 위한 추가 칼럼과 별도 테이블은 미정이다. 편의 정보는 제공되면 보존하고, 기관 내부 계획번호·차수와 개인 담당자 이름은 Storage에만 둔다.

### 2.6 책과 도서관
| 위치 | 역할 |
|---|---|
| `items` | `source_item_id`에 ISBN13. 제목·저자·책 소개·표지는 공통 칼럼을 사용한다. 출판사 `publisher`, 출판 연도 `publication_year`, 주제 정보는 실제 제공 범위에서 보존한다. `vol`/`volume`은 저장하거나 제목에 붙이지 않는다 |
| `libraries` | 기존 도서관 코드·이름·홈페이지·지역 정보와 주소·위도·경도·운영 시간·휴관일·연락처 등을 도서관 단위로 관리한다 |
| `book_holdings` | `item_id`와 `lib_code`로 도서와 도서관을 연결한다. **도서관별 `rank`를 유지한다.** 전국 인기 순위나 실시간 대출 가능 여부가 아니다 |

도서관 97곳의 인기 대출 응답 중 8곳은 목록이 비었다. 책 1,843행에서 중복을 뺀 도서관·ISBN 쌍은 1,835개, 고유 ISBN은 1,473개다. 이 중 180개는 두 곳 이상에 등장했다. 같은 ISBN을 도서관 수만큼 `items`에 복제하지 않는다. 책 소개는 현재 인기 대출 응답에 없다. 별도 `srchDtlList` 조사 10회는 승인됐으나 마지막 확인 시 0회 실행이다. 상시 추가 수집 결정을 뜻하지 않는다.

## 3. 11개 출처를 공통 이름으로 읽는 방법
아래 표는 변환의 출발점이다. 같은 필드가 여러 응답에 있을 때 값이 일치한다는 가정은 하지 않는다. 원문·장소·기관 링크의 역할이 다르면 서로 덮어쓰지 않는다.

| 출처 | 식별 기준 | `title` | `description`에 쓸 원본 | 함께 확인할 정보 |
|---|---|---|---|---|
| 서울 문화행사 | 기존 `sourceItemId()` | `TITLE` | `PROGRAM` | `ETC_DESC`는 기타 안내. `IS_FREE`, `USE_FEE`와 구분. `HMPG_ADDR`와 `ORG_LINK` 분리 |
| 전국 공연행사 | 기존 `publicEventId()` | `eventNm` | `eventCo` | `chrgeInfo`, `admfee`, `atpn`, `dscntInfo` |
| 한눈에보는문화정보 | `seq` | `list.title` | `detail.contents1` | `detail.price`, `url`, `placeUrl`, `placeAddr` |
| 관광공사 축제 | `contentid` | `list.title` | `common.overview` | `intro.program`은 프로그램·비용 판정 정보. `usetimefestival`, `eventhomepage`, `common.homepage` 구분 |
| 서울 문화예약 | `SVCID` | `SVCNM` | `DTLCONT` | `PAYATNM`, `SVCSTATNM`, `RCPTBGNDT`, `RCPTENDDT` |
| 서울 체육예약 | `SVCID` | `SVCNM` | `DTLCONT` | 문화예약과 같은 형식, 체육시설 분류 유지 |
| 평생학습강좌 | 기존 `lectureId()` | `lctreNm` | `lctreCo` | `lctreCost`, `rceptStartDate`, `rceptEndDate`, `psncpa` |
| 서울 교육예약 | `SVCID` | `SVCNM` | `DTLCONT` | 문화예약과 같은 형식, 교육 분류 유지 |
| 도서관 정보나루 | `isbn13` | `bookname` | 별도 상세 응답의 `description` 조사 대기 | `libCode`로 도서관 연결, `ranking`은 소장 관계에 저장 |
| 정부24 | `서비스ID` | `서비스명` | `서비스목적요약` / `지원내용` 중 표시 본문 확정 필요 | `신청기한`과 지원조건 연결. `JA0110`, `JA0111`, `JA0327`은 기존 판정 입력 |
| 온통청년 | `plcyNo` | `plcyNm` | `plcyExplnCn` / `plcySprtCn` 중 표시 본문 확정 필요 | `aplyYmd`, `aplyPrdSeCd`, `zipCd` |

## 4. 저장하지 않는 정보와 기존 관리 테이블
- DB 신규 저장 제외: 도서 `vol`, 관광공사 `mlevel`, 공식 미사용 예정 코드 `areacode`, `sigungucode`, `cat1`, `cat2`, `cat3`. 최신 지역·분류 코드는 `lDongRegnCd`, `lDongSignguCd`, `lclsSystm1`, `lclsSystm2`, `lclsSystm3`이다.
- 기존 `sources`는 데이터 제공 출처 설정이다. 기관 테이블이 아니다. `enabled`는 운영 DB의 `anon`·`authenticated` SELECT 보안 정책에서 쓰인다. 이것만으로 Cron 중단을 의미하지 않는다.
- `collect_runs`는 수집 실행 결과다. 항목이 0건이어도 실행 기록을 남길 수 있다. `source_cursors`는 다음 수집 위치와 이전 성공 규모 등을 관리한다. 이번 초기화에 같이 삭제한다고 가정하지 않는다.

## 5. 운영 초기화 전에 반드시 확인할 문제
### 5.1 삭제 범위 (실제 건수는 전환 직전에 확인)
| 대상 | 결정 및 영향 |
|---|---|
| `items` | 기존 행을 신규 칼럼으로 이전하지 않고 한 번 초기화한 뒤 재등록 |
| `saves` | 항목을 지우면 연결된 사용자 저장 내역도 함께 삭제된다(`ON DELETE CASCADE`, 연쇄 삭제 승인). 같은 항목을 다시 등록해도 저장 내역은 자동 복원되지 않는다 |
| `book_holdings` | 연결 행 연쇄 삭제 승인. 테이블과 순위 기능은 유지하고 수집 결과로 연결을 다시 만든다 |
| `libraries` | 유지 권고. `items` 삭제의 연쇄 삭제 대상이 아니다. 별도 삭제 승인 없음 |
| `sources` / `collect_runs` / `source_cursors` | 일괄 삭제 대상 아님. 특히 도서관 수집 진행 위치를 초기화할지 먼저 확인 |
| 회원 계정·Storage 원본 | 삭제 대상 아님 |

### 5.2 이번 수집에서 어떤 상세 정보를 받았나?
| 출처와 응답 종류 | 목록 고유 ID | 해당 응답에도 있는 ID | 해당 응답에 없는 목록 ID |
|---|---:|---:|---:|
| 한눈에보는문화정보 상세 `detail` (`seq`) | 594 | 449 | 145 |
| 관광공사 축제 소개 `intro` (`contentid`) | 64 | 20 | 44 |
| 관광공사 축제 공통 상세 `common` (`contentid`) | 64 | 4 | 60 |
- **응답을 받은 것과 설명이 있는 것은 다르다.** 문화정보 목록 598행과 상세 450행을 각각 ID로 중복 제거해 대조했다. 상세 450행 중 설명과 요금이 모두 있는 행은 36개, 요금만 있는 행은 373개, 둘 다 빈 행은 41개였다(`contents1`·`price`의 앞뒤 공백 제거 기준).
- 관광공사 공통 상세 4건은 모두 소개 20건에도 포함됐고 `overview`가 비어 있지 않았다. 소개가 없는 44건은 공통 상세가 없는 60건에 포함되므로 두 수를 더하지 않는다.
- **마지막 열은 추가 호출 횟수가 아니다.** 기존 상세를 재사용하거나 목록 단계에서 제외하면 상세를 요청하지 않을 수 있다. 초기화 전에는 목록 전체에서 ID별로 필요한 필드를 정하고, 과거 Storage 원본으로 복원할 수 있는지와 새 요청이 필요한지를 구분한다. 누락분 처리 방침을 먼저 정한다.
- 새 캐시 테이블이나 임의 재조회 주기는 도입하지 않는다. 다음 정기 수집 원본이 있으면 ID·기간·요금·내용·링크 변경을 비교한다. 이전 Storage 응답을 자동 재사용할지, 같은 실행의 중복 호출을 어떻게 줄일지는 조사 후 결정한다. 하루 자료로 매일 반복된다고 단정하지 않는다.

## 6. 구현 전 남은 결정과 확인 순서
필요한 정보가 사라지지 않는지, 같은 정보를 두 번 저장하지 않는지, 초기화 후 서비스를 다시 채울 수 있는지 확인한다.
1. **중복 대표 선택:** `first_seen_at`을 삭제하되 `20261223000100_duplicates_follow_fee.sql`에서 이를 사용한 동률 처리 기준을 무엇으로 대체할지 정한다. 이 의존성을 해결하지 않고 삭제하지 않는다.
2. **상세 재사용:** 요금·프로그램·진행 상태·분리된 URL·기간·상세 수신 여부 중 어떤 정보를 일반 칼럼에서 읽어야 하는지 출처별로 확인한다. 빈 설명과 미수신을 혼동하지 않는다. 첫 재수집과 정상적인 다음날 재수집을 나눠 호출 대상을 비교한다.
3. **칼럼 확정:** 신청 유형 코드 목록, 기존 `period_unclear`와의 역할, 복수 지역 코드의 타입, 주소·참고 링크 중복 방지, 정부24·온통청년 상세 본문 선택, 출처별 시각 정밀도를 확정한다. 아직 모든 원본 코드의 세부 의미와 SQL 타입·NULL 제약이 확정된 것은 아니다.
4. **상세 화면:** 기존 본문 미노출 정책의 반영 위치는 `docs/STATE.md`의 피드·상세 결정, `docs/spec.md` 수용 조건 8, `src/app/items/[id]/page.tsx` 및 관련 수집 코드·시안이다. 설명 표시 권한과 실제 설명이 비었을 때의 화면을 확인한다. 기존 문서와 앱은 아직 변경하지 않았다.
5. **검증:** Storage 원본과 필터 적용 전 변환 결과를 대조해 날짜·요금·링크, 도서관 관계와 순위가 보존되는지 확인한다. 제목이 같아도 ID가 다른 정책을 임의로 합치지 않는다. 기존 통과 ID·제외 사유는 동작 변화 비교용이며 정답이 아니다. 상세 호출·갱신 대상은 원본 목록 전체에서 검토하고, 재현 범위와 실제 측정한 성능을 구분한다.
6. **운영 전환:** 실행 직전 삭제 대상·건수, 복구 가능성, 도서관 수집 진행 위치, 최초 추가 호출 규모와 일정을 확인한다. 이 문서 작성과 운영 실행은 별개다. 필터링 규칙 개선은 구조 전환 검증 다음 단계다.

## 부록 A. 변경 전 `items`의 39개 칼럼 (`raw`, `first_seen_at`만 제거)
```text
id source_id source_item_id title category creator_text starts_on ends_on apply_ends_on time_text period_unclear
place_name address sido_code sigungu_code lat lng is_online is_nationwide target_text conditions free_basis
original_url original_site image_url image_license listed_on first_seen_at last_seen_at updated_at status
checked_on check_reason check_failures check_has_title holding_sido_codes holding_sigungu_codes save_count raw
```

## 부록 B. 원본 필드 전체 색인
16개 응답 구조에서 관측한 필드 합계 415개, 이름만 중복 제거하면 315개다. 아래 각 행은 응답별 실제 필드명이며 2~3절의 공통 칼럼·용도와 함께 읽는다. 목록과 상세의 같은 이름도 각각 센다. **새 칼럼 415개를 만들거나 아래 필드 전부를 DB에 저장한다는 의미가 아니다.** 공통 매핑이 미정인 필드도 누락 확인용으로 남겼다.

| 출처/응답 | 필드 수 | 원본 필드명(대소문자 유지) |
|---|---:|---|
| `seoul-culture` | 24 | CODENAME DATE END_DATE ETC_DESC GUNAME HMPG_ADDR INQUIRY IS_FREE LAT LOT MAIN_IMG ORG_LINK ORG_NAME PLACE PLAYER PROGRAM PRO_TIME RGSTDATE STRTDATE THEMECODE TICKET TITLE USE_FEE USE_TRGT |
| `public-events` | 27 | admfee advantkInfo atpn auspcInsttNm chrgeInfo dscntInfo entncAge eventCo eventEndDate eventEndTime eventNm eventStartDate eventStartTime homepageUrl insttCode insttNm latitude lnmadr longitude mnnstNm opar phoneNumber prkplceYn rdnmadr referenceDate seatNumber suprtInsttNm |
| `culture-info/list` | 12 | area endDate gpsX gpsY place realmName seq serviceName sigungu startDate thumbnail title |
| `culture-info/detail` | 18 | area contents1 endDate gpsX gpsY imgUrl phone place placeAddr placeSeq placeUrl price realmName seq sigungu startDate title url |
| `tour-festival/list` | 29 | addr1 addr2 areacode cat1 cat2 cat3 contentid contenttypeid cpyrhtDivCd createdtime eventenddate eventstartdate festivaltype firstimage firstimage2 lDongRegnCd lDongSignguCd lclsSystm1 lclsSystm2 lclsSystm3 mapx mapy mlevel modifiedtime progresstype sigungucode tel title zipcode |
| `tour-festival/intro` | 22 | agelimit bookingplace contentid contenttypeid discountinfofestival eventenddate eventhomepage eventplace eventstartdate festivalgrade festivaltype placeinfo playtime program progresstype spendtimefestival sponsor1 sponsor1tel sponsor2 sponsor2tel subevent usetimefestival |
| `tour-festival/common` | 28 | addr1 addr2 areacode cat1 cat2 cat3 contentid contenttypeid cpyrhtDivCd createdtime firstimage firstimage2 homepage lDongRegnCd lDongSignguCd lclsSystm1 lclsSystm2 lclsSystm3 mapx mapy mlevel modifiedtime overview sigungucode tel telname title zipcode |
| `seoul-booking-culture` | 24 | AREANM DTLCONT GUBUN IMGURL MAXCLASSNM MINCLASSNM PAYATNM PLACENM RCPTBGNDT RCPTENDDT REVSTDDAY REVSTDDAYNM SVCID SVCNM SVCOPNBGNDT SVCOPNENDDT SVCSTATNM SVCURL TELNO USETGTINFO V_MAX V_MIN X Y |
| `seoul-booking-sport` | 24 | AREANM DTLCONT GUBUN IMGURL MAXCLASSNM MINCLASSNM PAYATNM PLACENM RCPTBGNDT RCPTENDDT REVSTDDAY REVSTDDAYNM SVCID SVCNM SVCOPNBGNDT SVCOPNENDDT SVCSTATNM SVCURL TELNO USETGTINFO V_MAX V_MIN X Y |
| `lifelong-learning` | 27 | edcColseTime edcEndDay edcMthType edcPlace edcRdnmadr edcStartDay edcStartTime edcTrgetType homepageUrl instrctrNm insttCode insttNm lctreCo lctreCost lctreNm lrnAcnutAckestYn oadtCtLctreYn operDay operInstitutionNm operPhoneNumber pntBankAckestYn psncpa rceptEndDate rceptMthType rceptStartDate referenceDate slctnMthType |
| `seoul-booking-education` | 24 | AREANM DTLCONT GUBUN IMGURL MAXCLASSNM MINCLASSNM PAYATNM PLACENM RCPTBGNDT RCPTENDDT REVSTDDAY REVSTDDAYNM SVCID SVCNM SVCOPNBGNDT SVCOPNENDDT SVCSTATNM SVCURL TELNO USETGTINFO V_MAX V_MIN X Y |
| `library/libraries` | 11 | BookCount address closed fax homepage latitude libCode libName longitude operatingTime tel |
| `library/books` | 13 | addition_symbol authors bookDtlUrl bookImageURL bookname class_nm class_no isbn13 no publication_year publisher ranking vol |
| `gov24/services` | 22 | 등록일시 부서명 사용자구분 상세조회URL 서비스ID 서비스명 서비스목적요약 서비스분야 선정기준 소관기관명 소관기관유형 소관기관코드 수정일시 신청기한 신청기한유형 신청방법 전화문의 접수기관 조회수 지원내용 지원대상 지원유형 |
| `gov24/conditions` | 50 | JA0101 JA0102 JA0110 JA0111 JA0201 JA0202 JA0203 JA0204 JA0205 JA0301 JA0302 JA0303 JA0313 JA0314 JA0315 JA0316 JA0317 JA0318 JA0319 JA0320 JA0322 JA0326 JA0327 JA0328 JA0329 JA0330 JA0401 JA0402 JA0403 JA0404 JA0410 JA0411 JA0412 JA0413 JA0414 JA1101 JA1102 JA1103 JA1201 JA1202 JA1299 JA2101 JA2102 JA2103 JA2201 JA2202 JA2203 JA2299 서비스ID 서비스명 |
| `youth-policy` | 60 | addAplyQlfcCndCn aplyPrdSeCd aplyUrlAddr aplyYmd bizPrdBgngYmd bizPrdEndYmd bizPrdEtcCn bizPrdSeCd bscPlanAsmtNo bscPlanCycl bscPlanFcsAsmtNo bscPlanPlcyWayNo earnCndSeCd earnEtcCn earnMaxAmt earnMinAmt etcMttrCn frstRegDt inqCnt jobCd lastMdfcnDt lclsfNm mclsfNm mrgSttsCd operInstCd operInstCdNm operInstPicNm plcyAplyMthdCn plcyAprvSttsCd plcyExplnCn plcyKywdNm plcyMajorCd plcyNm plcyNo plcyPvsnMthdCd plcySprtCn ptcpPrpTrgtCn pvsnInstGroupCd refUrlAddr1 refUrlAddr2 rgtrHghrkInstCd rgtrHghrkInstCdNm rgtrInstCd rgtrInstCdNm rgtrUpInstCd rgtrUpInstCdNm sbizCd sbmsnDcmntCn schoolCd sprtArvlSeqYn sprtSclCnt sprtSclLmtYn sprtTrgtAgeLmtYn sprtTrgtMaxAge sprtTrgtMinAge sprvsnInstCd sprvsnInstCdNm sprvsnInstPicNm srngMthdCn zipCd |

## 근거와 재확인 위치
- 조사 범위: Storage `raw-data/<출처>/2026-12-27/<실행 ID>/`에서 한국 시간 오전 8시 17~18분에 시작한 11개 실행. 각 실행의 `summary.json`과 응답 파일 수·압축 전후 바이트 수가 일치했다. 요청 실패·HTTP 오류·저장 실패는 모두 0건이었다.
- 압축 파일 691개(12,572,525바이트)를 풀어 JSON 230개·XML 461개(총 86,789,209바이트)를 읽었다. 응답 종류별로 모든 항목의 필드명을 모아 부록 B와 대조했다. 항목 수는 행 기준이며, 고유 ID 수는 출처·응답 종류 안에서 중복을 뺀 값이다.
- 수집 당시 코드 `b1f3e1de`: `src/lib/collect/{raw-data,run,store-supabase}.ts`와 `src/lib/collect/sources/`. Storage에는 실제 수신한 응답만 남는다. 이번에 요청하지 않은 상세 정보의 존재 여부나 평소 호출량은 이 자료만으로 알 수 없다.
- DB·화면: `supabase/migrations/20261207000000_collect_and_feed.sql`, `20261222000300_book_holdings_by_region.sql`, `20261223000100_duplicates_follow_fee.sql`, `src/lib/feed-db.ts`, `src/app/items/[id]/page.tsx`.
- 제공기관 명세: [관광공사 국문 관광정보](https://www.data.go.kr/data/15101578/openapi.do) · [도서관 정보나루 매뉴얼](https://www.data4library.kr/downloadApiManual) · [전국 공연행사](https://www.data.go.kr/data/15013106/standard.do) · [전국 평생학습강좌](https://www.data.go.kr/data/15013110/standard.do)
