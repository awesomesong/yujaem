# 시니어 디자이너가 AI와 일하는 도구·방식, 대화 몰입 UX (조사일 2026-12-03)

질문: Claude Code가 만든 샘플(크림 종이 배경, 굵은 잉크 테두리, 오프셋 그림자, 둥근 카드, 노란 버튼)이 "Claude 스타일"로 보이고 대화에 집중이 안 된다. 디자이너는 무엇으로 이걸 고치나.
표기: [1차]=당사자 글·문서, [2차]=기사·리뷰·요약. 출처 번호는 맨 아래.

## 0. 왜 "Claude 스타일"이 나오나
- Anthropic은 이 현상을 "distributional convergence"라 부른다. 지시가 없으면 학습 데이터의 통계적 평균(Inter, 흰 배경 보라 그라데이션)으로 수렴 [1차, S1, 2025-11-12].
- 2026년 개정된 공식 frontend-design 스킬은 AI 디자인이 몰리는 세 가지 룩을 직접 명시: ① 크림 배경(#F4F1EA 근처)+고대비 세리프+테라코타 포인트 ② 거의 검정+형광 포인트 하나 ③ 신문형 헤어라인 레이아웃. "defaults rather than choices" [1차, S2]. → 지금 샘플의 크림 종이 배경은 ①에 해당.
- Nate Parrott(Anthropic, Claude Design 제작 디자이너): "Left undirected, Claude picks one of its favorite aesthetics." [1차, S3, 2026-07-24]
- Refero의 anti-slop 규칙: 모든 것을 카드로 감싸기, 이유 없는 왼쪽 강조 줄, 크림+큰 세리프의 "calm editorial" 자동 선택, 레퍼런스를 섞어 평균내기를 슬롭 신호로 꼽음. "Default is NO cards." [1차, S4]
- 언론은 이를 "Claudian sameness"라 부르며 크림·베이지 배경, 녹슨 오렌지, 이탤릭 세리프를 반복 특징으로 듦 (New Yorker 기사 재인용) [2차, S5, 2026-07]. 단 "크림 쓰지 마"만 말하면 다른 익숙한 팔레트로 바뀔 뿐이라는 지적도 있음 [2차, S6].

## 1. 도구 (용도 / 코딩 에이전트와 쓰는 법 / 비용 / 평판)
### 1-1. 레퍼런스 라이브러리 (가장 먼저 쓰는 것)
- **Mobbin**: 실제 출시 앱 화면·플로우 60만+ 장. MCP로 Claude Code가 `search_screens`/`search_flows`를 직접 호출해 비교 [1차, S7]. 비용: Pro 연 $120(월 $10 환산), 분기 $45. MCP는 Pro 이상 [1차, S8, 2026-09 기준]. 문서 스스로 "한 제품이 쓴 디자인이 효과를 증명하지 않는다"고 경고 [1차, S7].
- **Refero**: 화면 12.5만+, 플로우 8천+. MCP와 anti-slop 스킬을 함께 배포 [1차, S4; 2차, S9]. 가격은 출처마다 달라 확인 필요.
- **Game UI Database** (Edd Coates): 무료. 1,300여 게임 스크린샷 5.5만+, 영상 1.7천, 대화(Dialogue) 필터 있음 [2차, S10]. 비주얼노벨 대사창 레퍼런스로 가장 직접적.
- **Savee / Cosmos / Pinterest**: 무드보드용. Savee는 사람 큐레이션·광고 없음, Cosmos는 AI 검색과 Pinterest 보드 가져오기 [2차, S11]. 디자이너 무드보드를 Claude에 그대로 업로드하라는 것이 Parrott의 조언 [1차, S3].
- Dribbble/Behance: 이번 조사에서 2025–26 1차 사용기는 찾지 못함.

### 1-2. 방향 탐색(여러 안 만들기)
- **Claude Design** (Anthropic Labs, 2026-04-17): 대화로 프로토타입·와이어프레임, 코드베이스·디자인 파일을 읽어 디자인 시스템 생성, 완성 후 Claude Code로 핸드오프 번들 전달. Pro/Max/Team/Enterprise 구독 포함 [1차, S12]. Parrott 방식: 여러 안을 한 번에 → 좋은 것 골라 합치기 → 변주 → 손으로 미세조정 → Claude Code [1차, S3].
- **Google Stitch**: "vibe design", 2026-03 업데이트로 무한 캔버스·음성, Figma 내보내기, MCP/SDK로 Claude Code 연결 [1차, S13]. 베타 무료라는 리뷰, 협업·접근성 부족 지적 [2차, S14].
- **Variant**: 프롬프트 하나에 UI 방향을 스크롤 피드로 끝없이 보여 줌. 단일 화면 탐색엔 강하나 여러 화면 흐름엔 약하다는 리뷰 [2차, S15]. 가격 출처별 상이(무료~$25/월).
- **Figma Make**: 프롬프트→인터랙티브 프로토타입, 팀 라이브러리 반영. 2026년 포럼에서 AI 크레딧이 하루 만에 소진된다는 불만 다수 [2차, S16].
- **UX Pilot / Relume / Uizard**: 와이어프레임·사이트맵 생성. 리뷰는 "좋은 출발점이나 수작업 필요" 수준, 대부분 SEO성 비교 글 [2차, S17]. 게임형 장면 화면에는 부적합하다고 판단(근거: 웹사이트·SaaS 중심 기능).

### 1-3. 시스템화·코드 연결
- **Figma + Dev Mode MCP + Code Connect**: Claude Code가 Figma 프레임의 토큰·레이아웃·에셋을 읽음. Code Connect 연결 시 중간 작업시간 -19.6%, 토큰 -29.5%, 코드 품질 1점 상승(Figma 자체 평가) [1차, S18, 2026-08-05]. 접근 범위는 요금제에 따름 [1차, S19].
- **Paper.design**: HTML/CSS 기반 캔버스, 에이전트가 MCP로 읽고 씀. Free/Pro, $34M 투자 [1차, S20]. Vercel·Lovable 디자이너 사용 주장은 [2차, S20b].
- **v0** (Vercel): Design Mode로 요소를 눈으로 조정, Figma 가져오기. 무료 하루 7메시지, 유료 약 $30/인 [2차, S21].
- **Magic Patterns**: 2026-03부터 크레딧제, 무료에 디자인 시스템·MCP·GitHub 동기화 포함 [1차, S22]. **Subframe**: 드래그로 React+Tailwind, 무료 1프로젝트·Pro $29/편집자 [2차, S23].
- **스킬 파일**: Emil Kowalski는 애니메이션·타이포 취향을 규칙 표·값으로 써서 에이전트에 줌. "Almost every “taste” decision has a logical reason if you look close enough." [1차, S24]

## 2. 이름 있는 디자이너·팀의 작업 흐름
- **Anthropic / Nate Parrott** [1차, S3]: 브랜드 자료·스케치 업로드로 디자인 시스템 먼저 → 많은 안 → 2–3개 합치기 → 와이어프레임 변주 → 직접 편집 → Claude Code. 설명 못 하는 레이아웃은 종이에 그려 사진으로.
- **Anthropic 공식 스킬** [1차, S2]: 코드 전에 4–6개 hex 팔레트·타입·레이아웃·"signature" 하나로 계획 → 브리프와 대조해 기본값처럼 보이는 부분 수정 → 구현 중 스크린샷으로 자기 비평. "Spend your boldness in one place." [2차 인용, S6]
- **Anthropic Product Design 팀** [1차, S25, 2025-07]: Figma 파일을 Claude Code에 넣고 구현·테스트 자동 반복, 오류·빈 상태를 디자인 단계에서 매핑.
- **Brian Lovin (Notion AI)** [2차, S26, 2026-02-23]: 팀 공용 Next.js "Prototype Playground"에 Notion 색·타이포·아이콘을 미리 넣어 둠. `/figma` 명령 → MCP로 토큰·에셋 추출 → 코드 → Chrome DevTools MCP로 브라우저에 띄워 Figma와 비교, 최대 3회 자동 수정. "the quality of your output is directly correlated with the quality of your input."
- **Figma (Rachel Platt)** [1차, S27]: 변주 여러 개는 한 안일 뿐, 의미 있게 다른 방향을 요청하고 각 안이 무엇을 더 잘하는지 주석. "The bottleneck is now judgment"
- **Ryo Lu (Cursor 디자인 총괄)** [2차, S28, 2025]: 픽셀 완벽 시안보다 직접 만들며 반복. 예측 못 하는 UI를 마구 생성하면 "It just creates chaos."
- 공통 흐름: **레퍼런스 수집 → 서로 다른 방향 3–6개 → 하나 선택(나머지는 디테일 1–2개만 차용) → 토큰·컴포넌트로 시스템화 → 코드 → 브라우저 스크린샷 비교로 검증.**
- 찾지 못함: Rasmus Andersson, Pasquale D'Silva, Jordan Singer, Linear, Duolingo 디자인팀의 2025–26 AI 작업 흐름 1차 글.

## 3. 대화 중심 앱의 몰입·집중 UX
### Duolingo Video Call (Lily)
- 통화 중 Lily가 화면을 채우고, 하단엔 빨간 종료 버튼 [1차, S29, 2024-09-24]. 문법 교정 없음, 실수 벌점 없음.
- 애니메이션(Rive): 머리 8×몸 8 조합으로 64+ 대기 동작, 듣는 반응(몸 기울이기·눈썹)은 상태 머신이 섞음, 응답 지연은 "생각하는 표정"으로 보여 줌. "If she was too static, learners wouldn't know how she reacted" [1차, S30, 2025-03-20].
- 2025: 대화 기록(transcript)은 통화 후 복습용 — 통화 중엔 말하기에 집중 [1차, S31, 2025-01]. Push-To-Talk 추가로 Lily가 말을 끊지 않게 함 [1차, S32].
### Speak Immersive Roleplay
- 주제별 장면 속 3D풍 캐릭터, 힌트·교정은 요청할 때만: "on-demand hints and corrections". 번역은 턴마다 탭해서 열기, 상시 표시는 설정에서 켬. 말할 땐 마이크 링이 맥박처럼 뛰며 실시간 받아쓰기, 언제든 끼어들기 가능 [1차, S33].
### Praktika / Character.AI / Talkie
- Praktika: 4.0에서 전면 리디자인·다크모드, 아바타 튜터가 더 빨리 말을 시작하도록 개선 [1차, S34]. 화면 배치 설명 글은 못 찾음.
- Character.AI: AvatarFX(2025-04), 미리 만든 이야기형 Scenes(2025-06) [2차, S35]. 디자인 해설 글 없음. Talkie: 자료 없음.
### 게임·비주얼노벨 UI 원칙
- 대사창이 비주얼노벨에서 가장 오래 보는 UI → 배경과 상관없이 높은 대비, 읽기 좋은 글꼴·크기. 짧은 대사는 화면 높이 15–20% 하단 상자 [2차, S36; 1차 가이드 S37].
- UI는 플레이어를 몰입 흐름에 두는 장치. 지루하면 줄이고 헷갈리면 더함. 가능하면 세계 안 요소(diegetic)로 [1차, S38, 2022, 오래된 자료].
- Battlefield 3 실험: HUD 제거가 몰입도에 영향 [1차 논문, S39].

## 4. 이 앱 장면 화면에 바로 쓸 원칙 (조사 기반 추론)
1. 캐릭터가 화면의 주인: 전면 배경+캐릭터, 크롬(카드·테두리·그림자)은 대사창 하나로 줄임 (S29, S38, S4).
2. 한 번에 주 행동 하나: 듣는 중엔 마이크/선택지만, 나머지 숨김 (S33, S32).
3. 번역·힌트·교정은 탭할 때만 열기, 기록은 장면 뒤 복습으로 (S33, S31).
4. 대사창은 장식보다 가독성: 높은 대비, 하단 15–20%, 굵은 잉크 테두리·오프셋 그림자 대신 대비로 구분 (S36, S2).
5. 피드백은 UI 대신 캐릭터 몸으로: 듣기·생각·반응 표정, 지연은 고민하는 연기로 (S30). "대담함은 한 곳에만"(S2)—그 한 곳은 캐릭터.

## 출처
- S1 Anthropic (Rajasekaran 외), Improving frontend design through Skills, 2025-11-12, https://claude.com/blog/improving-frontend-design-through-skills
- S2 anthropics/claude-code commit 423563c (frontend-design 1.1.0), 2026, https://github.com/anthropics/claude-code/commit/423563cf
- S3 Anthropic, How the product designer who built Claude Design uses it…, 2026-07-24, https://claude.com/blog/how-the-product-designer-who-built-claude-design-uses-it-to-explore-ideas-before-building-them
- S4 Refero, refero_skill anti-ai-slop.md, https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md
- S5 IBTimes SG, Why so many AI-built websites look the same, 2026, https://www.ibtimes.sg/why-so-many-ai-built-websites-are-starting-look-same-91292 ; Northeast Times 2026-07-31, https://northeasttimes.com/2026/07/31/ai-design-tools-are-making-every-website-look-the-same/
- S6 kenimo49 (DEV), Anthropic rewrote frontend-design skill, 2026, https://dev.to/kenimo49/anthropic-rewrote-frontend-design-skill-3-ai-design-cliches-named-with-hex-codes-22m4
- S7 Mobbin MCP, https://mobbin.com/mcp
- S8 Mobbin pricing (2026-09-11 기준), https://mobbin.com/pricing.md
- S9 Refero MCP (Product Hunt), https://www.producthunt.com/p/refero/refero-mcp
- S10 Game UI Database 2.0 (Game Developer / Creative Bloq), https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots
- S11 Creative Bloq, Best Pinterest alternatives 2026, https://www.creativebloq.com/creative-inspiration/the-best-pinterest-alternatives-in-2026
- S12 Anthropic, Introducing Claude Design by Anthropic Labs, 2026-04-17, https://www.anthropic.com/news/claude-design-anthropic-labs
- S13 Google, Introducing "vibe design" with Stitch, 2026-03, https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/
- S14 Redwerk, Google Stitch review, https://redwerk.com/blog/google-stitch-ai-vibe-design-tool/
- S15 Banani, Variant AI review 2026, https://www.banani.co/blog/variant-ai-review-and-pricing ; Makerstack https://makerstack.co/reviews/variant-review/
- S16 Figma Forum, token-based pricing complaints 2026, https://forum.figma.com/report-a-problem-6/frustration-with-token-based-pricing-52572
- S17 Toolquestor, UX Pilot vs Uizard / Relume 2026, https://toolquestor.com/vs/ux-pilot-vs-uizard
- S18 Figma (Tom Weightman), The benefits of Code Connect in MCP, 2026-08-05, https://www.figma.com/blog/the-benefits-of-code-connect-in-mcp/
- S19 Figma, MCP for designers, https://www.figma.com/resource-library/mcp-for-designers/
- S20 Paper, https://paper.design/ ; S20b Banani, Paper.design review, https://www.banani.co/blog/paper-design-mcp-review
- S21 Dupple, v0 pricing 2026, https://dupple.com/learn/v0-pricing
- S22 Magic Patterns, New plans and pricing, 2026-03-01, https://www.magicpatterns.com/blog/new-plans-and-pricing
- S23 aisotools, Subframe review 2026, https://aisotools.com/blog/subframe-review-2026
- S24 Emil Kowalski, Agents with Taste, https://emilkowal.ski/ui/agents-with-taste ; skills https://github.com/emilkowalski/skills
- S25 Anthropic, How Anthropic teams use Claude Code, 2025-07, https://claude.com/blog/how-anthropic-teams-use-claude-code
- S26 How I AI (Claire Vo) × Brian Lovin, 2026-02-23, https://www.chatprd.ai/how-i-ai/how-notion-designs-with-ai-brian-lovins-prototype-playground-and-claude-code-workflows
- S27 Figma, AI and the creative process, https://www.figma.com/resource-library/ai-creative-process/
- S28 Dive Club newsletter (Ryo Lu), https://dive-club.beehiiv.com/p/new-post-e3a65bcf546dbdba ; a16z https://a16z.com/podcast/ryo-lu-cursor-ai-turns-designers-to-developers/
- S29 Duolingo, Video Call, 2024-09-24, https://blog.duolingo.com/video-call
- S30 Rive (Valerie Veteto), Duolingo's AI-powered Video Call brings Lily to life, 2025-03-20, https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life
- S31 Duolingo IR, Video Call for Android, 2025-01-16, https://investors.duolingo.com/news-releases/news-release-details/duolingo-launches-ai-powered-video-call-android
- S32 Duolingo, Product highlights 2025, https://blog.duolingo.com/product-highlights/
- S33 Speak Help, Free Talk: Immersive Roleplay, https://help.speak.com/en/articles/13182402-free-talk-immersive-roleplay
- S34 Praktika, Praktika 4.0, https://praktika.ai/blog/praktika-4-0
- S35 TechCrunch, Character.AI AvatarFX 2025-04-22 / feeds 2025-06-02, https://techcrunch.com/2025/06/02/chatbot-platform-character-ai-unveils-video-generation-social-feeds
- S36 itch.io, Visual novel UI and accessibility, https://itch.io/blog/895918/visual-novel-ui-and-accessibility ; abratabia dialogue UI https://www.abratabia.com/game-ui-design/dialogue-ui.php
- S37 NomnomNami, How can I design a good UI for my VN (PDF 11p), https://nomnomnami.itch.io/how-can-i-design-a-good-ui-for-my-vn
- S38 Unity (Christo Nobbs), How to immerse your players through effective UI, 2022-11-25, https://unity.com/blog/games/how-to-immerse-your-players-through-effective-ui-and-game-design
- S39 Iacovides 외 (UCL), HUD removal & immersion, https://discovery-pp.ucl.ac.uk/1470398/1/chip0179-iacovidesA.pdf
