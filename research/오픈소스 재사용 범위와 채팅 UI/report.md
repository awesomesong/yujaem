# 비슷한 오픈소스를 겹치지 않게 나눠 쓰는 법, 그리고 채팅방에 쓸 오픈소스 UI 요소

기준일 2026-12-06. 라이선스·별·최근 수정일은 모두 `gh api`로 확인했고, 적힌 파일은 직접 열어 봤다. 후보를 찾은 과정: [AI 에이전트 코딩 아키텍트 방법론과 REA](../AI%20에이전트%20코딩%20아키텍트%20방법론과%20REA/report.md) 4-1절.

## 1. 저장소마다 한 층씩 맡긴다 (겹침 없음)
| 저장소 (라이선스) | 맡는 층 | 볼 파일 | 가져올 것 | 유잼 조각 |
|---|---|---|---|---|
| lixfeyzen/talkly (MIT) | **AI 턴 결과·교정·평가** | `backend/src/lib/ai/conversation.ts`, `mistake-categories.ts`, `adaptive-scenario.ts`, `scripts/eval-model.mts` | ① Zod 응답 스키마: 틀린 부분 원문·고친 문장·한 줄 설명(사용자 모국어)·분류 ② 시나리오 글을 "지시가 아닌 데이터"로 못 박는 프롬프트 주입 방어 ③ 평가 하네스: 환각·탐지·역할 유지·설명 언어 4축, 심사 모델 고정, 실행 결과를 JSON으로 저장 ④ 약한 분류 → 다음 연습 고르기(순수 함수) | 1(안전), 3(교정·틀린 표현 다시 나옴), harness L2 |
| Kiding222/realtalk-ai (MIT) | **API 입력 경계·대화 카탈로그 데이터 모양** | `src/lib/ai/request-validation.ts`, `src/data/scenarios.ts` | ① 메시지 수·길이·전체 길이 상한으로 요청 거르기 ② 상황 데이터 타입(역할·목표·예시 첫 마디) | 1(비용 상한 17), 2(대화 고르기) |
| ArtCC/freelingo (AGPL-3.0 + 상용 이중 라이선스) | **설계 아이디어만 (코드 복사 안 함)** | `backend/alembic/versions/0059_billing_idempotency.py`, `0014_monthly_token_quota.py`, `.opencode/agents/*-reviewer.md` | ① 웹훅 이벤트 id를 기록해 두 번 처리 막기 ② 월 분량 칸 설계 ③ 영역별 읽기 전용 리뷰 에이전트 | 2(돈 받기), 하네스 |
| soham124/LangPlay (라이선스 없음) | **아이디어 하나만** | `langplay_prompt.py` | 번역 호출은 온도 0(같은 문장은 같은 번역) | 1([번역] 버튼) |
| SamurAIGPT/ai-character-studio (라이선스 없음) | 쓰지 않음 | — | Stripe·크레딧 구조라 Paddle 구독과 맞지 않음 | — |

**나눠 쓸 때 지킬 것**
- MIT 코드를 옮기면 파일 머리에 원저작권 표시를 남긴다 [공식: MIT 조문]. 그 외 라이선스는 읽고 생각만 가져와 새로 쓴다. 아이디어는 저작권 대상이 아니지만 코드 표현은 대상이다 [추론]
- AGPL 코드를 섞으면 네트워크로 서비스하는 유잼의 소스를 같은 라이선스로 공개해야 한다 [공식: freelingo COMMERCIAL_LICENSE.md]
- talkly는 대사와 채점을 한 번의 호출로 한다. 유잼은 둘을 따로, 동시에 부른다([stack.md](../../venture/docs/tech/stack.md)). 그래서 응답 모양만 빌리고 호출 구조는 따르지 않는다 [추론]
- 오류 분류는 영어용(시제·관사·전치사)이다. 유잼은 높임·호칭·조사·어미 같은 한국어 분류를 새로 정해야 한다. 이건 사용자가 보는 교정이라 정하기 전에 질문 대상 [추론]
- realtalk-ai의 검사는 손으로 쓴 if문이다. 유잼은 같은 상한을 Zod 스키마로 쓴다(stack.md) [추론]

