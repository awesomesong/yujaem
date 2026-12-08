# 무료 행사·교육·나들이 자동 수집 출처 조사 (공공 데이터)

조사일: 2026-12-07. 출처마다 공식 페이지를 직접 열어 본 내용만 적었다. 열어도 안 나온 칸은 '확인 못 함'.
인증키는 발급하지 않았다. 그래서 키가 필요한 API의 실제 응답 건수는 못 셌다. 서울 열린데이터광장은 누구나 쓰는 `sample` 키(한 번에 5건)로만 호출해 봤다.
data.go.kr 페이지 확인 방법: 상세 페이지 HTML에 들어 있는 Swagger 명세(`swaggerJson`)와 미리보기 표를 읽었다. 파일 내려받기는 하지 않았다.

## 한눈에 보기

| # | 출처 | 분야 | 무료 구분 | 시·군·구 | 이미지 | 인증키 | 호출 한도 | 이용 허락 | 갱신 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 한눈에보는문화정보 (한국문화정보원, data.go.kr 15138937) | 공연·전시·축제·교육체험·체육 | `price` 자유 문자열 (상세 조회에만) | 있음 (`sigungu` 응답, area2 요청 변수) | 있음 (`thumbnail`, `imgUrl`) | 필요 (data.go.kr) | 개발계정 10,000 (기간 단위 표기 없음) | 이용허락범위 제한 없음 | 실시간 |
| 2 | 전국공연행사정보표준데이터 (data.go.kr 15013106) | 지자체 공연·행사 | 있음: `chrgeInfo`(요금정보)=무료/유료 값 + `admfee`(관람요금) | 필드 없음, 주소 2개와 제공기관 코드로 추출 | 없음 | 필요 | 개발계정 10,000 | 확인 못 함 (페이지에 표기 없음) | 분기 (매월 초 병합 안내) |
| 3 | 전국문화축제표준데이터 (data.go.kr 15013104) | 축제 | 없음 (요금 필드 없음) | 필드 없음, 주소로 추출 | 없음 | 필요 | 개발계정 10,000 | 확인 못 함 | 분기 |
| 4 | TourAPI 국문 관광정보 (한국관광공사, data.go.kr 15101578) | 축제·관광지·문화시설 | 축제는 `usetimefestival`(이용요금, 자유 문자열), 관광지(12)는 요금 필드 없음 | 있음 (`lDongRegnCd`, `lDongSignguCd` 법정동 코드) | 있음 (`firstimage`, `firstimage2`, 저작권 유형 `cpyrhtDivCd`) | 필요 | 개발계정 1,000 | 데이터는 제한 없음, 이미지는 건별 공공누리 1유형 또는 3유형 | 실시간 |
| 5 | KOPIS 공연예술통합전산망 Open API | 공연 (공연장 등록분) | `pcseguidance`(티켓가격, 자유 문자열, 상세 조회에만) | 있음 (`signgucode` 시도, `signgucodesub` 구군) | 있음 (`poster`, `styurls`) | 필요 (KOPIS 자체 발급, 1인 1키) | 초당 20회 넘으면 중지, 하루 최대치 있다고만 적힘 | 상업적 이용 가능, 출처 표시 의무 | 확인 못 함 (`afterdate`로 변경분 조회 가능) |
| 6 | 서울시 문화행사 정보 (서울 열린데이터광장 OA-15486) | 서울 공연·전시·교육·축제 | 있음: `IS_FREE`=무료/유료 + `USE_FEE` | 있음 (`GUNAME` 자치구) | 있음 (`MAIN_IMG`) | 필요 (서울 열린데이터광장) | 확인 못 함 | 공공누리 1유형 (출처표시, 상업·변경 가능) | 매일 1회 |
| 7 | 서울시 공공서비스예약 (OA-2269 문화행사, OA-2268 교육, OA-2266 체육시설) | 서울 예약형 행사·강좌·체육 | 있음: `PAYATNM`=무료/유료 | 있음 (`AREANM`) | 있음 (`IMGURL`) | 필요 | 확인 못 함 | 이용허락범위 제한 없음 (OA-2269 확인) | 일간 |
| 8 | K-MOOC 강좌정보 API (국가평생교육진흥원, data.go.kr 15042355) | 온라인 강의 | 없음 (요금 필드 없음) | 해당 없음 (온라인) | 있음 (`course_image`) | 필요 | 개발계정 10,000 | 이용허락범위 제한 없음 | 실시간 |
| 9 | 전국평생학습강좌표준데이터 (data.go.kr 15013110) | 지자체 평생학습 강좌 | `lctreCost`(수강료) | 필드 없음, `edcRdnmadr` 주소로 추출 | 없음 | 필요 | 개발계정 10,000 | 확인 못 함 | 분기 |
| 10 | 시네마테크KOFA (한국영상자료원) | 무료 영화 상영 | 공식 이용안내: "모두 무료로 운영" | 서울 마포구 한 곳 | 확인 못 함 | API 없음 (확인한 범위) | - | robots.txt가 일반 봇에 홈 외 전부 금지 | 상영일정 페이지 수시 |

