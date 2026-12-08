# 끝나는 날 순 정렬을 다른 서비스는 뭐라고 쓰나

조사일 2026-12-07. 질문: 저장함 정렬 '끝나는 날 가까운 순'을 보통 어떻게 쓰나. 실제 페이지 HTML·JS 번들·화면에서 확인한 것만 적었다.

| 서비스 | 연 곳 | 끝나는 날 순 이름 | 같이 있는 정렬 |
|---|---|---|---|
| 텀블벅 | tumblbug.com/discover (JS) | 마감 임박순 | 인기순·최신순·최다 후원순·최다 금액순 |
| 텀블벅 좋아한 프로젝트(저장 목록) | JS `PROJECTS.LIKED` | 마감 임박순 | 추가순 |
| 와디즈 | wadiz.kr/web/wreward/main `<option>` | 마감임박순 | 추천순·인기순·모집금액순·최신순·응원참여자순 |
| 예스24 티켓 | ticket.yes24.com/New/Genre/GenreList.aspx?genretype=1&genre=15457 | 종료임박순 | 주간랭킹순·신상품순·상품명순 |
| 멜론티켓 | ticket.melon.com/concert/index.htm | 공연임박순(공연 날 기준) | 인기순·최신순 |
| 사람인 | saramin.co.kr/zf_user/search/recruit | 마감일순 | 관련도순·정확도순·등록일순·수정일순 |
| 잡코리아 | jobkorea.co.kr/recruit/joblist | 마감일순 | 등록일순·최신업데이트순·경력순·학력순·추천순 |
| 문화포털 | culture.go.kr/portal/cltBnf/cltSup/list.do?menuNo=200104 | 신청마감일순 | 최신등록순 |
| 원티드 | wanted.co.kr/wdlist | 없음 | 최신순·추천순·인기순 |
| 대한민국 구석구석 축제 | korean.visitkorea.or.kr/kfes/list/wntyFstvlList.do | 없음(축제일순) | 거리순·인기순 |

## 공통점
- 모두 짧은 명사 + '순'. 긴 구절은 없다.
- 기간이 닫히는 것(펀딩·판매·공연)은 '임박'(마감 임박·종료임박·공연임박), 채용·공공 포털은 날짜 명사(마감일순·신청마감일순).
- 띄어쓰기는 갈린다(마감임박순 / 마감 임박순).
- 볼 수 있었던 저장 목록(텀블벅)은 정렬이 둘: 추가순, 마감 임박순.

## 확인 못 한 것
NOL 티켓(검색 404), 서울문화포털(JS로 그려 못 읽음), 클래스101, K-MOOC, 무신사·29CM·오늘의집 찜 목록(로그인 필요).