## 2. 채팅방 UI: 컴포넌트별 오픈소스 (구조·동작만, 모양은 우리 토큰)
| 우리 컴포넌트 ([inventory](../../venture/design/components/inventory.md)) | 오픈소스 (라이선스, 별) | 볼 파일 | 가져올 것 | 주의 |
|---|---|---|---|---|
| 메시지 목록 자동 스크롤 | stackblitz-labs/use-stick-to-bottom (MIT, 790) | README | 사용자가 위로 올리면 끌어내리지 않는 스크롤 훅 | 모양 없는 훅이라 그대로 씀 |
| 목록 접근성 | vercel/ai-elements (Apache-2.0, 2.5k) | `packages/elements/src/conversation.tsx` | 목록에 `role="log"`: 새 메시지를 화면 읽기가 차분히 읽음 | 나머지는 AI 비서 모양이라 안 씀 |
| bubble 묶음·프로필 위치 | chatscope/chat-ui-kit-react (MIT, 1.8k) | `src/components/MessageGroup/MessageGroup.jsx` | 연속 메시지는 묶어서 프로필 사진 하나, 처음·중간·끝 모서리 다르게 | 2025-05 이후 수정 없음. 공부용 |
| 입력 중 표시 · 맨 아래로 버튼 | ibelick/prompt-kit (MIT, 3.2k) | `components/prompt-kit/loader.tsx`, `scroll-button.tsx` | 점 세 개 애니메이션, "최신으로" 버튼 | shadcn 기본 색이라 클래스를 전부 우리 토큰으로 |
| 표정 이모티콘 메시지 | chatscope (위와 같음) | `src/components/Message/Message.jsx` (`type: "image"`) | 그림 메시지를 글 메시지와 같은 목록 안 한 종류로 다루는 모델 | 공부용 |
| 한 글자씩 나오기, 탭하면 다 보임 | assistant-ui (MIT, 13.5k) | `packages/react/src/utils/smooth/useSmooth.ts` | 움직임 줄이기 설정이면 효과 끔 | 스트리밍 전용이라 우리 것은 새로 씀 |
| speech-toggle (말투 2칸) | radix-ui/primitives ToggleGroup (MIT, 19.8k) | `packages/react/toggle-group/src/toggle-group.tsx` | 하나만 고르는 모드 = `radiogroup` + 방향키 이동 | 모양 없음. 고른 칸 `data-state=on`에 lavender |
| bottom-sheet ([도움]·교정 시트) | emilkowalski/vaul (MIT, 8.8k) | `src/index.tsx` | 끌어서 닫기, 키보드가 올라오면 위치 조정 | README가 "유지보수 안 함"이라 밝힘 → 버전 고정 |
| correction-underline | 없음 | — | 말풍선 안 틀린 부분을 `<button>`으로 감싸고 위 시트를 연다 | 직접 만듦 |
| 키보드 올라올 때 입력 줄 | 없음 | — | `100dvh` + `env(safe-area-inset-bottom)`([layout.md](../../venture/design/guides/layout.md)에 이미 있음) + visualViewport 보정 | 브라우저 문서 확인은 조각 1에서 |
| 글꼴 | sun-typeface/SUIT (OFL-1.1, 320) | LICENSE, README | Variable woff2 자체 호스팅([typography.md](../../venture/design/guides/typography.md)와 같음) | 고치거나 잘라 낸 글꼴은 "SUIT" 이름으로 배포 못 함. 공식 저장소는 sun-typeface |
| 모바일 메신저 화면 배치 | konstaui/konsta (MIT, 4.3k) | `src/react/components/Messages.jsx`, `Messagebar.jsx`, `Sheet.jsx` | Tailwind로 만든 말풍선 목록·입력 줄·아래 판 배치 | 겉모습이 iOS 메시지·머티리얼이라 그대로 쓰면 메신저 흉내 |
| profile-maker (2D 프로필 꾸미기) | fangpenlin/avataaars-generator (MIT, 3.0k, React) · Codennnn/vue-color-avatar (MIT, 3.8k, Vue) | 부품 선택 화면 | 머리·옷·피부 그림을 층으로 겹치고 [랜덤] 두는 구조 | 그림은 우리 웹툰풍 AI 그림으로 바꿈 |
| 실제 메신저 배치 공부 | chatwoot/chatwoot (MIT, 41k) · element-hq/element-web (AGPL, 13.7k) | `app/javascript/widget/components/UserMessageBubble.vue` · `res/css/views/rooms/_EventBubbleTile.pcss` | 말풍선 간격, 아래 고정 입력 줄 | chatwoot은 Vue라 생각만, element는 AGPL이라 읽기만 |

**쓰지 않을 것**
- shadcn 기본 모양(`bg-primary`·`bg-muted`·기본 Avatar) 그대로: 흔한 AI 챗봇 얼굴이 된다. 구조만 쓰고 색·모서리·글꼴은 DESIGN.md 토큰으로 바꾼다([anti-slop.md](../../venture/design/guides/anti-slop.md)) [추론]
- AI 비서형 배치(assistant-ui·ai-elements 기본): 상대 글이 화면 폭 전체, 프로필 없음, 복사·다시 생성 버튼. 양쪽 말풍선 메신저와 맞지 않는다 [관행]
- GetStream stream-chat-react: 오픈소스가 아닌 자체 소스 라이선스 [공식: 저장소 LICENSE]
- Signal-Desktop·element-web 코드 복사: AGPL [공식]

## 한계
jakobhoeg/shadcn-chat(MIT, 1.6k)은 컴포넌트 소스를 열지 않았다. `word-break: keep-all`, `interactive-widget`은 이번에 MDN으로 다시 확인하지 않았다. 별 수는 확인 시점 값이다.
