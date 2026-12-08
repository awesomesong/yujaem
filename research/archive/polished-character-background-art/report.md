# 캐릭터·상황 배경을 세련되게 그리는 방법 (2026-12-06)

질문(창업자): Claude가 SVG 코드로 그린 캐릭터·방 배경(`docs/design/mockups/directions.html` 'A 다듬기' G3)이 투박하다. 더 세련되게 표현하는 방법이 있나.
강도: 공식(회사 문서·약관) / 2차(블로그·모음 사이트) / [추론].

## 결론
- 투박한 이유는 SVG 형식이 아니라 **좌표를 글로 찍어 그리는 방식**이다. Duolingo 캐릭터도 벡터(Rive)다. 사람이 Figma·Illustrator에서 그린 벡터를 SVG로 내보내면 세련되게 나온다 [추론, `research/archive/2d-talking-character-code/report.md`의 "LLM이 그린 SVG는 들쭉날쭉, 복잡할수록 품질 저하"]
- 그래서 길은 네 가지다: 사람 일러스트레이터, 스타일을 맞춘 AI 벡터 생성(Recraft), 상업용 일러스트 라이브러리(Blush), 아이콘만 공개 3D 아이콘(Fluent). 캐릭터는 제품의 얼굴이라 사람 손이 가장 안전하다 [추론]

## 방법 비교
| 방법 | 품질·일관성 | 권리 | 비용 | 우리에게 |
|---|---|---|---|---|
| 사람 일러스트레이터(크몽 등) | 가장 높음. 같은 얼굴 8표정 유지 | 계약으로 우리 것(원본 파일·상업 범위 명시 필요) | 캐릭터 1종 10~25만 원, 표정·포즈 세트 25~60만 원, 배경 포함 장면은 상위 등급·별도 견적(크몽 안내·상품 페이지, 2차) | 캐릭터 8세트 + 방 배경. 벡터(AI·SVG)로 받기 |
| Recraft V4 Styles Vector | 참고 그림 1~10장의 색·선 굵기·모양을 따라 편집 가능한 SVG 출력. 같은 얼굴 반복은 AI 공통 약점 | 유료 요금제만 상업 이용, 무료는 비상업·공개(2차, 약관 원문 확인 필요). AI 산출물은 저작권 보호가 약함 | 이미지당 약 $0.05~0.08(API, 2차) | 배경·아이콘처럼 같은 얼굴이 필요 없는 그림. 일러스트레이터 그림을 참고 그림으로 넣으면 화풍을 맞춤 |
| Blush 일러스트 라이브러리 | 작가별 화풍이 통일된 세트, 머리·표정·옷·자세 조합 | 상업 이용 무료·출처 표시 불필요, 비슷한 서비스로 재배포 금지. SVG는 Pro(공식) | 무료 / Pro | 빨리 세련된 시안. 다른 앱과 같은 그림이 될 수 있어 캐릭터 정체성은 약함 |
| Microsoft Fluent Emoji 3D | Praktika 아이콘 같은 3D 질감, 1,500개 이상 | MIT(보도·래퍼 기준, 공식 LICENSE 원문 확인 필요). Windows 로고 들어간 것 제외 | 무료 | 영역 아이콘(비행기·집·학사모). 이모지 계열이라 '이모지 없이' 원칙과 맞는지 확인 필요 |
| 지금처럼 Claude SVG | 단순 도형은 괜찮고 사람·장면은 한계 | 사람 창작 부분만 보호 | 0 | 와이어프레임·자리표시용 |

## 우리 결정과 부딪치는 곳
- `STATE.md`: 대화 상대 그림은 "Claude가 코드로 그린 SVG"(사용자 결정). 다른 방법을 쓰면 이 결정과 `docs/product/character.md` '그림 만들기'를 바꿔야 한다
- 내 캐릭터 꾸미기는 같은 부품 틀(머리·옷 갈아 끼우기)이 필요하다. 일러스트레이터에게 맡길 때 부품을 레이어로 나눠 받는 조건이 필요하다 [추론]

## 출처
- Recraft: [Recraft 블로그](https://www.recraft.ai/blog/when-the-brief-says-commercial-not-just-beautiful), [OpenRouter V4 Styles Vector](https://openrouter.ai/recraft/recraft-v4-styles-vector), [fal text-to-vector](https://fal.ai/models/recraft/v4/style/text-to-vector), [invideo 정리](https://invideo.io/blog/recraft-ai-image-generator/), [flowith FAQ](https://flowith.io/blog/recraft-v3-faq-vector-export-style-lock-commercial-license-api)
- Blush: [라이선스](https://blush.design/license), [라이선스 문서](https://docs.blush.design/welcome-to-blush/blush-license), [상업 이용 FAQ](https://intercom.help/blushdesign/en/articles/4865898-can-i-use-blush-illustrations-for-personal-and-commercial-projects)
- Fluent Emoji: [Windows Central](https://www.windowscentral.com/microsoft/microsoft-open-sources-its-fluent-design-3d-emoji-for-designers-and-developers-to-remix), [XDA](https://www.xda-developers.com/microsoft-open-source-fluent-emoji/)
- 크몽: [캐릭터 제작 가격 안내](https://kmong.com/prices/%EC%BA%90%EB%A6%AD%ED%84%B0-%EC%A0%9C%EC%9E%91), [상품 예](https://kmong.com/gig/678639)

## 근거 못 찾음
Recraft·Fluent 약관 원문(이번에 직접 열지 않음), 한국 외주 시장의 배경 일러스트 장당 단가 공식 통계
