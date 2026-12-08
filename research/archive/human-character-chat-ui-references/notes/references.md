# 사람 캐릭터 대화 화면 UI 레퍼런스 (원자료 노트)

확인일 2026-12-04. 모든 URL은 이날 직접 열어 봤다. 못 연 것은 [미확인].
"AI 티" 판정 기준: 보라 그라데이션, 흰 카드 나열, AI 생성 사진 얼굴, 이모지 아이콘, 글래스모피즘.

## 1. 앱·게임 레퍼런스

### 언어 학습 앱
**Praktika** — https://apps.apple.com/us/app/id1624701477 (스크린샷 확인)
- 가져올 것: 2번째 스크린샷처럼 캐릭터가 화면 전체를 채우고, 마이크 하나만 하단 가운데. 컨트롤이 캐릭터를 가리지 않는다.
- 피할 것: 말풍선 안에서 틀린 말을 빨강, 고친 말을 초록으로 칠하는 교정. 점수판처럼 읽힌다. 보라→주황 그라데이션 배경과 불꽃 연속 학습 화면.
- AI 티: 강함(보라 그라데이션, 3D 캐릭터 톤이 범용 생성물에 가까움). 전체 흐름 영상은 ScreensDesign(2절)에 있다.

**Duolingo Video Call (Lily)** — https://blog.duolingo.com/video-call/ (공식 글 확인)
- 가져올 것: 통화 버튼 → "Calling Lily…" + 빨간 끊기 버튼 → 연결되면 캐릭터가 화면을 채움. 진짜 통화를 거는 느낌으로 들어간다.
- 가져올 것: Lily는 문법을 고치지 않고, 생각하는 척 잠깐 멈추고, 코스가 오르면 눈을 굴리는 반응까지 보인다. 피드백을 캐릭터 반응으로 주는 실제 사례.
- 가져올 것: 모르면 "다시 말해 줘/천천히" 를 말로 요청하는 방식. 도움을 UI가 아니라 대화로 해결.
- 피할 것: 만화 캐릭터라 사람 같은 느낌은 없다. AI 티: 약함(자체 일러스트 체계).

**SpeakAvatar** (DeepAvatar Tech B.V.) — https://apps.apple.com/us/app/learn-languages-speak-avatar/id6479202681 (스크린샷 확인)
- 가져올 것: 실시간 영상통화 구도. 얼굴이 화면 위쪽 2/3, 말풍선은 아래쪽에 겹침.
- 피할 것: 사진 같은 실사 얼굴 + 파란 메신저 말풍선. 화상회의 녹화본처럼 보이고, 얼굴이 생성형 사진 티가 난다.
- AI 티: 강함(AI 생성 실사 얼굴). 평점 4.6(84개).

**Univerbal** (구 Quazel) — https://apps.apple.com/us/app/univerbal-ai-language-learning/id6443595452 (스크린샷 확인)
- 가져올 것: "집주인과 대화"처럼 상황을 장면 사진 한 장으로 먼저 보여 주고 대화에 들어가는 순서.
- 피할 것: 장면 사진이 AI 생성 실사 이미지, 대화는 채팅 말풍선 목록. 캐릭터가 움직이지 않는다.
- AI 티: 중간~강함(생성 사진, 노랑/보라 파스텔 카드).

**Pingo AI** — https://apps.apple.com/us/app/language-learning-pingo-ai/id6738882620 (스크린샷 확인)
- 사람 캐릭터 없음(색 점 음성 표시 + 채팅). 캐릭터 레퍼런스로는 제외.
- 가져올 것 하나: 대화 중 "Try 'Je voudrais…' to sound more polite." 처럼 말투를 한 줄로 힌트. 유잼의 높임 힌트 문장 톤에 참고.
- AI 티: 약함~중간(흰 카드, 파랑 포인트). 한국어 지원.

**Talkpal** — https://apps.apple.com/us/app/talkpal-ai/id6468219825 (스크린샷 확인)
- 피할 것 위주: 진한 파랑 배경 + 둥근 흰 카드 + 원형 사진 아바타 + 채팅 목록. "모드 10개"를 카드로 나열. 전형적인 AI 앱 화면.
- 통화 모드는 음성 전용(검색 결과 요약 기준, 화면 직접 확인 못함 [미확인]).

