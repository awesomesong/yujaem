# 컴포넌트 목록 (화면에 쓸 수 있는 것은 여기 있는 것뿐)

상태: **완료** = 문서 + 견본 / **문서** = 문서만 / **예정** = 화면에 필요하지만 아직 없음. 예정 컴포넌트는 화면에 쓰기 전에 문서와 견본을 만든다(workflow.md 2절).

| 컴포넌트 | 문서 | 견본 표시 | 쓰는 화면 | 상태 |
|---|---|---|---|---|
| character-art (인물 큰 그림·위 카드, 표정 그림) | `acting/vocabulary.md`, `guides/layout.md` | `acting` | Scene, SceneClear, Pick, Me, Paywall, SpeechLevel | 문서 |
| bubble (말풍선 + 듣기·번역) | `components/dialogue.md` | `dialogue` | Scene, 캐릭터가 말을 거는 모든 화면 | 문서 |
| nameplate | `components/dialogue.md` | `dialogue` | 위와 같음 | 완료 |
| speech-tag | `components/dialogue.md` | `dialogue` | Scene, SpeechLevel, My Story | 완료 |
| choice | `components/reply.md` | `reply` | Scene, Me | 완료 |
| reply-input + send | `components/reply.md` | `reply` | Scene | 문서 |
| button (주·보조) | `components/cards.md` | `cards` | 전부 | 완료 |
| convo-card | `components/cards.md` | `cards` | Pick | 완료 |
| write-again | `components/cards.md` | — | SceneClear | 예정 |
| correction-underline + sheet | `../docs/product/learning.md` 4절 | — | Scene, Correction | 예정 |
| bottom-sheet | — | — | Correction, SpeechLevel | 예정 |
| keyboard-guide (한국어 자판 안내) | `flow.md` | — | Scene, Settings | 예정 |
| quota-notice (남은 메시지 창·분량 끝 안내) | `flow.md`, `components/reply.md` | — | Scene | 예정 |
| ai-banner | `../docs/product/safety.md` | — | Scene | 예정 |
| plan-card (요금·메시지 묶음) | `../docs/product/monetization.md` | — | Paywall | 예정 |
| form-field (이메일·생년월일·이름·나이) | — | — | Start, SignUp, Me | 예정 |
| profile-maker (2D 프로필 꾸미기) | — | — | Me | 예정 |
| list-row + toggle | — | — | Settings, My Story | 예정 |
| bottom-nav | — | — | Pick, My Story, Settings | 예정 |

와이어프레임을 다시 그리기 전에 "예정"은 문서 + 견본으로, "문서"는 말풍선 화면 견본으로 채우는 것이 다음 일이다.
