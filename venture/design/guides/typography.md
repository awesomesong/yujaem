# 글꼴

값은 `DESIGN.md` YAML의 `typography`.

## 고른 글꼴과 이유
| 글꼴 | 쓰임 | 이유 | 라이선스 |
|---|---|---|---|
| **Wanted Sans** (Variable) | 모든 글자(메시지, 본문, 버튼, 라벨, 상대 이름, 제목) | 사용자 결정(무료 글꼴 다섯 개를 같은 화면 조각으로 비교해 고름). 조금 넓고 둥근 결이라 제목이 단단하고, 굵기 400~950을 한 파일(Variable)로 씀 | SIL OFL 1.1 ([저장소](https://github.com/wanteddev/wanted-sans)) |
[확인 필요: 출시 전 글꼴 저장소의 라이선스 파일을 내려받아 `design/licenses/`에 보관]

글꼴은 Wanted Sans 하나. 피할 글꼴은 `anti-slop.md`.

## 크기 규칙
- 대사(dialogue)는 16px 보통 굵기(사용자 결정, 레퍼런스 메신저와 같은 크기). 한글 받침이 많은 문장도 한 줄에 14~16자 정도 들어가게 말풍선 최대 너비를 맞춘다.
- 로마자·번역(dialogue-sub)은 대사 바로 아래, ink-soft. 로마자 줄은 [읽는 법]을 누를 때만 더한다(learning.md 3절).
- 한 화면 굵기는 두 가지까지(보통 400 + 700).
- 숫자(가격, 시간)는 `font-variant-numeric: tabular-nums`.

## 화면 문구: 한글 위, 영어 아래
- 버튼·제목·칸 이름·안내 문구는 한글을 크게, 바로 아래 영어를 작게 함께 보인다(사용자 결정). 예: "명절과 축하" 아래 "Holidays and celebrations"
- 영어 줄은 dialogue-sub 크기·ink-soft. 같은 줄에 두 언어를 섞지 않는다
- 채팅방 위 줄의 말투 2칸은 한글만 보인다(위 줄 한 줄에 넣기 위해, 사용자 결정). 영어 뜻은 첫 대화 안내 줄 "Choose how you two talk."가 맡는다
- 대화 상대 메시지는 이 규칙이 아니라 한글 말풍선과 [번역] 버튼(`../../docs/product/learning.md` 3절)

## 한글·로마자 함께 쓰기
- 한국어 구간은 `lang="ko"`로 감싸 화면 읽기 프로그램이 한국어로 읽게 한다.
- 한국어와 로마자가 같은 줄에 오지 않게 줄을 나눈다(눈이 왔다 갔다 하지 않게).
- 줄바꿈: 한글은 `word-break: keep-all`로 어절 단위로 끊는다.

## 불러오기 (구현 단계)
- 자체 호스팅 woff2 + `font-display: swap`. Wanted Sans는 미리 불러오기(preload). 저장소의 `packages/wanted-sans/fonts/webfonts/variable/split`(한글을 나눠 받는 웹 글꼴)을 쓴다.
- 한글 글꼴은 크므로 서브셋(자주 쓰는 2,350자 + 라틴)부터 시작하고 나머지는 지연 로드.
