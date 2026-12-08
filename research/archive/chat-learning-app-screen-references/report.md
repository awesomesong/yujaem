# 사용자가 많은 채팅 학습 앱의 화면 레퍼런스 (2026-12-06)

질문: 사용자가 많은 채팅 학습 앱은 채팅방 고르기·채팅방·교정·결제를 어떻게 그리나. 우리 와이어프레임(`docs/design/mockups/wireframes.html`)의 AI 티를 무엇으로 바꾸나.
화면은 App Store 공개 스크린샷(iTunes lookup API, 미국 스토어)으로 봤다. 홍보용 그림이라 실제 앱과 다를 수 있다. 그림은 저장소에 넣지 않고 주소만 둔다([notes/appstore_screenshot_urls.json](notes/appstore_screenshot_urls.json)). 저작권 범위는 `research/design-reference-copyright/report.md`: 방향을 말로 뽑아 쓰고, 그림을 AI 도구에 넣거나 따라 그리지 않는다.

## 1. 고른 앱과 사용자 규모
상세·출처: [notes/user_scale.md](notes/user_scale.md)
| 앱 | 채팅의 위치 | 규모 | 우리에게 볼 화면 |
|---|---|---|---|
| Duolingo | 곁 기능 | 월 활성 1억 5,310만(SEC 공시, 2026 3분기) | 대화 장면(일러스트 장소 위 말풍선), 브랜드 한 가지 |
| HelloTalk | 중심: 원어민 메신저 | 7,000만+ 사용자(공식) | 채팅 목록, 말풍선 길게 누르기 메뉴, 교정 |
| Busuu | 곁 기능 | 1억 2,000만 가입(공식) | 원어민 첨삭 게시물 |
| Memrise | 곁 기능 | 8,000만 학습자(공식) | 브랜드 한 가지(노랑 + 검정 글자 띠) |
| Speak | 중심: AI 튜터 | 1,000만+ 다운로드(기사) | 상황 고르기 격자, 내 말풍선에 붙는 교정 카드 |
| Tandem | 중심: 원어민 메신저 | Play 1,000만+ | 말풍선 안 교정 |
| Praktika | 중심: AI 아바타 | 월 활성 120만(2024 기사) | 교정 판, 상황 고르기 |
| Talkpal | 중심: AI 채팅 | 500만+(스토어 문구) | 채팅방(피할 예 포함) |
| Babbel | 곁 기능 | 구독 수만 공개 | 말풍선 안 한·영 두 줄, 브랜드 글꼴 |
| Teuida | 중심: 한국어 말하기 | 600만 다운로드(기사) | 한국어 + 로마자 + 영어 세 줄 자막 |

## 2. 화면별로 본 것
### 채팅방 고르기 (우리 G3)
| 앱 | 모양 |
|---|---|
| HelloTalk | 일반 메신저 목록 줄(사진·이름·마지막 메시지·시간). 내가 답할 차례인 방에 **"My turn" 작은 표시**. 맨 위에 기능 아이콘 한 줄 |
| Tandem | 메신저 목록 + 상대 사진이 큰 카드 |
| Speak | **2열 정사각 카드 격자**, 카드마다 상황 이름 + 사물 그림 하나(여행 가방, 칵테일, 문). 위에 "Roleplay / Free Talk" 탭 |
| Praktika | 위에 종류 아이콘 4개(Discussion·Roleplay·Debate·Interview), "Fast scenarios" 칩, 아래 사진 카드. 떠 있는 "Start free talk" 버튼 |
| Talkpal | 모드별 큰 카드(색 바탕 + 오른쪽 그림) |

