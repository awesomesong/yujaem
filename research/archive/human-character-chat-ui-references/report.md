# 사람 캐릭터와 대화하는 UI: 레퍼런스·도구·스킬

기준일 2026-12-04. 원자료: [notes/references.md](notes/references.md)(앱·게임 레퍼런스), [notes/tools_and_skills.md](notes/tools_and_skills.md)(도구·스킬). 하루 전 조사: `research/ai-design-tools-and-skills/`.
직접 다시 확인한 것: 스킬 저장소 별 수·최근 push(gh api), 공식 frontend-design "브리프가 시각 방향을 정했으면 그대로 따른다"와 "크림 바탕(#F4F1EA 근처)은 AI 티 신호", impeccable "Established world: inherit it", ui-ux-pro-max의 자체 MASTER.md, Duolingo Lily "생각하며 멈추고 문법을 고쳐 말하지 않음, 눈 굴리기".

## 볼 레퍼런스
| 레퍼런스 | 가져올 것 | 피할 것 |
|---|---|---|
| Duolingo Video Call with Lily | 통화 걸듯 시작, 캐릭터가 화면 주인, 실수는 고쳐 말하지 않고 반응(멈춤·눈 굴리기) | 2D 만화 그림체(우리는 반실사) |
| Praktika | 아바타가 화면을 채우고 아래 한 줄 컨트롤 | 보라 그라데이션, AI 실사 얼굴 |
| Life is Strange: Before the Storm | 선택지를 상자 없이 장면 위 얇은 글씨로 | 게임 HUD 장식 |
| Tolan | AI 티 없는 음성 대화 화면의 색·여백 | 사람 캐릭터가 아님 |
| 메신저 영상 통화 화면(Mobbin) | 마이크가 가장 큰 하단 줄, 연결 중 화면 | 통화 앱 그대로 베끼기 |
| SpeakAvatar·Univerbal·Talkpal | 무엇을 피할지 보는 예 | AI 실사 얼굴, 흰 카드 나열 |

## 사람처럼 느껴지는 패턴 [관행: 위 레퍼런스]
1. 통화 걸듯 들어가고 상대가 화면을 채운다
2. 컨트롤은 하단 한 줄, 마이크가 가장 크다
3. 선택지는 카드가 아니라 장면 위 얇은 글씨
4. 틀림은 빨강·초록 대신 캐릭터 반응으로
5. 말투 힌트는 한 문장
6. 실사 사진 얼굴 대신 한 가지 아트 방향(반실사 3D + 같은 조명·배경)
7. 보라 그라데이션 대신 장소 고유의 색

## 레퍼런스 찾는 곳
| 곳 | 좋은 점 | 비용 | Claude Code 연결 |
|---|---|---|---|
| Mobbin | 실제 앱 화면·흐름 (Voice UI 분류에 Speak, Duolingo, Tolan 등) | 검색·흐름 유료(Pro 연 $120~) | 공식 MCP |
| Interface In Game | 게임 대화(Dialogue) 화면 모음 | 무료 | 없음 |
| Game UI Database | 게임 UI 화면 모음 | 무료 | 없음, 봇 차단이라 사람이 직접 |
| Page Flows·ScreensDesign | 앱 전체 흐름 영상 | 유료 | 없음 |
| App Store 스크린샷 | 무료, 최신 | 무료 | 없음 |
| Dribbble·Behance | 피할 예 모음으로만 | 무료 | 없음 |

## 스킬 판정 (이 저장소의 원본은 DESIGN.md 하나)
| 스킬 | 판정 | 이유 |
|---|---|---|
| vercel web-design-guidelines | 추천 | 접근성·터치 하한선만 보고 미감을 정하지 않음 |
| google-labs-code/design.md CLI | 추천 | DESIGN.md 검사·비교·내보내기, 이미 쓰는 형식 |
| pbakaus/impeccable | 추천(조건) | 기존 DESIGN.md를 이어받음. 검사·비평(detect, critique/audit)만 쓰고 새 디자인 만들기는 쓰지 않음 |
| anthropics 공식 frontend-design | 조건부 | 브리프가 방향을 정하면 따름. 새 시안 만들 때만 |
| 커뮤니티 frontend-design(꺼 둠) | 비추천 | 매번 새 미감·디자인 시스템을 의무로 냄 |
| ui-ux-pro-max | 비추천 | 자체 MASTER.md를 원본으로 만들어 원본이 둘이 됨 |

## 실무 흐름 [관행: Nate Parrott(Anthropic), Brian Lovin(Notion), Figma, Emil Kowalski]
스크린샷 모으기 → 무엇을 빌릴지 적은 참조 보드 → 토큰(DESIGN.md) → 컴포넌트 → 폰 크기 렌더를 참조와 비교 → 고친 이유를 규칙으로 저장

## 확인 못 한 것
Game UI Database 본 사이트(봇 차단), Talkpal 통화 화면, Refero 가격, inZOI·Cyberpunk 2077·Detroit 대화 화면