보조 후보(요금 필드 없음, 장소 목록용): 전국관광지정보표준데이터(15021141, 연간, 관광지 소개·시설 정보만), 전국도시공원정보표준데이터(15012890, 연간, 공원 시설), 전국도서관표준데이터(15013109, 연간, 시도명·시군구명 필드 있음).

공통 사항 (data.go.kr): 개발·운영 단계 모두 자동승인, 운영계정은 활용사례 등록 시 트래픽 증가 신청 가능. 공공누리 유형 뜻은 포털 정책 페이지 기준 1유형=출처표시·상업 가능·변경 가능, 3유형=출처표시·상업 가능·변경 금지 (https://www.data.go.kr/ugs/selectPortalPolicyView.do).

## 출처별 메모

### 1. 한눈에보는문화정보조회서비스 (한국문화정보원 / 문화포털)
- 문서: https://www.data.go.kr/data/15138937/openapi.do , 문화포털 안내 https://www.culture.go.kr/industry/apiGuideA.do (개발가이드 zip: https://www.culture.go.kr/guide/docs/new_ppds_guide.zip, 내려받지 않음)
- 요청 주소: `https://apis.data.go.kr/B553457/cultureinfo` + `/period2`(기간), `/area2`(지역), `/realm2`(분야), `/detail2`(상세), `/livelihood2`(문화캘린더)
- 요청 변수: `from`, `to`, `sido`, `sigungu`(area2만), `serviceTp`(A 공연/전시, B 행사/축제, C 교육/체험), `realmCode`(A000 연극, B000 음악, B002 국악, C000 무용, D000 전시, B003 뮤지컬, E000 아동/가족, F000 행사/축제, G000 교육/체험, H000 도서, I000 체육, L000 기타), `keyword`, GPS 범위.
- 목록 응답: `seq, title, startDate, endDate, place, realmName, area, sigungu, thumbnail, gpsX, gpsY, serviceName`. 상세 응답에 `price`(티켓요금), `url`(관람URL), `imgUrl`, `placeAddr`, `contents1`, `phone`.
- 신청·마감: 접수 기간 필드 없음. 마감은 `endDate`(행사 종료)뿐.
- 무료 골라내기: 무료 전용 요청 변수 없음. 목록을 받은 뒤 `detail2`를 건마다 불러 `price` 문자열에서 '무료'를 찾아야 함 → 호출 수가 목록 건수만큼 늘어남 (개발계정 10,000 안에서 설계 필요).
- 하루 무료 건수: 확인 못 함 (키 없음).
- 이미지 재사용: 데이터셋은 '이용허락범위 제한 없음'이지만, 썸네일이 각 기관 포스터라서 별도 권리 표기는 확인 못 함. 출처 표시 의무 문구도 확인 못 함 (문화포털 하단에 공공누리 로고만 있고 유형 표기 없음).
- 위험: 여러 기관 자료를 모은 것이라 KOPIS·서울 문화행사와 같은 행사가 겹칠 수 있음. `price` 자유 문자열 품질.

### 2. 전국공연행사정보표준데이터
- 문서: https://www.data.go.kr/data/15013106/standard.do , API `https://api.data.go.kr/openapi/tn_pubr_public_pblprfr_event_info_api`
- 필드(24 + 기준일자·제공기관): 행사명 `eventNm`, 장소 `opar`, 시작·종료일자, 시작·종료시각, 요금정보 `chrgeInfo`, 관람요금 `admfee`, 할인정보, 입장연령, 예매정보 `advantkInfo`, 홈페이지, 도로명·지번 주소, 위경도, `referenceDate`, `instt_code`, `instt_nm`. 이미지 없음.
- 요청 변수로 모든 필드를 거를 수 있게 돼 있음 (`chrgeInfo=무료`로 조회 가능해 보이나 실제 동작은 키가 없어 확인 못 함). 한 페이지 최대 1,000건.
- 제공기관 226곳(지자체). 수정일 2026-08-27.
- 무료 비율 근거: 상세 페이지 미리보기 표 567행을 세어 보니 `chrgeInfo` 무료 368, 유료 199 (약 65% 무료). 이 중 종료일이 2026-12-07 이후인 행은 무료 27건. 미리보기 표가 전체 데이터인지는 확인 못 함 → 전국 하루 무료 건수는 '수십 건 수준일 수 있다' 이상 말할 수 없음.
- 위험: 미리보기에 2020년 행사까지 남아 있음 → 끝난 행사가 쌓여 있으니 종료일로 반드시 거를 것. 분기 갱신이라 '오늘' 피드에는 늦음. 시·군·구는 주소 문자열 파싱 필요.

### 3. 전국문화축제표준데이터
- 문서: https://www.data.go.kr/data/15013104/standard.do , API `https://api.data.go.kr/openapi/tn_pubr_public_cltur_fstvl_api`
- 필드 15개: 축제명, 개최장소, 시작·종료일자, 축제내용, 주관·주최·후원기관, 전화, 홈페이지, 관련정보, 도로명·지번 주소, 위경도 (+기준일자, 제공기관). 요금·이미지 없음.
- 제공기관 229곳(한국관광공사·지자체), 분기 갱신, 수정일 2026-08-20.
- 미리보기 499행 중 2026-12-07에 진행 중인 축제 5건, 12월 시작 10건. 2014년 행사까지 남아 있음.
- 무료 골라내기: 필드로는 불가. 축제 자체는 입장 무료가 많지만 그건 데이터 근거가 아님 → 사람 확인이나 TourAPI 요금 문자열과 교차 필요.

### 4. TourAPI 국문 관광정보 서비스 (KorService2)
- 문서: https://www.data.go.kr/data/15101578/openapi.do , 한국관광콘텐츠랩 https://api.visitkorea.or.kr (conlab.visitkorea.or.kr로 이동)
- `searchFestival2`: `eventStartDate`, `eventEndDate`, `lDongRegnCd`, `lDongSignguCd`, `modifiedtime`, `arrange`(대표이미지 있는 것만 정렬 가능). 응답: `title, addr1, eventstartdate, eventenddate, firstimage, firstimage2, cpyrhtDivCd, progresstype(취소·행사연기), festivaltype(상시·온라인·격년제), lDongRegnCd, lDongSignguCd, mapx, mapy, modifiedtime`.
- `detailIntro2`(축제 15): `usetimefestival`(설명상 '이용요금'), `discountinfofestival`, `eventplace`, `playtime`, `agelimit`. 관광지(12)에는 요금 필드 없음(이용시간·쉬는날만). 문화시설(14)은 `usefee`.
- `areaCode`·`sigunguCode`는 '미사용항목(삭제예정)' → 법정동 코드(`ldongCode2`)로 거를 것.
- `areaBasedSyncList2`(동기화 목록)로 변경분만 가져올 수 있음.
- 이미지: `cpyrhtDivCd` Type1=공공누리 1유형(출처표시 권장), Type3=1유형+변경금지. 건별로 저장해 표시 방식(자르기·변형 금지)을 달리해야 함.
- 하루 무료 건수: 확인 못 함 (키 없음). 무료 여부는 요금 문자열을 건마다 상세 조회해야 함.
- 위험: 개발계정 1,000회로 상세 조회를 건마다 하면 금방 참. `progresstype`으로 취소·연기 거르기.

### 5. KOPIS 공연예술통합전산망
- 문서: https://kopis.or.kr/por/cs/openapi/openApiList.do?menuId=MNU_00074 , FAQ https://kopis.or.kr/por/cs/openapi/openApiFaq.do?menuId=MNU_00074
- 목록 `http://kopis.or.kr/openApi/restful/pblprfr`: `stdate`, `eddate`(최대 31일), `cpage`, `rows`(최대 100), `signgucode`, `signgucodesub`, `shcate`, `prfstate`, `afterdate`(이후 등록·수정분). 응답: `mt20id, prfnm, prfpdfrom, prfpdto, fcltynm, poster, area, genrenm, openrun, prfstate`.
- 상세: `pcseguidance`(티켓가격, 예 "전석 30,000원"), `dtguidance`(공연시간), `relates`(예매처 이름·URL), `styurls`, `prfstate`, `updatedate`.
- 이용 조건(FAQ 원문 요지): XML만 제공. 1초당 20회 조회 시 중지. 출처 미기재 시 서비스 중단 가능 (예: 출처: (재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)). 상업적 이용은 특별한 사유가 없으면 가능. 키는 1인 1개.
- 포스터 재사용 허락: 확인 못 함.
- 무료 골라내기: 가격 필드는 상세에만 있고 자유 문자열 → 목록 후 상세를 건마다 불러 '무료' 문자열 매칭. 무료 공연 비율은 확인 못 함 (주로 티켓 판매 공연이라 무료는 적을 것으로 추정, 근거 없음).

### 6. 서울시 문화행사 정보 (culturalEventInfo)
- 문서: https://data.seoul.go.kr/dataList/OA-15486/S/1/datasetView.do , 명세 https://data.seoul.go.kr/dataList/openApiView.do?infId=OA-15486&srvType=S
- 호출: `http://openapi.seoul.go.kr:8088/{KEY}/json/culturalEventInfo/{start}/{end}/{CODENAME}/{TITLE}/{DATE}`
- 응답(실제 호출로 확인): `CODENAME, GUNAME, TITLE, DATE, PLACE, ORG_NAME, USE_TRGT, USE_FEE, PLAYER, PROGRAM, ORG_LINK, MAIN_IMG, RGSTDATE, TICKET, STRTDATE, END_DATE, THEMECODE, LOT, LAT, IS_FREE, HMPG_ADDR, PRO_TIME`
- 공공누리 1유형, 원천은 서울문화포털, 매일 1회 갱신(데이터 갱신일 2026-12-07).
- 건수: 전체 `list_total_count` 19,821건(누적). DATE=2026-12-07 조회 시 8건, 2026-12-13 조회 시 20건 (DATE 변수가 정확히 무엇과 맞추는지는 확인 못 함, 시작일 일치로 보임). CODENAME '전시/미술' 338건, '교육/체험' 347건 (분류와 날짜를 같이 주면 날짜가 무시되는 것처럼 보임). sample 키 첫 5건 중 무료 비율은 높았으나 표본이 작아 비율로 쓰지 않음.
- 위험: 누적 데이터라 종료일 필터 필수. 서울만. `MAIN_IMG`는 culture.seoul.go.kr 썸네일 주소.

### 7. 서울시 공공서비스예약 (yeyak.seoul.go.kr)
- 문서: https://data.seoul.go.kr/dataList/OA-2269/S/1/datasetView.do (문화행사), OA-2268 (교육), OA-2266 (체육시설), OA-2271 (전체)
- 서비스명: `ListPublicReservationCulture`, `ListPublicReservationEducation`, `ListPublicReservationSport`
- 응답(실제 호출로 확인): `MAXCLASSNM, MINCLASSNM, SVCSTATNM(접수중 등), SVCNM, PAYATNM(무료/유료), PLACENM, USETGTINFO, SVCURL, X, Y, SVCOPNBGNDT, SVCOPNENDDT, RCPTBGNDT, RCPTENDDT(접수 시작·종료), AREANM, IMGURL, DTLCONT`
- '이용종료된 데이터는 제외' (설명 원문) → 끝난 것 처리가 이미 돼 있음. 일간 갱신.
- 현재 건수(2026-12-07 호출): 문화행사 531, 교육 211, 체육시설 696. 무료 비율은 sample 키 5건 제한으로 못 셈.
- 위험: 체육시설은 대부분 시설 대관(유료)이라 '무료 운동 활동'과 다름. 같은 행사가 회차별로 여러 건일 수 있음.

### 8. K-MOOC 강좌정보 API
- 문서: https://www.data.go.kr/data/15042355/openapi.do , 호스트 `apis.data.go.kr/B552881/kmooc_v2_0`
- `courseList_v2_0`(Page, Size, Org): `id, name, url, course_image, org_name, enrollment_start, enrollment_end, study_start, study_end, professor, public_yn`. `courseDetail_v2_0`: `summary, classfy_name, middle_classfy_name, week, course_playtime, certificate_yn` 등.
- 요금 필드 없음. kmooc.kr 소개·FAQ 페이지에서 '무료' 문구를 찾지 못함 → 무료 여부 공식 근거 확인 못 함. 강좌 페이지에 '종료(청강)' 표시가 있어 끝난 강좌도 청강 가능.
- '오늘' 피드용으로는 수강신청 기간(`enrollment_start~end`) 안인 강좌만 고르면 됨. 지역 필터 해당 없음.

### 9. 전국평생학습강좌표준데이터
- 문서: https://www.data.go.kr/data/15013110/standard.do , API `https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api`
- 필드: 강좌명, 강사명, 교육 시작·종료일자·시각, 강좌내용, 교육대상구분, 교육방법구분(온라인/오프라인/혼합), 운영요일, 교육장소, 정원, 수강료 `lctreCost`, 교육장 도로명주소, 운영기관, 접수 시작·종료일자, 접수방법, 선정방법(추첨 등), 홈페이지. 이미지 없음.
- 제공기관 348곳, 분기 갱신, 수정일 2026-11-03.
- 무료 비율 근거: 미리보기 약 500행에서 수강료가 0·무료인 행 180, 금액인 행 319 (약 36% 무료, 필드 순서로 추정한 대략치). 오프라인 456, 온라인 32, 혼합 12.
- 위험: 수강료가 숫자·문자 섞임. 재료비는 별도 필드가 없어 강좌내용 문구로만 판단 가능 → 재료비 있는 강좌를 거르기 어려움. 분기 갱신이라 접수 마감이 지난 강좌가 많을 수 있음.

### 10. 시네마테크KOFA (무료 상영회)
- 문서: 이용안내 https://www.koreafilm.or.kr/pages/PC_00000004 , 상영일정 https://www.koreafilm.or.kr/cinematheque/schedule
- 이용안내 원문: "시네마테크KOFA는 모두 무료로 운영됩니다." 월·일 정기 휴관. 상영일정 페이지에 날짜·시각·관·등급·제목·감독·GV 여부·예매 버튼.
- API 확인 못 함. robots.txt가 일반 봇(`User-agent: *`)에 홈(`/$`) 외 전부 `Disallow` → 자동 수집 불가, 사람이 넣거나 기관 협의 필요.
- 영화 무료 상영회를 전국 단위로 모은 공식 출처는 찾지 못함. 문화포털·서울 문화행사의 분류에 '영화' 계열이 섞여 있는지는 확인 못 함.

## 확인 못 한 것
- 키가 필요한 API(1~5, 8, 9)의 실제 응답과 전국 하루 무료 건수.
- 표준데이터 2·3·9의 이용허락범위(상세 페이지에 유형 표기 없음)와 미리보기 표가 전체인지 여부.
- 문화포털 썸네일·KOPIS 포스터의 이미지 재사용 허락, 문화포털 출처 표시 의무.
- KOPIS 갱신 주기와 하루 최대 호출 수(개발가이드 문서에 있다고 함, 내려받지 않음).
- 서울 열린데이터광장 인증키 호출 한도, `DATE` 요청 변수의 정확한 뜻.
- K-MOOC 수강 무료 여부를 밝힌 공식 문구.
- 지자체 평생학습 포털 '늘배움'(lll.or.kr): 접속 실패.
- 운동·야외: 전국 단위로 무료 러닝·등산·요가 프로그램을 주는 공식 API는 찾지 못함. 국립공원공단 탐방 프로그램(비용 필드 있는 파일 데이터가 있다는 검색 결과)과 국민체육진흥공단 스포츠가치센터 체험프로그램 API는 공식 페이지를 열어 보지 못함.
