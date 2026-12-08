# 사진에서 뽑은 화면 방향 4개 (D1 후보)

사진은 `../refs/`(출처·쓰임은 `../refs/CREDITS.md`), 방향별 무드보드는 `../moodboards/`. 색은 Claude가 고른 것이 아니라 무드보드 사진 6장의 픽셀을 묶어 뽑은 값이다(많이 나온 색 4개 + 서로 다른 색상의 눈에 띄는 색 최대 4개). 판정 칸의 [추론]은 Claude 판단이고, 고르기는 창업자가 한다.

## A 골목 손글씨 가게
- 사진: cafe-pexels-28349061(빨강·흰 줄 차양, 노랑 판에 손으로 쓴 가게 이름, 종이에 쓴 메뉴), cafe-commons-r08(칠판 메뉴), cafe-pexels-31872707(노랑 벽 핸드드립 가게), food-pexels-23325485, street-pexels-12205296(세로 간판), cafe-commons-r07
- 색: #26231B #615C55 #A1A39F #DBDCDC / 눈에 띄는 색 #D49D13(간판 노랑) #9E261E(차양 빨강) #2B6CA6 #374435
- 질감·글자: 종이 쪽지, 테이프, 칠판 분필, 매직으로 쓴 굵은 한글, 줄무늬 차양
- 화면으로 옮기면 [추론]: 자막 상자는 벽에 붙인 종이 쪽지, 말투 태그는 손으로 쓴 가격표, 제목만 손글씨 글꼴(자막 본문은 읽기 쉬운 고딕)
- 주의 [추론]: 손글씨 글꼴을 본문까지 쓰면 학습자가 읽기 어렵고 유치해진다

## B 지하철 안내판
- 사진: subway-commons-r21·r24(8호선 분홍 띠와 줄무늬 화살표), r22(2호선 초록), r23(4호선 파랑), subway-pexels-31826589(스크린도어), 31768194(노선도·발매기)
- 색: #DBDBDB #1A1D1E #A2A2A0 #5F5F59 / 눈에 띄는 색 #B62560(8호선) #1D906E(2호선) #182D49 #65648F
- 질감·글자: 흰 판에 노선색 띠 하나, 동그라미 안 역 번호, 큰 한글 아래 작은 영어·한자·일본어, 화살표
- 화면으로 옮기면 [추론]: 자막이 역명판처럼 큰 한글 + 작은 번역 줄로 쌓인다(앱 자막 규칙과 같은 위계). 말투 태그는 노선 동그라미처럼 색 원, 대화 고르기는 노선도
- 주의 [추론]: 서울교통공사 표지를 그대로 베끼지 말고 띠·동그라미·위계만 가져온다. 게임 느낌은 약하다

## C 노포 다방 불빛
- 사진: cafe-commons-01·02(검은 가죽 소파, 천장 할로겐), 03(나무 의자·타일 바닥), 10(로스터·책장), cafe-pexels-31680628(나무 쟁반의 라테), cafe-commons-06(베이글)
- 색: #1E1917 #685F52 #8E7455 #A38D68 / 눈에 띄는 색 #D4991F(전구·빵 노랑). (#6D9DCC는 지나가는 사람 옷이라 뺌)
- 질감·글자: 짙은 갈색 가죽과 나무, 노란 점 조명, 금박 명조 간판(학림다방 r13, 참고용)
- 화면으로 옮기면 [추론]: 짙은 갈색 바탕에 크림 글자, 제목만 명조
- 주의: 어두운 바탕 + 밝은 강조색 하나는 Anthropic 스킬이 꼽은 AI 흔한 조합(report.md)이고 지금 거절된 시안과 가깝다

## D 한옥 골목 낮빛
- 사진: cafe-pexels-4847619(기와 카페, 파란 창), street-commons-12(한옥 골목, 초록 벽돌 길, 남색 문), food-pexels-31735995(나무 창살 식당, 종이 메뉴판), street-commons-r29(은행나무 길과 궁 담장), cafe-commons-09(회벽, 빨간 갓등), cafe-pexels-19271593(화분)
- 색: #202523 #5D615B #A0A19D #DBDEDE / 눈에 띄는 색 #932C09(갓등·벽돌 빨강) #5C4E31 #1D3447(남색 문) #344534
- 질감·글자: 흰 회벽, 먹색 기와, 나무 창살 격자, 낮 햇빛
- 화면으로 옮기면 [추론]: 밝은 회벽색 바탕, 창살 격자를 버튼·칸 나눔에, 남색·벽돌 빨강 두 색
- 주의 [추론]: 기와·창살을 많이 쓰면 관광 엽서처럼 된다. 11개 장소 중 한옥은 일부라 다른 장소와 어울리는지 볼 것

## Google Stitch에 넣는 글 (공통 + 방향별)
공통(영어): "Mobile screen 390x844 for a Korean speaking-practice app. Full-screen eye-level scene inside a small Seoul cafe: a barista seen from the chest up behind the counter, no other people. Floating on the scene: small close button and 'AI' label at top; a two-segment toggle [존댓말 | 반말] above the bottom row; bottom row with round [자막] button, large centered mic button, round [도움] button. One subtitle box over the lower third showing '뭐 드릴까요?' with an English line under it. Use only the colors from the attached photos."
방향별로 무드보드 1장(사진은 모두 CREDITS.md의 "앱에도 가능")과 위 A~D의 '질감·글자' 줄을 덧붙인다. Unsplash 사진은 넣지 않는다.
