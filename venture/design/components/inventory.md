# 컴포넌트 목록 (화면에 쓸 수 있는 것은 여기 있는 것뿐)

상태: **완료** = 문서 + 견본 / **문서** = 문서만 / **예정** = 화면에 필요하지만 아직 없음. 예정 컴포넌트는 화면에 쓰기 전에 문서와 견본을 만든다(workflow.md 2절).

| 컴포넌트 | 문서 | 견본 표시 | 쓰는 화면 | 상태 |
|---|---|---|---|---|
| partner-art (상대 프로필 사진, 표정 이모티콘) | `acting/vocabulary.md` | `acting` | Chat, Pick, Paywall, SpeechLevel | 문서 |
| chat-header (한 줄: 뒤로·상대 프로필 사진·이름·AI 표시·그 아래 말투 2칸·더보기) | `guides/layout.md` | `chat-header` | Chat | 완료 |
| speech-toggle (말투 2칸: 서로 존댓말 / 서로 반말) | `guides/layout.md` | `speech-toggle` | Chat | 완료 |
| bubble (말풍선 + 묶음 첫 프로필·이름, 시간·번역 줄, 읽는 법) | `components/dialogue.md` | `dialogue` | Chat, 캐릭터가 말을 거는 모든 화면 | 완료 |
| speech-tag | `components/dialogue.md` | `dialogue` | ChatClear, Correction, SpeechLevel, My Story | 완료 |
| choice | `components/reply.md` | `reply` | Chat, Me | 완료 |
| reply-input + send | `components/reply.md` | `reply` | Chat | 완료 |
| write-box (먼저 쓰는 대화의 쓰기 칸) | `../docs/product/experience.md` G5 | — | Chat | 예정 |
| button (주·보조) | `components/cards.md` | `cards` | 전부 | 완료 |
| convo-row (채팅방 줄) | `components/cards.md` | `cards` | Pick | 완료 |
| review-card (그날 다시 써 볼 문장·단어) | `../docs/product/experience.md` G3 | — | Pick | 예정 |
| partner-setup (상대 정하기: 문자 상황은 성별·나이, 관계 대화는 관계·성별·이름·나이) | `../docs/product/character.md` 대화 상대 | — | Pick | 예정 |
| end-card (대화 끝 카드) | `guides/layout.md` 채팅방 | `end-card` | Chat | 완료 |
| write-again | `components/cards.md` | — | ChatClear | 예정 |
| correction-underline + sheet | `../docs/product/learning.md` 4절 | — | Chat, Correction | 예정 |
| bottom-sheet | — | — | Correction, SpeechLevel | 예정 |
| keyboard-guide (한국어 자판 안내) | `flow.md` | — | Chat, Settings | 예정 |
| quota-notice (남은 메시지 창·분량 끝 안내) | `flow.md`, `components/reply.md` | — | Chat | 예정 |
| ai-banner | `../docs/product/safety.md` | — | Chat | 예정 |
| plan-card (요금·메시지 묶음) | `../docs/product/monetization.md` | — | Paywall | 예정 |
| form-field (이메일·생년월일·이름·나이) | — | — | Start, SignUp, Me | 예정 |
| profile-maker (2D 프로필 꾸미기) | — | — | Me | 예정 |
| list-row + toggle | — | — | Settings, My Story | 예정 |
| bottom-nav | — | — | Pick, My Story, Settings | 예정 |

화면 전체 배치는 `../mockups/wireframes.html`. "예정"은 구현 전에 문서 + 견본으로, "문서"는 채팅방 견본으로 채운다.