### 채팅방 (우리 G5)
| 앱 | 모양 |
|---|---|
| HelloTalk | 말풍선 아래 버튼 없이, **길게 누르면 메뉴**(되돌리기·음성→글·번역·교정·문법). 입력 줄 아래에 도구 아이콘 한 줄 |
| Praktika·Talkpal | 상대 말풍선 아래·옆에 작은 아이콘(듣기·번역). 아래 줄 가운데 큰 마이크 |
| Speak | 화면 제목이 상황 이름("At a Coffee Shop"). 말풍선 안 아래에 듣기·번역 작은 아이콘 |
| Babbel | 말풍선 안에 **목표 언어 한 줄 + 바로 아래 작은 회색 번역**. 우리 한·영 두 줄과 같은 방식 |
| Teuida | 영상 위 자막: 한국어(굵게) → 로마자 → 영어 세 줄 |

### 교정 (우리 C2)
| 앱 | 모양 |
|---|---|
| HelloTalk | 채팅 안 흰 카드: 원래 문장 ✕ 한 줄, 고친 문장 ✓ 한 줄, 바뀐 단어만 색 |
| Tandem | 말풍선 안에 원래 문장(빨강 표시) 아래 고친 문장(초록 표시) |
| Speak | **내 말풍선에 바로 붙는 카드**: 고친 문장 + 짧은 설명, "Suggestion" 작은 표시 |
| Praktika | 아래 판: "It is better to say"(초록 ✓) + "Explanation"(주황 !) 두 칸 |

### 결제·동기
- Praktika·Duolingo: 연속 일수 화면(큰 숫자 + 요일 점). 우리는 연속 일수 화면을 쓰지 않는다(`anti-slop.md`)
- 스토어 그림에서 결제 화면은 거의 보이지 않았다. 결제 레퍼런스는 `research/archive/monthly-yearly-price-display/report.md`

## 3. 공통점과 AI 티의 차이
1. **앱마다 정체성을 한 군데에 크게 둔다**: Babbel은 세리프 제목 + 크림·주황, Memrise는 노랑 + 검정 글자 띠, Speak은 남색 + 밝은 파랑, Duolingo는 초록·일러스트 장소. 나머지 화면은 평범하다. 우리 와이어프레임은 파스텔이 모든 곳에 같은 세기로 깔려 기억에 남는 곳이 없다 [추론: 공식 frontend-design "Spend your boldness in one place"와 비교]
2. **말풍선 주변 도구는 숨기거나 아이콘으로**: 버튼 글자("번역 Translate")를 말풍선마다 늘어놓지 않는다(HelloTalk 길게 누르기, Speak·Praktika 작은 아이콘)
3. **교정은 내 말풍선 가까이**: 내 말풍선에 붙거나(Speak) 채팅 안 카드(HelloTalk). 판을 띄우는 곳은 Praktika 하나
4. **고르기 화면은 그림이 주인공**: Speak 사물 그림 격자, Praktika 사진 카드. 메신저형(HelloTalk)만 목록 줄이고, 대신 "My turn" 같은 상태 표시가 있다
5. **보조 줄을 가운뎃점으로 잇지 않는다**: 목록은 이름 + 마지막 메시지 두 줄, 상태는 작은 표시 하나

## 4. 우리 와이어프레임에 가져올 후보 (결정 전, 사용자 확인 필요)
| 화면 | 후보 | 근거 앱 |
|---|---|---|
| G3 | 방 줄의 둘째 줄을 상대 정보 대신 "마지막 메시지" 또는 "다음 화 제목"으로, 이어 할 대화엔 작은 표시 | HelloTalk |
| G3 | 목록 대신 2열 격자 + 방마다 사물 그림(가위·숟가락·포카) | Speak |
| G5 | 말풍선마다 [번역] 글자 대신 길게 누르기 메뉴 또는 작은 아이콘 | HelloTalk, Speak |
| C2 | 교정 판 대신 내 말풍선 아래 붙는 카드 | Speak, HelloTalk |
| 전체 | 대담함 한 곳: 예) 말투 색 또는 캐릭터 그림만 크게, 나머지는 흰·회색 | Memrise, Babbel |

## 근거 못 찾음
Duolingo Video Call·Roleplay 채팅 화면(스토어 그림에 없음), 각 앱 결제 화면, Chingu 사용자 수, HelloTalk·Tandem의 활성 사용자 수
