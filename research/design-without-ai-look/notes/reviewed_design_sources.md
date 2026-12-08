# 사람이 평가한 디자인을 찾는 곳 (2026-12-05)

창업자 요청: "세련되고, 각 상황에 집중할 수 있는 디자인"을 Claude 취향이 아니라 심사·후기로 평가받은 곳에서 찾기. 줄 끝은 강도.

| 곳 | 평가하는 사람 | 볼 수 있는 것 | 유잼에 쓸 점 |
|---|---|---|---|
| [Apple Design Awards](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/) | Apple 심사. 2026년 결선 36개 중 12개 수상, 6부문(Delight and Fun, Inclusivity, Innovation, Interaction, Social Impact, Visuals and Graphics) | 앱마다 심사 설명 글(뉴스룸에서 직접 읽음) | Visuals and Graphics·Interaction 부문 수상·결선작 [공식] |
| [Red Dot: Interface & User Experience Design](https://www.red-dot.org/magazine/communication-design-at-the-highest-level-awarded-interface-user-experience-design) | Red Dot 심사위원 | 작품 페이지마다 심사평. 예: TUI Nordic 앱은 글자·잡음·정보를 줄여 그림 중심이 됐다는 평(검색 요약, 원문 미확인) | '줄여서 집중' 평을 받은 앱 화면 [공식, 일부 미확인] |
| [iF Design Award](https://ifdesign.com/en/if-design-award-and-jury) | 2026년 심사위원 129명(21개국) | User Interface·UX 분야 수상작을 분야로 걸러 봄(iF Daily Design 앱·사이트). 심사 회의는 비공개라 심사평은 적음 | 수상작 화면 목록 [공식] |
| [Awwwards](https://awwwards.com/about-evaluation) | 심사위원 최소 18명 점수(디자인 40%, 사용성 30%, 창의성 20%, 콘텐츠 10%) + 대중 투표 | 사이트마다 항목별 평균 점수 | 웹사이트 위주라 앱 화면 참고는 약함 [공식] |
| App Store 사용자 후기 | 실제 사용자 | 공개 피드 `itunes.apple.com/us/rss/customerreviews/page=N/id=<앱>/sortby=mostrecent/json`. Speak로 시험해 한 쪽에 후기 50개 받음 | 위 수상작의 후기에서 "clean·beautiful·immersive·focus·distraction" 같은 말이 얼마나 나오는지 셀 수 있음 [직접 시험] |

## 쓰는 방법 (제안, 창업자 승인 전)
1. 후보 모음: Apple Design Awards의 Visuals and Graphics·Interaction 수상·결선작(최근 몇 해)과 Red Dot 인터페이스 수상작
2. 걸러 내기: 앱이면 App Store 후기에서 디자인·집중을 칭찬한 후기 비율을 셈. Claude가 고르지 않고 심사평과 후기 숫자로 줄 세움
3. 창업자에게 화면 + 심사평 한 줄 + 후기 한 줄을 함께 보여 주고, 고르기는 창업자

## 결과: Apple Design Awards 2025·2026 앱의 App Store 후기 (2026-12-05)
수상·결선 76개를 iTunes 검색으로 찾고(이름이 다르게 잡힌 것과 후기 15개 미만은 뺌), 미국 스토어 최근 후기 최대 200개에서 4~5점이면서 디자인·집중 단어(beautiful, clean, elegant, immersive, calm, focus, intuitive, design, UI 등)가 든 후기 비율로 줄 세움. 스크립트 `rank.py`는 scratchpad에만 있음. 단어로 세서 "puzzle design"처럼 화면과 무관한 칭찬도 섞임 [직접 계산]

| 순위 | 앱 | 상 | 칭찬 후기 비율 |
|---|---|---|---|
| 1 | [Art of Fauna: Cozy Puzzles](https://apps.apple.com/us/app/id1630468596) | 2025 Inclusivity 수상 | 89/200 = 44% |
| 2 | [Ahoy! From Picardy](https://apps.apple.com/us/app/id6470239695) | 2025 Social Impact 결선 | 6/17 = 35% |
| 3 | [Caradise](https://apps.apple.com/us/app/id6751403753) | 2026 Visuals and Graphics 결선 | 5/15 = 33% |
| 4 | [Consume Me](https://apps.apple.com/us/app/id6769877287) | 2026 Social Impact 수상 | 7/25 = 28% |
| 5 | [iA Writer: Markdown Editor](https://apps.apple.com/us/app/id775737172) | 2025 Interaction 결선 | 56/200 = 28% |
| 6 | [Lumy](https://apps.apple.com/us/app/id908905093) | 2025 Delight and Fun 결선 | 54/200 = 27% |
| 7 | [Mela - Recipe Manager](https://apps.apple.com/us/app/id1548466041) | 2025 Interaction 결선 | 54/200 = 27% |
| 8 | [The Outsiders Fitness Tracker](https://apps.apple.com/us/app/id6751584800) | 2026 Interaction 결선 | 13/53 = 24% |
| 9 | [CellWalk](https://apps.apple.com/us/app/id1627776848) | 2025 Visuals and Graphics 결선 | 10/42 = 24% |
| 10 | [Denim - Playlist Cover Maker](https://apps.apple.com/us/app/id1532250420) | 2025 Delight and Fun 결선 | 12/67 = 18% |
- 2·3·4위는 후기가 25개 이하라 비율이 흔들리기 쉬움
