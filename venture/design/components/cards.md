# 대화 카드 · 다시 쓰기 · 버튼

토큰: `convo-card`, `button-primary`, `button-primary-pressed`, `scene-button` (DESIGN.md). 견본: sticker-sheet.html `cards`.

## 대화 카드 (대화 고르기 G3)
- 구성: 카드 오른쪽에 그 장소의 장면 그림, 왼쪽 흰 바탕에 상황 이름 · 만날 사람 · 상태
- 상태: 아직 안 함 / 클리어

## 다시 쓰기 (G6)
- 장면 그림(배경 + 인물 표정)과 상황 한 줄을 먼저 보이고 입력창에 쓴다. 보낸 뒤 맞는 문장(한글 + 뜻)과 듣기
- 1·3·7일 복습도 같은 모양(../../docs/product/learning.md 5절)

## 버튼
- 주 버튼: 화면당 1개, button-primary. 글자는 행동을 말한다("이야기 시작"). "OK", "Submit", "Continue" 금지
- 보조 버튼: surface 바탕 + ink 글자, 테두리 없이 옅은 그림자. 텍스트 링크는 ink 밑줄
- 누름: primary-pressed, 보조는 투명도 80% (state-change)

## 접근성
- 카드 전체가 하나의 링크
