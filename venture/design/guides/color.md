# 색

값은 `DESIGN.md` YAML의 `colors`. 여기는 쓰임과 대비만. 바탕·말풍선·원 버튼·파스텔 판·입력창 테두리는 창업자가 보낸 앱 화면 캡처 6장에서 픽셀로 잰 값이다(`../../../research/레퍼런스 캡처 공통 스타일/report.md`): 채팅 캡처의 바탕 #FFFFFF, 상대 말풍선 #F6F6F6, 내 말풍선 #FAE9FC, 위 줄 원 버튼 #F7F2FE, 레슨·선생님 캡처의 파스텔 판, 튜터 캡처의 입력창 테두리 #E9E9E9. 포인트 분홍(primary)과 말투 태그(speech)는 창업자가 고른 파스텔 톤이고(사용자 결정), 그 위 글자는 같은 색 계열의 진한 색(on-primary, speech-ink)으로 써서 대비를 맞춘다. lavender는 창업자가 고른 Dribbble 시안 팔레트(#E9D0E9)다.

## 역할
| 토큰 | 쓰임 | 쓰지 않는 곳 |
|---|---|---|
| base | 화면 바탕(모든 화면) | — |
| surface | 흰 카드(복습·끝 카드), 글 입력창, 아래에서 올라오는 판, 끝 카드 | 말풍선 |
| surface-soft | 상대 말풍선, 말투 2칸 바탕, 판 안의 쉬운 답 칸 | 버튼 |
| ink | 글자·아이콘 | 넓은 면 |
| ink-soft | 번역·로마자·보조 설명, 말투 2칸의 안 고른 칸, 보낸 시간·[번역] 글자 | 주 버튼 글자 |
| primary (파스텔 분홍) | 화면당 가장 중요한 행동 1개의 면(채팅방에서는 보내기), 추천 배지 | 넓은 면, 장식, 흰 바탕 위 선·글자 |
| primary-deep | primary를 누른 상태 | 글자 |
| on-primary | primary·primary-deep 위 글자·아이콘 | 흰 바탕 위 |
| primary-ink | 흰 바탕 위 분홍 선: 새 표현 밑줄, 고른 요금 카드 테두리, 키보드 포커스 테두리, [도움] 강조 테두리 | 넓은 면 |
| primary-soft | 내 말풍선, 고른 답 | 버튼 |
| tint | [도움] 원 버튼 | 넓은 면 |
| line | 글 입력창 테두리, 채팅방 위 줄 아래 구분선 1px | 카드·말풍선 |
| lavender | 말투 2칸에서 지금 고른 칸 | 화면 바탕 전체 |
| tile.* | 캐릭터 프로필 사진 뒤 둥근 네모 판(채팅방 줄, 에피소드 목록) | 글자 뒤, 버튼 |
| logo-ball | 로고의 두 공(흰 바탕). 어두운 바탕에서는 primary | 로고 밖 모든 곳 |
| error | 입력 오류(폼) | 틀린 한국어 표시(교정은 밑줄) |
| speech.* | 말투 태그 바탕: 반말·해요체·하십시오체 | 성공·경고 같은 상태, 장식 |
| speech-ink.* | 같은 말투 태그 위 글자, 말풍선 아래 말투 표시 점 | 다른 글자 |

말풍선·원 버튼은 그림자 없이 면 색만으로 바탕과 뗀다(캡처: 상대 말풍선 #F6F6F6, 그림자 없음). 흰 카드·글 입력창처럼 흰 바탕 위 흰 면만 아주 옅은 그림자(검정 6~8%, 아래로 4px, 흐림 16px)를 쓴다. 보내기도 그라데이션 없이 primary 한 색이다. 흐린 유리(blur)·반투명 효과는 쓰지 않는다.

## 대비 (WCAG AA)
| 글자 / 바탕 | 대비 | 판정 |
|---|---|---|
| ink / base·surface | 19.03 | 통과 |
| ink-soft / base·surface | 7.46 | 통과 |
| ink / surface-soft | 17.61 | 통과 |
| ink-soft / surface-soft | 6.90 | 통과 |
| ink / primary-soft | 16.42 | 통과 |
| ink-soft / primary-soft | 6.43 | 통과 |
| ink / tint | 17.29 | 통과 |
| ink-soft / tint | 6.78 | 통과 |
| ink / lavender | 13.29 | 통과 |
| ink-soft / lavender | 5.21 | 통과 |
| ink / tile.lavender | 14.81 | 통과 |
| on-primary / primary | 8.46 | 통과(작은 글자도) |
| on-primary / primary-deep | 6.86 | 통과 |
| primary-ink 선 / base | 5.72 | 글자 아닌 표시 기준(3:1) 통과 |
| primary-ink 선 / surface-soft | 5.29 | 통과 |
| primary-ink 선 / primary-soft | 4.96 | 통과 |
| speech-ink.hae / speech.hae | 6.52 | 통과 |
| speech-ink.haeyo / speech.haeyo | 7.08 | 통과 |
| speech-ink.hasipsio / speech.hasipsio | 8.07 | 통과 |
| speech-ink.haeyo 점 / base | 8.60 | 통과 |
| logo-ball 공 / base | 3.21 | 글자 아닌 표시 기준(3:1) 통과 |
파스텔 면(primary)은 흰 바탕과 대비가 1.49라 면 경계가 옅다. 버튼은 글자로 알아보므로 WCAG 1.4.11(글자 아닌 대비)이 면 경계를 요구하지 않고, 흰 바탕 위에서 경계가 꼭 보여야 하는 선(밑줄·테두리·포커스)은 primary-ink로 그린다. 상대 말풍선(surface-soft)과 내 말풍선(primary-soft)은 흰 바탕과 대비가 1.08·1.16이라 면 경계가 옅다. 캡처와 같은 값이고, 글자 대비는 위 표대로 통과다. 새 색을 넣으면 이 표에 계산값을 추가한다.

## 말투 색이 학습 신호인 이유
같은 캐릭터라도 말투가 바뀌면 태그 색이 바뀐다(말 놓기 후 해요체 → 반말). 사용자가 "누구에게 어떤 말을 쓰는지"를 색으로 먼저 알아채게 하려는 것. 그래서 다른 곳에 이 색을 쓰면 신호가 흐려진다. 색만으로 구분하지 않고 태그 글자(dialogue.md)를 항상 같이 쓴다(색각 이상 대응).
