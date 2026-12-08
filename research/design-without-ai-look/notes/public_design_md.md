# 공개 DESIGN.md 모음의 색 (2026-12-05 내려받음)

창업자가 우리 DESIGN.md 색과 Stitch가 만든 색표를 모두 거절하고, 공개 GitHub DESIGN.md의 색을 참고하기로 함. 색표 그림: `../moodboards/public_design_md_colors.jpg`.

## 출처
- [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT, 별 약 13만): 공개 사이트를 분석한 브랜드 DESIGN.md 모음. 가져온 것: airbnb, character, nintendo-2001, notion, pinterest, spotify, starbucks
- [kwakseongjae/oh-my-design](https://github.com/kwakseongjae/oh-my-design) (MIT): 회사 DESIGN.md 621개. 한국 서비스가 많음. 가져온 것: 29cm, baemin, duolingo, kakao, kakaogames, karrot, kurly, line, musinsa, naverwebtoon, ohouse, ridi, toss, watcha
- 색은 각 파일 YAML `colors`(없으면 본문 hex)에서 스크립트로 뽑음. 브랜드가 직접 낸 값이 아니라 저장소 작성자가 사이트에서 추출한 값이다([관행]). 회사가 직접 낸 것은 [VoltAgent/official-design-md](https://github.com/VoltAgent/official-design-md)

## 보이는 것
- 21개 중 17개가 흰색 또는 아주 밝은 바탕. 어두운 바탕은 watcha(canvas #000000)·spotify, 색 바탕은 nintendo-2001(#7A8ABA), kakaogames는 색 3개만 있어 판단 못 함
- 대부분 바탕 + 검정에 가까운 글자 + 회색 3~5단계 + 브랜드색 1개. 여러 색을 쓰는 것은 duolingo(이름 붙인 색 12개 이상), nintendo-2001, notion
- 카페와 가까운 starbucks는 따뜻한 흰색(#F2F0EB)·크림(#FAF6EE) 바탕에 진한 초록(#006241)·금색(#CBA258)

## 쓸 때 주의 [추론]
- 브랜드색을 그대로 쓰면 그 브랜드처럼 보인다(배민 민트, 카카오 노랑, 토스 파랑). 구조(바탕·글자·회색 단계·강조색 수)를 가져오고 강조색은 서울 사진(`directions.md`)에서 고르는 방식이 안전

## getdesign.md에서 고른 세련된 조합 (창업자: 신호등 색은 촌스럽다)
getdesign.md는 VoltAgent/awesome-design-md의 사이트(498개, 무료는 저장소의 134개). 134개 색표를 모두 보고 고른 4개. 그림: `../moodboards/getdesign_palettes.jpg`
- 공통점(관찰): 순백·순회색 대신 노랑·갈색 기가 도는 회색과 흰색(#FAF9F5, #F7F1E8), 같은 계열 회색 4~6단계, 강조색은 채도를 낮췄고(테라코타·황토) 면적이 작음. 신호등처럼 원색 여러 개를 같은 비중으로 쓰지 않음
- 1 크림 + 테라코타(claude): #FAF9F5 #EFE9DE #E6DFD8 #6C6A64 #141413, 강조 #CC785C, 보조 #5DB8A6. 그대로 쓰면 Claude처럼 보일 수 있음 [추론]
- 2 오트밀 무채색(anthropic·warp): #FAF9F5 #F5F4ED #E8E6DC #B0AEA5 #5E5D59 #141413. 강조색 없이 먹색
- 3 어스톤 골드·세이지(oura): #F7F1E8 #E1DCD3 #CED4B8 #849671 #BC924C #39221E #1C1B1A
- 4 잉크 남색 + 라벤더(superhuman): #FAFAF8 #E8E4DD #C9B4FA #155555 #1B1938 #292827

## 134개를 계산으로 12묶음 (Claude가 고르지 않음)
위 4개는 Claude가 눈으로 추려 AI 군집 ①(크림+테라코타)으로 쏠렸다(창업자 지적). 그래서 무료 134개를 바탕색·강조색(Lab 값)과 강조 색상 수로 k-평균 12묶음으로 나누고, 묶음마다 가운데에 가장 가까운 것을 대표로 뽑았다(`rep_groups.py`, 시드 0). 그림: `../moodboards/getdesign_12_groups.jpg`. 나머지 약 364개는 DESIGN.md Pro(유료) 전용이라 보지 못함.
- 창업자가 G(theverge 묶음)·L(minimax 묶음)을 펼쳐 보기로 함. 그림: `../moodboards/getdesign_G_L.jpg`