**Mondly VR** — https://www.meta.com/experiences/mondly-learn-languages-in-vr/1272636489423125/ (스토어 확인)
- 가져올 것: 베를린행 기차, 스페인 식당, 파리 호텔 체크인 같은 "실제 사건 기반 상황" 단위 구성. 한국어 포함 30개 언어.
- 피할 것: 2017년 Go/Gear VR용, 평점 3.2(474개). 오래된 3D 품질 기준점으로만 쓸 것.

### 학습 앱이 아닌 것
**Life is Strange: Before the Storm** — 화면 https://interfaceingame.com/screenshots/life-is-strange-before-the-storm-dialogue/ , 스토어 https://store.steampowered.com/app/554620/Life_is_Strange_Before_the_Storm/
- 가져올 것: 선택지 4개가 상자·카드 없이 작은 흰 글씨로 장면 위에 뜬다. 캐릭터와 배경이 그대로 보여서 대화가 끊기지 않는다. 유잼 [도움] 답 2개의 표현 방식으로 가장 가깝다.
- 가져올 것: "Backtalk" 는 상대 말을 받아쳐 대화 흐름을 바꾸는 모드(스토어 설명). 말로 상황을 바꾸는 재미의 예.
- AI 티: 없음(손으로 만든 아트 방향, 반실사 3D). Steam 92% 긍정.

**Tolan** (Portola) — https://apps.apple.com/us/app/id6477549878 (스크린샷 확인)
- 사람 캐릭터는 아니지만(외계인 캐릭터) AI 티 없는 음성 대화 앱의 기준점. 평점 4.8(19.5만), 건강 차트 38위.
- 가져올 것: 크림색 바탕, 손그림 같은 세계 배경, 캐릭터가 공간 안에 서 있는 구도. 대화 화면에 "Chat in Voice Mode" 작은 버튼 하나.
- 피할 것: 캐릭터가 사람이 아니므로 표정·제스처 기준으로는 못 쓴다.

**메신저 통화 화면 모음 (WhatsApp, Telegram, Skype, Messages 등)** — https://mobbin.com/explore/mobile/screens/call (공개 페이지 확인)
- 가져올 것: 상대 얼굴이 전체 화면, 하단 한 줄에 원형 버튼 3~5개, 끊기만 빨강. 사용자가 이미 익숙한 "사람과 통화" 문법. 유잼 하단 바(자막·마이크·도움)의 근거.

