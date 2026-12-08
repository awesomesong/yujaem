# 세련된 벡터(SVG) 캐릭터·방 배경 레퍼런스 (2026-12-06)

질문(창업자): 'A 다듬기' 채팅방 고르기(G3) 방 카드의 캐릭터·상황 배경을 SVG로 세련되게 하려면 무엇을 보고 그리나.
보드: [notes/board.html](notes/board.html)(그림은 원본 주소로만 불러옴, 저장소에 그림 없음). 목록: [notes/dribbble_refs.json](notes/dribbble_refs.json), [notes/blush_refs.json](notes/blush_refs.json).
저작권: `research/design-reference-copyright/report.md`대로 원칙만 말로 뽑아 쓰고, 그림을 따라 그리거나 AI 도구에 넣지 않는다.

## 본 것
| 묶음 | 레퍼런스 | 가져올 것 |
|---|---|---|
| 얼굴 | Koko Studio People Avatar Set, Flat Vector Portrait 3장(Dribbble) | 외곽선 없음. 머리는 큰 실루엣 하나 + 하이라이트 면 하나. 얼굴 그늘은 경계가 뚜렷한 면 한 장. 나이는 주름 선 대신 그늘 면과 머리색 |
| 사람 + 배경 | Add Payment Details, Mately, Clean Energy(Dribbble) | 배경은 사각형을 꽉 채우지 않고 사람 뒤 둥근 덩어리. 소품 2~3개로 장소를 말함. 배경 채도·대비를 낮추고 사람을 가장 진하게 |
| 장소 | Designer Workspace, Workspace 6종, 미용실 가게 앞(Dribbble) | 같은 틀(방 한 칸 또는 가게 앞)에 바탕색·소품만 바꿔 시리즈로. 방 20개를 한 화풍으로 묶는 방법 |
| 원칙 | [Duolingo 그림 원칙](https://design.duolingo.com/illustration), [Duolingo 블로그](https://blog.duolingo.com/shape-language-duolingos-art-style/) | 둥근 사각·원·둥근 삼각 세 가지 기본 형태, 도형 수를 최소로, 작은 화면에서는 색을 적게. 벡터로 그려 크기 대응 |
| 원칙 | [Headspace 디자인 정리](https://blakecrosley.com/ko/guides/design/headspace) | 원·타원 기본 형태, 순수 검정·흰색을 그림에 쓰지 않음, 따뜻한 4색 |
| 라이브러리 | Blush avatars, people-of-brooklyn, fresh-folk, foodies, stuck-at-home, citta | 작가 한 명의 화풍으로 사람·소품을 통일하는 방식 |

## 우리 SVG와의 차이 [추론]
1. **외곽선**: 우리는 모든 부품에 1.5 색 외곽선(`design/acting/art-brief.md` 2절). 레퍼런스는 대부분 선 없이 면 경계로 그린다. 선이 많으면 작은 카드에서 지저분해진다
2. **도형 수**: 우리 배경은 소품을 작게 여러 개 그렸다. 레퍼런스는 큰 소품 2~3개만
3. **배경 대비**: 우리 배경은 사람과 같은 진하기라 경쟁한다. 레퍼런스는 배경 채도·대비를 낮춘다
4. **색 수**: 레퍼런스는 그림 하나에 3~5색. 바탕 판 색을 옷·소품과 같은 계열로 맞춘다
5. **배경 모양**: 레퍼런스는 사람 뒤 둥근 덩어리나 방 한 칸 틀로 시리즈를 만든다

## 바꿀 경우 함께 고칠 문서
`design/acting/art-brief.md`(외곽선·바탕), `docs/product/character.md` '그림 만들기'. 창업자 결정 뒤 plan-change로.

## 출처
- Dribbble: [People Avatar Set](https://dribbble.com/shots/24742869-People-Avatar-Set), [Older Woman Portrait](https://dribbble.com/shots/27917751-Older-Woman-Portrait-Inclusive-Flat-Vector-Illustration), [Woman Portrait](https://dribbble.com/shots/27917724-Woman-Portrait-Flat-Vector-Illustration), [Winter Holidays Portrait](https://dribbble.com/shots/27926722-Winter-Holidays-Portrait-Cozy-Flat-Vector-Illustration), [Add Payment Details](https://dribbble.com/shots/27830138-Add-Payment-Details), [Mately](https://dribbble.com/shots/26144435-Mately-Connect-Building-Trust-in-Team-Illustration), [Clean Energy](https://dribbble.com/shots/25910805-Clean-Energy-Brand-Illustrations), [Designer Workspace](https://dribbble.com/shots/27640137-Designer-Workspace-Isometric), [Workspace](https://dribbble.com/shots/26691079-Workspace), [Jump starting business](https://dribbble.com/shots/27785797-Jump-starting-business-management)
- Blush: [컬렉션 목록](https://blush.design/collections)
