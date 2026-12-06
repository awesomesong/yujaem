# 경쟁 앱과 차별화 가설

마지막 갱신: 2026-12-06. 출처는 대부분 앱스토어 설명문이라 실제 기능은 직접 써 보고 확인해야 한다. 메신저형 학습 앱의 가격·평점·빈자리는 `../../research/카톡형 문화 학습 차별화/report.md`.

## 1. 경쟁 지도

| 앱 | 무엇 | 가격 | 출처 |
|---|---|---|---|
| Chingu - Learn Korean with AI | AI 캐릭터 8명('Uni Oppa' 포함)과 채팅, 대화 중 교정, 표현 저장, K-pop 슬랭·애교 | 무료(하루 메시지 제한, 캐릭터 1명) / Chingu+ 주 $4.99, 월 $9.99, 연 $59.99 | [App Store](https://apps.apple.com/app/id6759900003) |
| SudaMate: Your Korean Partner | 한국어 대화 파트너 | 미확인 | [App Store](https://apps.apple.com/app/id6769391305) |
| TokMentor: Korean Texting AI | 한국어 문자(카톡) 말투 연습 | 미확인 | [App Store](https://apps.apple.com/app/id6762545240) |
| Yoboseyo | AI 전화 한국어 스피킹 | 미확인 | [App Store](https://apps.apple.com/kr/app/yoboseyo-ai-%EC%A0%84%ED%99%94-%ED%95%9C%EA%B5%AD%EC%96%B4-%EC%8A%A4%ED%94%BC%ED%82%B9/id6747451999?l=en-GB) |
| Korean Ai / Seyo / Mirinae / BananaStar | AI 튜터, 교정, 시나리오 회화 | 미확인 | App Store |
| 세종학당 AI 선생님 | 정부 무료 AI 회화 | 무료 | [App Store](https://apps.apple.com/mz/app/%EC%84%B8%EC%A2%85%ED%95%99%EB%8B%B9-ai-%EC%84%A0%EC%83%9D%EB%8B%98/id1555184740) |
| DearMate (튜닙) | 공식 설명은 AI SNS. 한국어 연습·연애 시뮬레이션은 3자 설명뿐 | — | [App Store](https://apps.apple.com/app/id6444549452) |
| **무료 대안** | ChatGPT에 "한국인 친구처럼 대화해 줘", Character.AI 등의 'Korean oppa' 캐릭터 | 무료 | — |

진짜 경쟁자는 마지막 줄이다. 돈을 받으려면 "ChatGPT에 부탁하는 것"보다 분명히 나은 이유가 필요하다.

알려진 약점 신호:
- 범용 AI의 한국어 호칭이 어색함('당신'은 너무 격식, '너'는 너무 반말) — [Talk To Me In Korean](https://blog.talktomeinkorean.com/how-to-use-chatgpt-to-maximize-your-korean-practice/)
- AI 연습만으로는 실제 대화의 속도·화제 전환을 경험하기 어려움 — [HelloTalk](https://www.hellotalk.com/ko/blog/korean-ai-app-human-conversation)
- 챗봇 연습은 초급 학습자에게 문법 효과가 더 컸다는 연구 — [LLT 2025](https://www.lltjournal.org/item-detail/1167/)

## 2. 차별화 가설 (아직 증거 없음)

| 가설 | 내용 | 따라 하기 어려운 이유 | 추천 |
|---|---|---|---|
| H1 상대에 맞는 진짜 말투 | 실장님·사장님·거래 상대·친구·선배·팀장마다 높임·호칭·문자 말투가 다르고, 사용자가 쓴 글이 상대의 나이·관계와 안 맞으면 상대가 반응. 원어민이 검수 | 창업자가 원어민. 외국 개발사는 어색함을 못 잡음 | ★ |
| H2 실제 문자 상황 + 직접 정하는 상대 | 예약·배달·중고거래·포카 교환 문자와 친구·대학 선후배·회사 단톡방·덕질 친구 중 고르고 상대의 나이·성별(관계 대화는 이름도)을 정하면, SVG 일러스트 아바타 프로필·표정 이모티콘 상대와 메신저로 대화하고 끝에 문화 팁 | 메신저 형식은 흔하지만 '상대 나이·관계에 맞춰 쓰고 대화 안에서 판정받기'를 내건 앱은 찾지 못함 | ★ |
| H3 내 약점을 기억 | 틀린 표현을 다음 대화의 상대가 자연스럽게 다시 씀(숨은 간격 반복) | 기술적으로는 쉽게 따라 함 | 스펙 조각 4 |
| H4 ChatGPT보다 나은 점 | 대신 써 주지 않고 직접 쓰게 한 뒤, 어미 규칙 검사 + LLM으로 높임을 판정(LLM만은 해요체·합쇼체를 헷갈림), 원어민 검수 대본, 진도·복습. 근거 `../../research/한국 문자 상황 목록/report.md` | 규칙 검사와 검수 대본을 실제로 만들어야 생기는 차이 | H1과 함께 |

제안: H1 + H2를 하나의 컨셉으로 시험한다. 지금 스펙(`04-spec.md`)이 이 조합이다.

## 3. 확인 순서

1. 경쟁 앱 직접 써 보기: Chingu, TokMentor, SudaMate + ChatGPT에 같은 상황(미용실 예약 문자, 대학 선배와 주고받는 문자)으로 각 20분. 어색한 한국어, 끊기는 몰입, 유료벽 위치를 적는다.
2. 저평점 리뷰 모으기: 위 앱들의 1~3점 리뷰에서 반복되는 불만.
3. 학습자 5명 인터뷰(과거 행동만): 마지막으로 한국어 공부를 그만둔 때와 이유, 지금 쓰는 앱과 돈.
4. 가설 시험: H1+H2 컨셉으로 짧은 영상 3개 또는 가격 있는 랜딩 페이지 → 반응을 사전에 정한 기준으로 판정.

## 4. "캐릭터가 먼저 전화·문자하는" 구현 사례 (2026-12-02 조사)

| 방식 | 사례 | 메모 |
|---|---|---|
| 앱 안 음성 통화 | Character.AI(통화, 무료 한도 후 유료), Replika(유료), Kindroid(영상통화 포함) | 연애 컴패니언에서는 이미 표준 기능 |
| 한국어 학습 + 전화 | Yoboseyo(AI가 매일 전화), LangKo(원하는 요일·시간에 전화, 목소리·말투 조절), Chingu(캐릭터 고유 목소리 통화), Seyo Call | **"캐릭터가 전화해서 한국어 연습"은 이미 있음** |
| 진짜 문자(SMS/iMessage/Telegram) | Poke(iMessage·SMS·Telegram, 먼저 연락), YourBFF(SMS 전용 컴패니언), Connections AI | WhatsApp은 Meta가 범용 챗봇을 막아 제한적(TechCrunch 2026-10). iMessage는 Apple Messages for Business 승인 필요 |

## 5. 메시지 원가
메시지 1개 원가와 요금제별 순수익은 `docs/product/monetization.md` 원가 절. 계산: `research/글 대화 원가/report.md`.
