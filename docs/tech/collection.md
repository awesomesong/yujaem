# 수집과 저장

무료 항목을 출처에서 모아 Supabase에 저장하는 방식. 출처별 API와 이용 조건은 `research/auto-collection-sources/report.md`, 실제 응답과 양은 `research/real-data-volume-check/report.md`.

## 1. 흐름
출처 하나 = `Source` 구현 하나. 매일 아래 순서로 돈다.

1. **가져오기** `fetch(since)`: 출처 API를 페이지로 부른다. 원본 응답은 Zod로 검사하고, 모양이 다르면 그 출처만 실패로 기록한다(https://zod.dev)
2. **고르기** `normalize(raw)`: 원본 한 건을 `ItemDraft` 또는 `Rejected(이유)`로 바꾼다. 무료 판정·분야·지역·날짜를 여기서 정한다(3절). `Rejected`는 어느 테이블에도 저장하지 않는다(원본 포함). 남는 것은 `collect_runs`의 이유별 건수뿐이다
3. **저장**: `(source_id, source_item_id)` 기준 upsert. 처음 보면 넣고, 있으면 바뀐 칸만 고친다(https://supabase.com/docs/reference/javascript/upsert). 이번에 받은 항목은 모두 `last_seen_at = now()`. `status`는 upsert 칸에 넣지 않고(사람이 숨긴 `hidden`이 다시 보이지 않게), 이번에 받은 항목 중 두 가지만 `visible`로 되살린다: 사라졌다가 다시 나온 `gone`, 출처가 기간을 늘려 `ends_on`이 오늘 이후이거나 없어진 `ended`(https://supabase.com/docs/reference/javascript/or)
4. **끝난 것 내리기**: `ends_on`이 한국 시간 오늘보다 앞이면 `status = 'ended'`(4절 날짜 기준)
5. **사라진 것 내리기**: 그 출처를 오류 없이 끝까지 받았고 받은 수가 지난 성공 때의 절반 이상일 때만, 이번 실행 시작 전 `last_seen_at`인 그 출처 항목을 `status = 'gone'`. 지우지 않는다(저장한 사람의 저장함이 가리키므로). 받은 수가 갑자기 줄면 출처 장애로 보고 건너뛰고 `collect_runs`에 남긴다
6. **기록**: `collect_runs`에 받은 수·무료 수·넣은 수·고친 수·거른 이유별 수·오류, 요금이 애매해 거른 행사 목록(`unclear_fees`, 3절 출처 요금 규칙). 이 표가 harness.md L1 계약 점검의 숫자다. 책(정보나루)은 실패했거나 10초 넘게 걸린 호출도 `call_issues`에 하나씩 남긴다(5절). Vercel 실행 로그는 Hobby에서 1시간만 남아(https://vercel.com/docs/logs/runtime) DB에 둔다
7. **깨진 글자 알림**: 저장한 항목의 제목·장소에 `decodeEntities`가 풀지 못한 HTML 문자(`&...;`)가 남았으면 항목은 그대로 보이고, 실행 끝에 그 제목들(10개까지)을 슬랙 Incoming Webhook(`SLACK_WEBHOOK_URL`, 없으면 보내지 않음)으로 한 번 보낸다. `POST` JSON `{text}`, 글의 `&` `<` `>`만 바꾼다. 알림이 실패해도 수집은 성공으로 둔다. 테스트는 가짜 `Alert`(https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/ · https://docs.slack.dev/messaging/formatting-message-text/, 근거 `../../research/slack-collect-alert/report.md`)
8. **애매한 요금 알림**: 요금 글에 '무료'가 있는데도 거른 행사는 저장하지 않으므로, '제목 | 요금 글'을 `unclear_fees`에 남기고 지난 성공 기록에 없던 것만 보낸다. 형식은 7단계와 같고, 깨진 글자 알림과 섞이지 않게 원문 점검과 같은 채널(`SLACK_CHECK_WEBHOOK_URL`, 없으면 `SLACK_WEBHOOK_URL`)로 보낸다. 잘못 거른 무료 행사를 찾으면 정답표(`fee-cases.test.ts`)에 넣고 규칙을 고친다

**고르기만 해 보기**: `/api/cron/collect/[출처]?dry=1`은 인증은 같고, 지역 표만 읽어 메모리 저장소(`store-memory.ts`)로 위 흐름을 돌린 뒤 받은 수·남는 수·거른 이유별 수·애매한 요금 글만 돌려준다. DB에 쓰지 않고 알리지 않는다. 고르기 규칙을 바꾼 뒤 실제 출처로 확인할 때 쓴다

**원문 점검**(수집과 따로 `/api/cron/check-originals`, 하루 한 번, 240초까지, `?dry=1`이면 결과만): 피드에 보이는 항목의 원문을 열어, 틀린 항목은 그날 바로 숨기고 알린다. AI 없이 아래 규칙만 쓴다. 근거와 실제 원문 시험은 `../../research/original-link-check/report.md`
- 대상: `visible`과 점검에 걸려 숨긴 `flagged` 항목, 책이 있는 도서관의 누리집. 정부24·온통청년은 뺀다: 없는 사업 주소에도 200을 주고 응답 HTML에 사업 제목이 없어 판정하지 못한다(사라진 사업은 위 5단계가 내린다). 숨긴 것과 지난번에 판정 못 한 것은 매일 먼저, 나머지는 안 본 것(새 항목, 수집에서 내용이 바뀐 항목)부터 7일마다. 누리집 10곳을 동시에, 같은 누리집은 하나씩 1초 띄워 부르고 같은 주소는 한 번만 연다
- **죽은 링크**: 404·410(https://httpwg.org/specs/rfc9110.html#status.404)이거나 주소를 찾지 못하면(DNS) 바로 `flagged`. 403·429(https://www.rfc-editor.org/rfc/rfc6585#section-4)·5xx·접속 거부·시간 초과(15초 `AbortSignal.timeout`)는 점검만 막힌 것일 수 있어 상태를 바꾸지 않고, 3번 이어지면 알린다
- **요금 판정**: 항목 제목이 페이지 대표 제목(`<title>`·h1~h4·`og:title`)에 있을 때만 본다. 목록이나 기관 첫 화면에 섞인 다른 행사 요금을 거르기 위해서다. 판정은 `classifyFee`(`src/lib/collect/free-rules.ts`, 정답표 `fee-cases.test.ts`·`fee-owner.test.ts`): 돈마다 무엇의 요금인지 먼저 본다. 주차 요금은 말 순서와 상관없이 빼고('주차장 이용 요금은 5분 당 400원'), 요금 말(입장료·참가비·이용료·가격 등)에서 다음 요금 말 앞까지 최대 30자 안에 0원이 아닌 금액·바로 붙은 '유료'·'개인 부담'·'구매 필수'가 있으면 돈이 든다고 본다. 그 앞에 '무료'·'없음'이 있으면 세지 않는다. '납부'·'별도'와 검색 메뉴의 '유료'는 무료 행사 원문에도 많아 세지 않는다(2026-12-23 제목이 맞은 실제 무료 행사 원문 82개에서 잘못 숨긴 것 0개). 돈이 든다는 말이 없으면 **무료**(출처의 무료를 뒤집을 근거가 없다)
  - 돈이 모두 고르는 것(체험, 회전목마 같은 놀이기구, 의상 대여)에 붙었고 글에 '필수'·'의무'·'전원'이 없으면 **유료 체험**, 먹거리·기념품에만 붙었으면 **무료**, 그 밖에는 **유료**. '입장료 및 먹거리 비용 5,000원'처럼 입장료와 묶어 쓴 돈은 입장료다. 원문만 보고 입장이 무료인지는 짐작하지 않는다
  - 유료는 `flagged`(사유 '유료 문구'). 유료 체험은 여행·나들이면 숨기지 않고 `check_reason = '유료 체험'`으로 두어 두 딱지를 단다: 저장된 항목은 출처가 이미 무료라고 했고, 원문에서 돈이 드는 것이 체험뿐이기 때문이다. 다른 분야는 유료처럼 숨긴다. '참가비'는 필수인지 알 수 없어 유료다
- **되돌리기**: 다음 날 200이고 요금이 없으면 `visible`. 전에 대표 제목이 맞았던 항목은 제목도 다시 보여야 한다(200으로 오는 오류 화면). 제목이 없으면 숨김과 '유료 체험' 사유를 그대로 둔다. 사람이 숨긴 `hidden`은 건드리지 않는다
- **책**: 요금은 보지 않는다. 누리집이 죽은 도서관을 소장 줄·원문 버튼에서 빼고 다른 소장 도서관으로 잇는다. 열리는 도서관이 하나도 없으면 책을 `flagged`로 숨긴다(DB 함수 `refresh_book_links()`)
- 걸린 항목은 피드·검색·새 저장에서 빠지고, 이미 저장한 사람의 저장함에는 끝난 항목 쪽에 남는다
- 알림: 새로 숨긴 것·되돌린 것·3번 이어서 열지 못한 것을 누리집별 수와 10개까지의 제목·링크로 한 번 보낸다. 형식은 1절 7단계와 같고, 수집 알림과 채널을 나누려고 `SLACK_CHECK_WEBHOOK_URL`(없으면 `SLACK_WEBHOOK_URL`)로 보낸다
- 기록: `collect_runs`에 `source_id = 'original-check'`로 점검한 항목 수(`received`)·이유별 숨긴 수(`rejected`)·되돌린 수(`updated`). **정확도 = 1 − 이번 주 숨긴 수 ÷ 점검 수**이고 harness.md L1 계약 점검에서 본다

상세 조회가 필요한 출처(한눈에보는문화정보 `detail2`, 관광공사 `detailIntro2`)는 처음 보는 항목과 목록의 시작일·종료일이 바뀐 항목만 상세를 부른다(요금도 바뀌었을 수 있어 옛 '무료'로 되살리지 않는다). 나머지는 목록 값만 비교한다.

## 2. 일정과 한도
- Vercel Cron, 출처마다 cron 하나, 하루 한 번. Hobby 요금제는 하루 한 번까지, 시각은 ±59분(https://vercel.com/docs/cron-jobs/usage-and-pricing)
- 수집은 UTC 20:00~21:40(한국 시간 오전 5시~6시 40분)에 10분 간격으로 돈다. 원문 점검은 ±59분이 밀려도 수집과 겹치지 않게 UTC 00:00(한국 시간 오전 9시)에 돈다
- 함수 한 번은 최대 300초(https://vercel.com/docs/functions/configuring-functions/duration). 누적이 큰 표준데이터는 요청 변수로 걸러 받는다(공연행사 `chrgeInfo=무료` 약 5천 건 3초, 평생학습 `lctreCost=0` 약 1만 6천 건 16쪽 10초). 거를 변수가 없어 한 번에 다 못 받는 출처가 생기면 `source_cursors`에 다음 페이지를 남기고 이어 받는다
- 호출 한도: 공공데이터포털 개발계정 한눈에보는문화정보 10,000/일, 관광공사 1,000/일, 그리고 초당 10건(넘으면 429, 응답 머리 `X-RateLimit-Limit`). 상세는 초당 8건으로 띄워 부르고 429면 1·2·4초 쉬고 다시 부른다. 무료가 아닌 항목은 저장하지 않아 날마다 상세를 다시 부르므로 한눈에보는문화정보는 하루 약 800번, 100초 남짓 걸린다(2026-12-07). 끊긴 수집 요청도 서버에서는 끝까지 돌며 호출을 쓴다
- 도서관 정보나루: 공식 안내(https://www.data4library.kr/apiUtilization)에는 호출 한도도 쪽 크기 상한도 없다(비공식: 하루 500건, 서버 IP를 등록하면 3만 건. Vercel은 고정 IP가 없다). 실제 응답에 맞춘 규칙(2026-12-13, `research/real-data-volume-check/report.md`):
  - 도서관 목록(`libSrch`)은 XML로 50곳씩 받는다. `pageSize`가 100 이상이면 본문 없이 200이 오고, 주소 칸이 없는 도서관이 든 쪽은 JSON만 본문 없이 온다. 처음 부르는 쪽은 본문 없이 오다 1분쯤 뒤에 오므로 본문이 없으면 3·6·12초 쉬고 다시 부른다
  - 도서관 목록은 `libraries`에 두고 한 번 실행에 5쪽씩만 이어 받는다(다음 쪽은 `source_cursors.list_page`). 못 받은 쪽은 다음 실행이 다시 부르고, 그날은 저장해 둔 목록으로 인기 대출을 부른다. 받은 수가 `numFound`에 닿은 쪽에서 목록 한 바퀴가 끝난다. `numFound`보다 앞인데 빈 쪽은 일시 장애로 보고 바퀴를 끝내지 않는다. 첫 쪽부터 비면 출처 장애로 보고 실패로 남긴다
  - 바퀴가 끝나면 안 나온 도서관을 소장 줄과 함께 지운다(DB 함수 `sync_library_list()`). 한 실행에 받은 바퀴는 그 바퀴에 안 나온 도서관을, 여러 날에 걸친 바퀴는 두 바퀴 연속 안 나온 도서관을 지운다(`list_lap_started_at`·`list_prev_lap_started_at`). 목록이 이름순이라 바퀴 도중 앞 순서 도서관이 빠지면 쪽이 당겨져 한 곳을 못 볼 수 있어서다
  - 인기 대출은 저장해 둔 도서관 450곳씩 부르고 다음 도서관 코드를 `source_cursors.next_page`에 남겨 다음 날 이어 부른다. 실행 시작부터 240초가 지나면 거기서 멈추고 그 자리를 남긴다(실측: 목록 5쪽 + 100곳 83초). 전국을 한 바퀴 도는 데 며칠 걸린다. 다시 부른 도서관은 그 도서관의 소장 줄을 이번 것으로 바꾼다. 하루 호출은 목록 5쪽(다시 부르기 포함 최대 20번) + 450곳으로 비공식 한도 안에 든다
  - 이 출처는 1절 5단계 대신 소장 도서관이 0곳이 된 책을 gone으로 한다(DB 함수 `sync_book_holdings()`). 고르기 규칙을 바꾸면 도서관을 다시 부르는 한 바퀴 동안 뺄 책이 차례로 내려간다
  - 책이 통째로 내려가지 않게, 20곳 이상에서 응답을 받은 날 그중 절반 넘는 도서관에서 보여 줄 책이 0권이면 저장하지 않고 실패로 남긴다(평소에는 응답한 도서관 79곳에서 평균 9.5권, 2026-12-13). 이 출처를 받다가 실패하면 1절 7단계와 같은 방식으로 슬랙에 알리고, 지난 책이 그대로 보인다
- 크론 요청은 `CRON_SECRET`으로 확인한다(https://vercel.com/docs/cron-jobs/manage-cron-jobs)

## 3. 출처별 고르기 규칙
| 출처 | 무료 판정 | 오늘 이후 | 분야 | 지역 | 사진 |
|---|---|---|---|---|---|
| 전국평생학습강좌표준데이터 | `lctreCost`가 0·무료이고 재료비 규칙(아래)에 걸리지 않음. 내용 `lctreCo`가 비었거나 제목뿐이면 `Rejected(정보 부족)` | `rceptEndDate`와 `edcEndDay`가 모두 오늘 이후(접수 마감이 교육 끝난 뒤로 적힌 강좌가 있다). 온라인이 아닌 강좌(`edcMthType`)는 `edcStartDay`가 오늘보다 앞이면 `Rejected(이미 시작)`, 오늘 시작은 남긴다 | 요리 수업(아래 요리 줄) → 요리, 그 밖의 오프라인·혼합 → 교육, 온라인 → 공부 | `edcRdnmadr` 주소. 온라인은 지역 없음, 다만 대상(`edcTrgetType`)이 '청도군민'·'지역주민'처럼 군민·구민·시민·도민·주민으로 끝나면 주소의 시·군·구에 붙인다 | 없음 → 글자 표지 |
| 전국공연행사정보표준데이터 | `chrgeInfo` = 무료. 내용 `eventCo`가 비었거나 제목뿐이면 `Rejected(정보 부족)` | `eventEndDate` ≥ 오늘 | 전시·공연 | `rdnmadr`·`lnmadr` 주소 | 없음 |
| 한눈에보는문화정보 | `detail2`의 `price`를 출처 요금 규칙(아래)으로. 유료 체험은 여행·나들이만 남기고(아래), 다른 분야는 `Rejected(유료)` | `period2`로 오늘부터 60일 안에 열리는 것 | `realmName`: 음악/콘서트·전시·연극·뮤지컬/오페라·무용/발레·국악 → 전시·공연, 교육/체험 → 교육, 행사/축제 → 여행·나들이. 아동/가족·기타와 그 밖의 값은 `Rejected(분야 모름)` | `area`·`sigungu`(옛 이름 광주·전남, '서울시'도 옴), 안 되면 `placeAddr` 주소 | `thumbnail`, 이용 허락 확인 전엔 안 보임 |
| 관광공사 국문 관광정보(축제) | `detailIntro2`의 `usetimefestival`을 출처 요금 규칙(아래)으로. 유료 체험은 딱지로 남긴다(아래). 프로그램 글도 재료비 규칙으로 본다 | `eventenddate` ≥ 오늘, `progresstype` 취소·연기 거름 | 여행·나들이 | `lDongRegnCd`·`lDongSignguCd`, 안 되면 `addr1` 주소 | `firstimage`, `cpyrhtDivCd` Type1·Type3만, Type3은 자르기 없이 |
| 전국문화축제표준데이터 | 요금 칸 없음 → 단독으로는 넣지 않고 관광공사 축제와 이름·날짜로 맞을 때 겹침 확인용 | | | | |
| 서울 문화행사 정보 | `IS_FREE` = 무료 | `END_DATE` ≥ 오늘 | `CODENAME`: 전시/미술·클래식·콘서트·국악·무용·연극·뮤지컬/오페라·독주/독창회 → 전시·공연, 교육/체험 → 교육, 축제-* → 여행·나들이, 영화 → 영화, 기타와 그 밖의 값은 `Rejected(분야 모름)` | 서울 + `GUNAME` | `MAIN_IMG`(공공누리 1유형) |
| 서울 공공서비스예약 | `PAYATNM` = 무료. 재료비 규칙은 `DTLCONT`에서 모든 항목에 붙는 이용 안내(1·2절)를 빼고 '3. 상세내용' 뒤만 본다 | `SVCSTATNM`이 접수종료가 아니고 `SVCOPNENDDT`·`RCPTENDDT` ≥ 오늘 | 문화행사(OA-2269) `MINCLASSNM`: 공원탐방·산림여가 → 여행·나들이, 전시/관람·문화행사 → 전시·공연, 교육체험 → 교육, 서울형키즈카페와 그 밖의 값은 `Rejected(분야 모름)`. 체육시설(OA-2266)은 운동·야외 + `conditions`에 시설 예약. 교육(OA-2268)은 요리 수업 → 요리, 그 밖의 모든 `MINCLASSNM`(청년정보·자연/과학·역사 등) → 교육 | 서울 + `AREANM`. 과천시·고양시처럼 서울 밖 시설은 전국에서 하나로 정해지는 시·군·구 이름으로 | `IMGURL` |
| K-MOOC | 응답·누리집에 수강료 칸·무료 문구가 없어 수집하지 않는다. 응답에 수강료 칸이 생기면 그 칸이 무료인 강좌만 공부 분야로 넣는다 | | | | |
| 도서관 정보나루 | 공공도서관 소장 책은 무료 대출이라 모두 무료. 도서관마다 지난 30일 20~39세 인기 대출 중 교양·실용·전문 책 30권(`loanItemSrchByLib`, `from_age=20&to_age=39&addCode=0;1;9&pageSize=30`, 공식 매뉴얼 https://www.data4library.kr/downloadApiManual 29·58쪽)을 받아 뺄 책을 거른 뒤 순위 높은 10권. 뺄 책: 국내 ISBN(`isbn13`이 978-89·979-11로 시작)이 아닌 것은 `Rejected(국내 책 아님)`. 부가기호가 없는 외국 원서와 DVD·LP·보드게임 같은 상품 코드가 섞여 온다(2026-12-13 실제 192건 중 55건). 그리고 ISBN 부가기호(`addition_symbol`) 첫 자리가 4 청소년·5·6 학습참고서·7 아동인 책(https://nl.go.kr/seoji/contents/S20101050000.do ISBN 구조), 제목에 토익·TOEIC·토플·텝스·오픽·JLPT·HSK·기출·문제집·모의고사·수험서·자격증·필기·실기·기능사·산업기사·컴퓨터활용능력·공인중개사·한국사능력검정·공무원·NCS·적성검사·9급·7급이 있거나 제목·출판사에 해커스·에듀윌·시대고시·시대에듀·박문각·시나공이 있는 수험서(부가기호 1 실용으로는 가를 수 없다). `Rejected(어린이·수험서)`로 센다. 부가기호가 비었거나 0·1·9가 아니면 독자 대상을 알 수 없어 `Rejected(독자 대상 모름)`으로 뺀다: 정보나루는 그림책의 부가기호를 비워 보내기도 한다(2026-12-24 전국 20~30대 인기 대출 1,000건 중 빈 값 46건, 국립중앙도서관에서 보니 약 절반이 아동·청소년 책. 일반 책도 함께 빠진다). `addCode`를 준 누리집 자료 1,000건에는 빈 값과 4~7이 0건이었다. 도서관별 응답은 `collect_runs`의 이 이유 건수로 본다. 20~39세 대출에도 아동 책이 많다(2026-12-13 한 도서관 10권 중 9권). 대출 가능 여부 API는 부르지 않는다 | 상시(`ends_on` 없음). 소장 도서관이 0곳이 되면 gone | 책. 책 하나 = 항목 하나(`source_item_id` = ISBN13), `creator_text` = 저자 · 출판사 | 소장 도서관(`libSrch`의 `address`)의 시·군·구. 누리집이 없는 도서관은 `Rejected(링크 없음)`, 주소를 못 바꾸면 `Rejected(지역 모름)`으로 세고 부르지 않는다 | `bookImageURL`. 이용 허락 확인 전이지만 예외로 보인다(5절 `image_url`) |
| 온통청년 청년정책 `getPlcy`(https://www.youthcenter.go.kr/cmnFooter/openapiIntro/oaiDoc) | 구직자가 받는 지원이라 요금 칸 없이 무료로 본다. 지원 내용에 신청자·본인 부담이 있으면 재료비로 거른다. 월급을 주는 인턴의 '자부담'(채용 기관 몫)·'본인부담금'(4대보험)은 비용이 아니다 | 신청 기간 구분(`aplyPrdSeCd`) 0057001은 `aplyYmd`에서 지금 열렸거나 다음에 열릴 기간, 0057002는 상시(본문에 '신청기간: 날짜 ~ 날짜'가 있으면 그 기간), 0057003은 마감. 상시라도 사업 끝날(`bizPrdEndYmd`)·본문의 행사 일시·제목의 해가 지났으면 끝남. 날짜를 못 읽거나 박람회·설명회면 `period_unclear` | 취업. 중분류(`mclsfNm`)에 취업, 취업 요건(`jobCd`)에 0013003 미취업자나 0013010 제한 없음, 나이가 20~39세와 겹침, 제목·설명에 취업 말. 기업·대학·고등학교가 신청하는 사업과 농어촌·산업 육성 사업은 제목으로 `Rejected(대상 아님)` | `zipCd`(시·군·구 코드 여러 개). 하나면 그곳(제목이 같은 시·도의 다른 시·군·구로 시작하면 제목), 한 시·도의 다섯 곳 이상(제주는 둘)이면 시·도 전체, 열두 시·도 이상이고 제공 기관이 중앙부처(`pvsnInstGroupCd` 0054001)면 전국. 지자체가 여러 시·도 코드를 넣었으면 주관 기관 이름의 지역. 나머지는 `Rejected(지역 모름)` | 없음 → 글자 표지 |
| 정부24 공공서비스 `serviceList` + `supportConditions`(https://www.data.go.kr/data/15113968/openapi.do, `서비스ID`로 잇는다) | 위와 같음. `지원유형`에 융자가 있으면 거름 | `신청기한`은 사람이 쓴 글이다. 날짜를 읽으면 `ends_on`으로 마감을 판정하고, '상시신청'은 상시, 나머지('예산 소진 시', '매년 6월')는 `period_unclear`로 저장해 '기간은 원문 확인'으로 보인다 | 취업. `사용자구분`에 개인, `JA0327`(구직자/실업자) = Y, 나이 `JA0110`~`JA0111`이 20~39세와 겹침, 제목·요약에 취업·면접·자격증·일경험 같은 말. 제목이 창업·재직자·농어업인·중장년·장애인·여성·학교 밖 청소년·한부모·외국 국적·간호사 등 다른 대상이거나 공공근로·조사원 같은 일자리 자체, 실업급여류면 `Rejected(대상 아님)`. 본인 부담금이 생길 수 있는 사업(국민내일배움카드)은 싣지 않는다 | `소관기관명`의 시·도·시·군·구. 시·도 사업은 `sido_code`만 채우고, 중앙행정기관·공공기관은 `is_nationwide`, '재단법인…' 이름은 대응표로. 구를 고르면 그 구 + 시·도 전체 + 전국이 함께 보인다 | 없음 → 글자 표지 |
| 요리(무료 쿠킹 클래스) | 교육 출처(평생학습·서울 공공서비스예약 교육)에서 직접 만드는 요리 수업만 요리 분야로 나눈다: 제목에 요리·쿠킹·베이킹·제과·제빵·반찬·김치·떡·케이크. 음식 주제 강의와 커피·음료 수업은 요리가 아니다. 무료·재료비 규칙은 위와 같다 | | 요리 | | |

- **취업 지역 거르기**: 시·군·구를 고르면 그 시·군·구 사업, 그 시·도 전체 사업, 전국 사업을 함께 보인다. 거기 살면 모두 신청할 수 있기 때문이다
- **취업 두 출처**: 정부24 규칙은 실제 응답 10,870건으로 정했고 88건이 통과한다(말 목록은 `src/lib/collect/job-rules.ts`, 결과는 `../../research/job-support-sources/report.md`). `지원내용`의 '실비'는 응시료·교통비를 돌려준다는 뜻이 많아 '재료 실비'만 비용으로 본다. 매일 바뀌는 `조회수`는 `raw`에 담지 않는다. 온통청년은 실제 응답 4,000건으로 정했고 130건이 통과한다. 원문 링크는 정책 번호로 여는 온통청년 상세. 호출은 100건씩 40쪽, 30초 안쪽이고 공식 명세에 한도가 적혀 있지 않다. 서울 공공서비스예약의 취업 특강은 교육 분야 그대로 둔다
- **출처 요금 규칙**(요금 칸을 글로 주는 한눈에보는문화정보·관광공사 축제, `sourceFee`, 정답표 `fee-cases.test.ts`·`fee-owner.test.ts`·`fee-optional.test.ts`): 무료로 들어가서 유료인 것을 골라서 할 수 있으면 받는다. 글에서 값(무료·유료·금액·별도)을 찾고, 값마다 그 주인이 무엇인지 본다. 글의 모든 토막을 알 때만 받는다. 근거는 `../../research/fee-optional-rules/report.md`

  | 차례 | 보는 것 | 판정 |
  |---|---|---|
  | 1 | 누구나 무료라고 시작하지 않는다: '어린이 무료', '일부 무료', '유료(군민 무료)' | 유료 |
  | 2 | 꼭 해야 한다: '필수', '전원', '구매 시' | 유료 |
  | 3 | 유료인 것이 들어가는 것 자체다: 입장료·좌석·현장 구매, 주인 없는 '참가비 5,000원', 대상별 요금 | 유료 |
  | 4 | 유료인 것이 골라서 하는 것이다: 체험·프로그램·놀이기구·의상 | 유료 체험 |
  | 5 | 유료인 것이 사는 것뿐이다: 먹거리·판매·상품·부스 | 입장 무료 |
  | 6 | 유료인 것이 주차뿐이거나 없다 | 무료 |
  | 7 | 무엇이 유료인지 모른다: '무료(일부 유료)', 이름만 적힌 '죽녹원 3,000원', 모르는 말 | 유료 |

  유료는 `Rejected(유료)`. 스케이트 대여·음료·특별전은 그것이 행사 자체일 수 있어 4·5번에 넣지 않는다. 새 말은 `free-rules.ts`의 `ACTIVITY`·`GOODS`에만 더한다
- **유료 체험·입장 무료**: 입장은 무료이고 고르는 것에만 돈이 드는 여행·나들이 항목은 거르지 않는다. 체험·놀이기구·의상 대여가 유료면 `conditions`에 '입장 무료'·'유료 체험', 먹거리·상품만 유료면 '입장 무료'만 담는다(`feeTags`). 원문 점검이 찾은 것은 `check_reason`에 두고 읽을 때 같은 딱지를 더한다(1절). 요금 칸과 소개 글을 함께 보아(`eventFee`) 소개 글에 입장료·참가비가 있거나 꼭 해야 하는 체험·구매·대여가 있으면 유료로 거르고, 체험비가 더 있으면 '유료 체험'도 단다
- **재료비 규칙(모든 출처)**: 요금 칸이 무료여도 제목·내용·요금 글에 '재료비', '재료 구입', '재료 실비', '자부담'이 있거나 '실비'가 요금 말로(뒤에 금액·괄호·부담·별도) 쓰이면 `Rejected(재료비)`로 수집하지 않는다. '재료비 없음'·'재료비: 없음'·'재료비 무료'·'재료비 0원'·'재료 제공'처럼 없다고 밝힌 말은 빼고 보고, 뒤에 다른 비용이 함께 있으면 그대로 거른다. 보증금·구매 조건 증정도 같은 방식으로 거른다. 2026-12-07 평생학습 무료·접수중 746건에서는 걸린 것이 0건이었다(요금 칸에 금액이 들어가 이미 빠지는 것으로 보임)
- 수집은 원본(`raw`)이 달라진 항목만 고친다. 고르기 규칙을 바꿔 저장된 항목도 다시 써야 하면, 해당 항목의 `raw`에 표시를 남기는 마이그레이션 하나를 둔다(예: `20261223000000_partly_paid_refresh.sql`). 다음 수집이 한 번 다시 쓰고, 날마다의 조회는 늘지 않는다
- 사전 신청·선착순·추첨·시설 예약은 거르지 않고 `conditions`에 담아 딱지로 보인다(spec.md 수용 조건 3)
- 원문 링크가 없는 항목은 `Rejected(링크 없음)`으로 수집하지 않는다. 링크 칸: 평생학습 `homepageUrl`(2026-12-07 무료·접수 중 746건 중 369건이 비어 빠진다), 공연행사 `homepageUrl`, 한눈에보는문화정보 `url`(없으면 `placeUrl`), 관광공사 `eventhomepage`(없으면 `detailCommon2`의 `homepage`), 서울 예약 `SVCURL`. scheme이 빠진 주소(`www.…`)는 `http://`를 붙이고, HTML(`<a href>`·`&amp;`)은 풀어서 쓴다
- 공연행사·평생학습의 원문 주소는 운영·주관 기관 누리집이라 행사 페이지가 아닐 수 있다. 이 두 출처는 원문 점검에서 지금 내용으로 대표 제목이 맞은 항목(`check_has_title`, 내용이 바뀌면 다시 점검할 때까지 아님)만 상세에 원문 버튼을 보이고, 나머지는 버튼 자리에 누를 수 없는 '신청·문의: {`original_site`}'를 보인다(`src/lib/source-link.ts`). 다른 출처는 주소가 첫 화면이어도 버튼을 보인다
- 같은 행사가 여러 출처에 있으면 제목(띄어쓰기 무시)·시작일·시·군·구가 같은 것을 하나로 보고, 하나만 보인다. 요금은 가장 조심스러운 판정을 따른다: 하나라도 원문에서 유료로 확인되면(`check_reason`이 '유료 문구') 모두 숨기고, '유료 체험' 딱지가 있는 쪽을 먼저 보인다. 그다음은 사진이 있는 쪽, 먼저 받은 쪽이다. 나머지는 `status = 'duplicate'`. 수집이 끝날 때마다 DB 함수 `mark_duplicates()`로 다시 정해, 보이던 쪽이 끝나거나 사라지면 남은 쪽이 돌아온다. 취업은 상시와 시·도 전체·전국 사업이 많아, 같은 지역 범위에서 해·지역 이름·'지원사업' 같은 꼬리를 뗀 이름(`job_title_key()`)이 같으면 하나로 본다. 같은 수집에서 함께 들어온 것끼리는 신청 끝날이 적힌 쪽이 남는다. 사람이 숨긴 항목은 건드리지 않는다

## 4. 날짜 기준
'오늘'은 언제나 한국 시간(`Asia/Seoul`) 날짜다. 서버(Vercel·Supabase)는 UTC로 돌아서 그대로 쓰면 밤 9시~자정에 하루가 어긋난다.
- DB: `(now() at time zone 'Asia/Seoul')::date`. 날짜 칸은 `timestamptz`가 아니라 `date`
- 코드: 오늘 날짜를 만드는 함수 하나(`todayInSeoul()`)만 쓴다. `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })`로 'YYYY-MM-DD'를 만든다(https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat). `new Date().toISOString().slice(0, 10)`은 UTC라 쓰지 않는다
- D-숫자 = `ends_on − 오늘(한국)` 날 수. 0이면 'D-day', 1~7이면 'D-숫자'. 서버에서 계산해 내려보내 기기 시계·지역에 따라 달라지지 않게 한다
- 테스트: 가짜 시계로 한국 시간 23:30(UTC 14:30)과 00:30(UTC 전날 15:30)에서 D-숫자가 맞는지

## 5. 테이블
Supabase Postgres, SQL 마이그레이션(`supabase/migrations/`)으로 만든다(https://supabase.com/docs/guides/deployment/database-migrations). 모든 테이블 RLS를 켠다(https://supabase.com/docs/guides/database/postgres/row-level-security). 칸 이름과 모양은 마이그레이션이 원본이고, 여기에는 칸에 무엇을 넣는지의 결정만 둔다.

**items**: 피드에 보이는 무료 항목만. 무료가 아닌 것은 넣지 않는다
- `(source_id, source_item_id)`가 한 항목. 같은 출처를 두 번 받아도 겹치지 않는다
- 날짜 칸은 모두 한국 날짜 `date`(4절). `ends_on`은 행사·교육이 끝나는 날로 저장함 정렬·D-숫자에 쓰고, 없으면 상시. 출처별 칸: 평생학습 `edcEndDay`(신청 마감 `rceptEndDate`는 `apply_ends_on`), 공연행사 `eventEndDate`, 관광공사 `eventenddate`, 서울 문화행사 `END_DATE`, 한눈에보는문화정보·서울 공공서비스예약은 응답의 종료일 칸(구현 때 실제 응답에서 이름 확인)
- `listed_on`: 피드 순서(최근 등록순)의 기준. 출처가 항목을 올린 날(서울 문화행사 `RGSTDATE`), 올린 날을 주지 않는 출처는 처음 받은 날
- `conditions`: 신청 필요(평생학습 `rceptMthType`·`rceptEndDate`, 서울 공공서비스예약 전부), 선착순·추첨(평생학습 `slctnMthType`, 정원은 `psncpa`. 999999는 정원 없음으로 보고 선착순 딱지를 달지 않는다), 시설 예약(서울 체육시설). 출처 칸에 값이 있을 때만 넣는다. 예약 없이 들어가는지 밝히는 칸은 어느 출처에도 없다(research/admission-method-data/report.md). 서울 문화행사에는 신청 칸이 없어 비운다. 딱지 말은 `design/guides/card-copy.md`
- `original_site`: 원문 버튼 '{이름}에서 보기'의 이름. 취업은 '정부24', '온통청년'. 평생학습 `homepageUrl`은 운영 기관 누리집이라 `operInstitutionNm`(예: 국립국악원), 공연행사는 주관 기관 `mnnstNm`, 한눈에보는문화정보·관광공사 축제는 '공식 페이지', 서울 문화행사·공공서비스예약은 서울문화포털·서울시 공공서비스예약
- `listed_on`을 주지 않는 출처: 공연행사(`referenceDate`는 갱신일), 한눈에보는문화정보, 관광공사(`createdtime`은 2006년처럼 처음 올린 해), 서울 공공서비스예약. 모두 처음 받은 날
- `image_license`: 공공누리 유형. 화면은 모든 사진을 자르지 않으므로 변경금지(제3유형) 사진도 그대로 쓸 수 있다
- `image_url`은 이용 허락을 확인한 사진만, 없으면 글자 표지. 예외: 도서관 정보나루 `bookImageURL` 책 표지는 이용 허락 확인 전이지만 보인다(사용자 결정). 표지는 알라딘(`image.aladin.co.kr/product/`, http는 https로, 응답의 가로 200px `cover`·`cover200`은 500px `cover500`으로 바꿈)·네이버 책(`bookthumb-phinf.pstatic.net/cover/`는 크기 인자 `?type=m1`을 빼 원본으로, `shopping-phinf.pstatic.net`) 서버에 있고 `src/lib/image-hosts.ts` 허용 목록에 있다. 출판사·정보나루가 내려 달라고 하면 허용 목록에서 빼 글자 표지로 되돌린다. `creator_text`는 책의 저자·출판사만
- `raw`에 원본을 남긴다. 출처의 분류·지역 글이 그대로 남아 대응표를 고친 뒤 다시 바꿀 수 있다

**libraries·book_holdings**(책): 도서관(코드·이름·시·군·구·누리집, `last_seen_at`은 목록에서 마지막으로 본 때)과 책마다 그 책을 인기 대출로 가진 도서관·순위. `items.holding_sido_codes`·`holding_sigungu_codes`는 소장 도서관 지역을 모은 것으로 피드 지역 거르기에 쓴다. 카드·상세의 소장 줄은 고른 지역의 소장 도서관 중 순위가 가장 높은 곳(같으면 이름순)과 나머지 수, 원문 버튼은 그 도서관 누리집이다. 고른 지역에 없으면 전국 기준(`design/guides/card-copy.md` 책).
**regions**: 출처의 지역 글·코드는 모두 이 표로 바꾼다. 출처 고유 코드(관광공사 `lDongSignguCd` 등)는 대응 칸을 따로 둔다. 바꾸지 못한 오프라인 항목은 `Rejected(지역 모름)`으로 세고 피드에 넣지 않는다. 전국 시·군·구가 들어 있다(행정표준코드 법정동 5자리, 2026-07-01 광주·전남 통합과 인천 구 개편 반영). 일반구가 있는 시는 시 한 줄이라, 출처가 일반구 코드를 주면 그 시 코드로 바꾼다. 행정구역이 바뀌면 새 마이그레이션으로 고친다.
**collect_runs**: harness.md L1 계약 점검의 숫자(받은 수·무료 수·넣은 수·고친 수·거른 이유별 수·오류). `call_issues`는 호출 기록의 배열로, 한 칸은 `target`(무엇을 불렀나), `kind`(빈 응답·시간 초과·그 밖의 오류·느림), `detail`(오류 글, 키는 가림), `tries`(몇 번째), `ms`, `at`. 시간 초과는 `AbortSignal.timeout`의 `TimeoutError`로 가린다(https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static). 볼 때: `select r.started_at, i.* from collect_runs r, jsonb_to_recordset(r.call_issues) as i(target text, kind text, detail text, tries int, ms int, at timestamptz) where r.source_id = 'library' order by i.at desc`
**saves**(조각 8): `user_id`(auth.users), `item_id`, 저장 시각. 둘을 묶어 PK.

## 6. 권한
- items·sources·regions·libraries·book_holdings: 누구나 `status = 'visible'`인 것만 읽기. 쓰기는 수집 작업의 service role만
- items 두 번째 읽기 규칙: 로그인한 사람은 자기 saves에 있는 항목을 `status`와 상관없이 읽는다(끝난·사라진 항목도 저장함에 보이게). 같은 명령의 permissive 규칙은 OR로 합쳐진다(https://www.postgresql.org/docs/current/sql-createpolicy.html). 조건은 `exists (select 1 from saves where saves.item_id = items.id and saves.user_id = (select auth.uid()))`, `saves(user_id, item_id)` PK가 인덱스가 된다. saves 규칙은 items의 RLS를 거쳐 읽지 않게 두어 서로 읽는 고리를 만들지 않는다(https://supabase.com/docs/guides/database/postgres/row-level-security)
- saves: 로그인한 사람이 자기 줄만 읽고 쓰고 지우기. 넣기는 약관 동의 기록(`consents`)이 있는 회원만, 한때 피드에 보였던 항목(`visible`·`ended`·`gone`)만 받아, 숨긴·중복 항목을 DB API로 저장해 읽는 길을 막는다. 상태는 RLS로 안 보이는 끝난 항목도 봐야 해서 노출되지 않는 `private` 스키마의 security definer 함수 `private.item_savable`로 본다(같은 문서 "Use security definer functions")
- source_cursors·collect_runs: 아무도 못 읽음(service role만)
- 확인은 harness.md L1 DB(pgTAP)