**존재만 확인, 대화 화면은 직접 못 본 것**
- inZOI (KRAFTON, 실사형 생활 시뮬, 2025 얼리 액세스) — https://store.steampowered.com/app/2456740/inZOI/ . 실제 도시에서 영감 받은 도시 배경. 대화 UI [미확인].
- Cyberpunk 2077 — https://store.steampowered.com/app/1091500/Cyberpunk_2077/ , 대화 화면 https://interfaceingame.com/screenshots/cyberpunk-2077-dialogue/ (이미지 로드 실패 [미확인]).
- Detroit: Become Human — https://store.steampowered.com/app/1222140/Detroit_Become_Human/ , https://interfaceingame.com/games/detroit-become-human/ (대화 요소 분류 없음 [미확인]).
- 이미 알려진 Speak, Loora는 다시 설명하지 않음. Soul Machines는 2026년 2월 법정관리로 서비스 중단 보도(제외).
- Tavus(https://www.tavus.io/) 실시간 디지털 휴먼 영상통화. 대화 화면 UI는 페이지에 없음 [미확인].

## 2. 디자이너가 레퍼런스를 찾는 곳

| 출처 | 이 프로젝트에 쓸모 | 무료/유료 | 바로 쓸 검색·페이지 |
|---|---|---|---|
| Mobbin https://mobbin.com | 출시된 앱의 실제 화면. Voice UI 분류에 Speak, Duolingo, Character AI, Replika, Tolan 포함 | 무료는 앱 일부·컬렉션 3개, 검색·플로우는 Pro | https://mobbin.com/explore/mobile/screens/voice-ui , …/screens/call |
| ScreensDesign https://screensdesign.com | 앱 전체 흐름을 녹화 영상+챕터로 봄. Praktika 196화면, 19분 영상 | 영상 0:26까지 무료, 전체는 유료 | https://screensdesign.com/apps/praktika-ai-language-tutor/ ("Trial Lesson Experience" 3:19~5:47) |
| Page Flows https://pageflows.com | 흐름 녹화+주석. Duolingo 4개 흐름, Snapchat 통화 흐름. Screenlane 주소는 여기로 넘어옴 | 3일 체험 후 유료 | https://pageflows.com/search/?q=video%20call |
| Refero https://refero.design | 웹·iOS 화면 검색 | 검색 결과 대부분 로그인 뒤 | https://refero.design/apps/search?q=video%20call |
| Interface In Game https://interfaceingame.com | 게임 UI 스크린샷 16,662장, Dialogue 분류 426장 | 무료 | https://interfaceingame.com/screenshots/?elements=dialogue&themes=modern |
| Game UI Database https://www.gameuidatabase.com | 게임 대화 화면 분류 검색 | [미확인] 봇 확인 페이지에 막혀 못 열었음. 사람이 브라우저로 직접 열 것 | 대화(Dialogue) 화면 필터 |
| App Store 스크린샷 | 지금 실제 출시 화면. 경쟁 앱 확인에 가장 빠름 | 무료 | 1절 링크들 |
| Dribbble https://dribbble.com | 컨셉 시안 | 무료 열람 | https://dribbble.com/search/ai-language-tutor-video-call — 결과 대부분이 연보라 그라데이션+AI 생성 얼굴. 피할 예시 모음으로만 |
| Behance https://www.behance.net | 학생·에이전시 컨셉 케이스 스터디 | 무료 열람 | https://www.behance.net/search/projects/language%20learning%20avatar%20app — 1만+건, 출시 안 된 시안이 대부분 |

## 3. 사람처럼 느껴지고 AI 티가 안 나는 패턴

1. **통화 걸듯 들어간다.** "연결 중…" → 상대가 화면을 채움 → 끊기 버튼. 대화를 '수업'이 아니라 '통화'로 만든다. (Duolingo Lily 공식 글, Mobbin 통화 화면)
2. **캐릭터가 화면 주인, 컨트롤은 하단 한 줄.** 마이크 하나가 가장 크고 나머지는 작다. 위·옆에 아무것도 띄우지 않는다. (Praktika 2번째 스크린샷, WhatsApp/Telegram 통화 화면)
3. **선택지는 카드가 아니라 장면 위 얇은 글씨.** 배경과 캐릭터가 계속 보여 대화가 멈춘 느낌이 없다. (Life is Strange: Before the Storm)
4. **잘못은 색칠 대신 캐릭터 반응으로.** 생각하는 멈춤, 되묻기, 눈 굴리기 같은 반응. 빨강/초록 교정 말풍선은 점수판처럼 보인다. (Duolingo Lily 대 Praktika 교정 말풍선)
5. **말투 힌트는 한 문장.** "이렇게 말하면 더 공손해요" 수준으로 짧게, 필요할 때만. (Pingo 스크린샷 "to sound more polite")
6. **실사 사진 얼굴을 피하고 한 가지 아트 방향으로 통일.** AI 생성 실사 얼굴은 바로 AI 티가 난다. 반실사 3D라도 배경·조명·UI 글꼴이 한 세계에 속하면 손으로 만든 느낌. (피할 예: SpeakAvatar, Univerbal, Dribbble 결과 / 따를 예: Life is Strange, Tolan)
7. **보라 그라데이션·흰 카드 나열 대신 장면 고유 색.** 장소(카페 등)의 색이 화면 색이 되게 한다. (피할 예: Praktika, Talkpal 스토어 화면 / 따를 예: Tolan 크림 바탕)
