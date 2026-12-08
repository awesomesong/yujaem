# 스펙 → 스토리보드 → UI → 코드 화면, 그리고 초기 검증 (AI 1인 개발)

조사일 2026-12-03. [1차] = 저자·제작사 원문, [2차] = 요약·보도·제3자 비교. 인용은 25단어 이하 원문.
대상 상황: 디자이너 없는 1인, Next.js + Tailwind, Claude Code, DESIGN.md·컴포넌트 문서·스티커 시트는 있음, 화면·스토리보드는 없음.

## 1. 스토리보드·플로우: 어떤 산출물을, 어느 정도로, 언제

- **Claude Design (Anthropic Labs, 2026-04-17)** [1차] 프롬프트·파일·코드베이스에서 디자인과 인터랙티브 프로토타입을 만든다. 공유해서 피드백·사용자 테스트를 받고, 묶음으로 Claude Code에 넘긴다. HTML 단독 파일로도 내보낼 수 있다.
  - Datadog PM 인용: "a rough idea to a working prototype before anyone leaves the room." (S1)
- **Nate Parrott, Anthropic 제품 디자이너 (2026-07-24)** [1차] 시안을 10개쯤 받아 좋은 부분만 합친다. 와이어프레임으로 구조를 먼저 보고, 디자인 시스템이나 무드보드를 줘서 충실도를 높인다. 지금은 Claude Code 안에서 `/design`으로 디자인을 만들고 동기화하며, 실제 소프트웨어는 Claude Code에서 이어서 만든다.
  - "Do the thinking before you prompt." (S2)
  - 실천: 생각(스펙·흐름) → 와이어프레임 여러 개 → 고른 것에 디자인 시스템 입힘 → 코드. 순서가 분명하다.
- **Anthropic, How Anthropic teams use Claude Code** [1차] 제품 디자인 팀은 디자인 단계에서 오류 상태·로직 흐름·시스템 상태를 Claude로 정리해 둔다. 엣지 케이스를 개발 전에 찾기 위해서다. (S3)
  - 실천: 텍스트 흐름(정상 경로 + 실패·빈 상태)을 먼저 쓰고 화면은 그 다음에.
- **Colin Matthews, Lenny's Newsletter (2025-01-07, 2025-06-10)** [1차] PM용 AI 프로토타이핑 가이드다. 매번 처음부터 만들지 말고 '기준 프로토타입(baseline)'을 하나 두고 변형을 갈래(fork)로 만든다. (S4)
- **v0 / Figma Make / Lovable 비교 (2025–2026)** [2차] Figma Make는 Figma에서 이미 작업하는 디자이너용이고, v0는 React+Tailwind 코드를 낸다. 1인 코드 중심이라면 v0가 이 스택에 가깝다. 다만 이미 Claude Code를 쓰고 있으면 도구를 하나 더 쓸 이유는 약하다. (S5, S6)
- **정리 (조사 종합)**
  - 산출물 순서: ① 텍스트 사용자 흐름(Mermaid flowchart 하나면 충분: 진입 → 오늘 카드 → 장면 → 선택 → 피드백 → 결과·다음 날) → ② 대표 장면 1개의 '대본형 스토리보드'(컷별 배경·캐릭터·표정·대사·선택지·음성) → ③ 클릭 가능한 HTML 프로토타입 1개(Claude artifact / Claude Design).
  - 상세도: 스토리보드는 전체 앱이 아니라 핵심 루프 1회분(장면 1개, 선택 2~3번)만 쓴다. 나머지 화면(설정·결제)은 흐름도의 박스로만 둔다.
  - FigJam·Figma 화면 설계는 디자이너 협업용이다. 1인이라면 Mermaid + HTML 프로토타입으로 충분하다(판단).

## 2. 디자인: 디자인 시스템 먼저인가, 화면 먼저인가

- **Google Labs, DESIGN.md 명세 (alpha, 2025–2026)** [1차] YAML 앞부분에 토큰(colors, typography, rounded, spacing, motion, components)을 두고, 본문 산문에 이유를 쓴다. 권장 절 순서는 Overview → Colors → Typography → Layout → Elevation → Shapes → Motion → Voice → Components → Do's/Don'ts. CLI(`@google/design.md`)로 lint·diff를 돌리고 Tailwind·DTCG로 내보낸다. 화면 단위 지침은 정의하지 않는다. (S7, S8)
  - "The tokens are the normative values; the prose provides context for how to apply them." (S7)
  - 실천: 이미 있는 DESIGN.md를 이 형식에 맞추면 Tailwind 테마로 자동 변환할 수 있다. 화면은 따로 만들어야 한다.
- **Anthropic, Improving frontend design through Skills (2025-11-12)** [1차] 모델은 지시가 없으면 무난한 평균('AI slop')으로 수렴한다. 처방은 이렇다. 흔한 폰트(Inter·Roboto) 피하기, CSS 변수로 묶은 단일 팔레트에 지배색+강한 강조색, 움직임은 페이지 진입 한 번에 집중, 배경에 층과 깊이. 금지 목록을 줘도 다른 흔한 선택(Space Grotesk)으로 옮겨 가는 한계도 인정한다. (S9)
  - "Dominant colors with sharp accents outperform timid, evenly-distributed palettes." (S9)
- **디자인 시스템 우선 주장 (2025–2026 실무 글)** [2차] 복잡한 Figma 프레임을 에이전트에 주는 것보다 코드로 된 디자인 시스템을 먼저 세우고, 화면은 그 컴포넌트만 써서 조립하게 하라는 의견이 주류다. 토큰 파일은 lint 규칙과 에이전트 설정으로 강제해야 지켜진다. 반대로 DESIGN.md + Stitch만으로는 재사용 컴포넌트가 생기지 않는다는 지적도 있다. 다만 상당수가 도구 회사 글이다. (S10)
- **Figma, Code Connect in MCP (Tom Weightman, 2026-08-05)** [1차] Code Connect 없이도 MCP는 화면과 비슷한 React를 낸다. 연결하면 실제 컴포넌트 import와 props를 쓴다. 내부 평가(27건, Claude Sonnet 4.5·Opus 4.7)에서 작업 시간 중앙값이 19.6% 줄었다. 효과는 연결된 컴포넌트 비율에 비례한다. (S11)
  - 1인에게 함의: Figma 파일이 원본이 아니면 Code Connect를 걸 대상이 없다. 코드가 원본인 상황에서는 생략한다(판단).
- **Storybook MCP (10.3+, 2025-12~2026)** [1차] 에이전트가 컴포넌트 문서를 읽고 스토리를 만들고 테스트까지 돌린다. React 전용 preview이고 API는 바뀔 수 있다. (S12)
  - 실천: 컴포넌트가 10개를 넘기 전에는 스티커 시트 HTML(이미 있음)이나 `/dev/components` 페이지로 충분하다. Storybook은 컴포넌트가 늘고 회귀가 생길 때 들인다(판단).
- **정리**
  - 순서: 토큰·핵심 컴포넌트(장면 프레임, 대사 상자, 선택지 버튼, 이름표)를 먼저 코드로 만든다 → 화면은 그것만 조립 → 화면에서 필요한 새 컴포넌트가 나오면 시스템에 올린다. 시스템 '완성'을 기다리지는 않는다. 프로토타입 검증에 필요한 최소 컴포넌트만 둔다.
  - VN은 화면 종류가 적고 '장면 템플릿 1개'가 대부분이다. 그래서 화면 먼저 1개(장면)를 프로토타입으로 확정한 뒤 그 안의 부품을 시스템으로 굳히는 편이 빠르다.

## 3. 비주얼 노벨·대화형 게임의 방식

- **Ren'Py `Placeholder` (공식 문서)** [1차] 캐릭터와 배경 자리표시 이미지를 엔진이 기본으로 준다. 그림 없이 장면 흐름부터 돌려 보게 하는 설계다. (S13)
  - "This displayable can be used to display a placeholder character or background." (S13)
- **inkle, ink / inkjs** [1차] 작가 중심의 분기 대본 언어다. JSON으로 컴파일되고, inkjs는 브라우저와 Node에서 의존성 없이 돈다(TypeScript 선언 포함). 그래픽은 없으므로 화면은 직접 만든다. Yarn Spinner의 JS 런타임은 커뮤니티 초기 단계(yarn-spinner-runner-ts 0.1.x)다. (S14, S15)
  - 실천: 대본을 코드와 분리된 텍스트(ink 또는 자체 YAML/JSON)로 먼저 쓰고 재생기로 돌린다. 그러면 그림·UI 없이 '읽히는가'부터 시험할 수 있다.
- **Robot Resources VN devblog (itch.io, 2025-11-17)** [1차] 주 대본을 먼저 끝내고 프로그래밍·아트·Ren'Py 기능으로 넘어갔다. 마지막 시퀀스는 스토리보드로 그렸다. (S16)
- **Of Sense and Soul devlog (Forsythia, 2024 추정)** [1차] 스토리보드 없이 엔진에서 바로 컷을 짰다. 근접 컷은 내면·설득, 전경 컷은 낯섦, 빠른 패닝은 티키타카에 쓴다. 표정은 캐릭터당 36장(시선·눈꺼풀·눈썹·입·홍조)으로 나눠 대사 중간에도 바꾼다. 자동 입 모양 애니메이션을 붙이자 원래 그림의 문제가 드러났다. (S17)
- **표정·스프라이트 사양 (2025 실무 글)** [2차] 그림을 그리기 전에 실루엣·팔레트·렌더링 스타일·표정 목록을 고정한다. 발주량은 표정 수 × 의상 수로 계산한다(예: 표정 6 × 의상 2 = 12장). 표정을 나중에 추가하면 시트를 다시 그려야 한다. (S18)
- **AI 그림과 플레이어 반응 (PC Gamer 등, 2025–2026)** [2차] Steam의 AI 사용 표기 게임이 급증했다. 'AI 흔적'만으로 리뷰 반발이 나온 인디 사례와, 전량 AI 이미지 VN이 따로 지목된 사례가 있다. 팬 대상 캐릭터물에서는 사람 그림이 신뢰 신호가 된다. (S19)
- **정리**
  - 'greybox' 순서: 대본(텍스트) → 자리표시 그림 + 실제 UI 틀로 재생 → 표정 목록·컷 규칙 확정 → 그 사양으로 일러스트 발주.
  - 사람 일러스트레이터에게 돈을 쓰는 시점: ① 장면 템플릿(구도·캐릭터 크기·대사 상자 위치)이 테스트로 고정되고 ② 캐릭터별 표정 목록이 나온 뒤다. 그 전에는 실루엣·러프·AI 러프를 내부 시험용으로만 쓴다.

## 4. 초기 검증: 무엇을, 몇 명에게, 며칠 안에

- **Jakob Nielsen, NN/g (2000, 지금도 NN/g 기본 지침)** [1차] 한 라운드에 5명, 대신 여러 번 고쳐 가며 반복한다. 15명 예산이면 5명씩 3번이 낫다. 정량 연구는 20명 이상. (S20)
  - "testing no more than 5 users and running as many small tests as you can afford." (S20)
- **NN/g, Wizard of Oz (Paul·Rosala, 2024-04-19)** [1차] 사람이 몰래 시스템 역할을 해서 챗봇·추천처럼 비싼 기술을 만들기 전에 유용성·사용성을 본다. (S21)
  - "lowers investment risk into complex, costly technologies (such as generative AI)" (S21)
  - 실천: LLM 대화·채점 부분은 처음에 창업자가 실시간으로 답하거나 미리 쓴 대사로 흉내 낸다.
- **Fake door / Concierge (Amplitude, Learning Loop 등)** [2차] 가짜 문은 작동하지 않는 버튼·가격 표시로 클릭 의도를 잰다. 측정하는 것은 의도이지 만족이 아니다. 클릭 뒤에는 사실을 알린다. 컨시어지는 소수에게 사람이 직접 서비스한다. 보통 가짜 문(수요) → 프로토타입·컨시어지(가치) 순으로 쌓는다. (S22, S23)
- **Knapp·Zeratsky, *Click* (2025-04)·Design Sprint** [1차·2차] Foundation Sprint 2일로 방향을 잡고, 이어지는 Design Sprint 5일로 프로토타입을 만들어 고객 테스트까지 한다. 1주 안에 '만들기 전에 반응 보기'가 기준선이다. (S24)
- **정리: 이 상황의 속도감**
  - 1일차: 흐름도 + 장면 1개 대본. 2~3일차: HTML 프로토타입(자리표시 그림, TTS 또는 녹음 음성). 4~6일차: 대상자 5명 원격 진행(화면 공유, 소리 내어 생각하기, 1명당 30분). 병행: 랜딩 + 가격 표시 + 대기자 등록으로 가짜 문.
  - 질문: 대사 상자를 끝까지 읽는가, 선택지 앞에서 무엇을 망설이는가, 음성을 켜는가, 다음 날 카드를 원하는가.

## 출처
- S1 Anthropic, "Introducing Claude Design by Anthropic Labs", 2026-04-17. https://www.anthropic.com/news/claude-design-anthropic-labs
- S2 Nate Parrott (Anthropic), "How the product designer who built Claude Design uses it…", 2026-07-24. https://claude.com/blog/how-the-product-designer-who-built-claude-design-uses-it-to-explore-ideas-before-building-them
- S3 Anthropic, "How Anthropic teams use Claude Code". https://claude.com/blog/how-anthropic-teams-use-claude-code
- S4 Colin Matthews, Lenny's Newsletter, 2025-01-07 / 2025-06-10. https://www.lennysnewsletter.com/p/a-guide-to-ai-prototyping-for-product · https://www.lennysnewsletter.com/p/how-to-get-your-entire-team-prototyping
- S5 EPAM, "Best vibe coding tools: v0, Lovable, Bolt, Replit and Figma Make". https://www.epam.com/insights/ai/blogs/best-vibe-coding-tools-v0-lovable-bolt-replit-and-figma-make
- S6 mcp.directory, "Claude Design vs Stitch vs v0 vs Lovable vs Figma Make: A 2026 Comparison". https://mcp.directory/blog/claude-design-vs-stitch-vs-v0-vs-lovable-vs-figma-make-2026
- S7 Google Labs, DESIGN.md spec. https://github.com/google-labs-code/design.md/blob/main/docs/spec.md
- S8 the-decoder, Google's open-source DESIGN.md. https://the-decoder.com/googles-open-source-design-md-gives-ai-agents-a-prompt-ready-blueprint-for-brand-consistent-design/
- S9 Anthropic Applied AI, "Improving frontend design through Skills", 2025-11-12. https://claude.com/resources/articles/improving-frontend-design-through-skills
- S10 codecentric "From prompt to product"; dev.to "Your design system is the essential context…". https://www.codecentric.de/en/knowledge-hub/blog/from-prompt-to-product-why-the-design-step-matters · https://dev.to/davekurian/your-design-system-is-the-essential-context-ai-agents-need-to-produce-consistent-ui-3ebm
- S11 Tom Weightman (Figma), "The benefits of Code Connect in MCP", 2026-08-05. https://www.figma.com/blog/the-benefits-of-code-connect-in-mcp/
- S12 Storybook, MCP docs (10.3+). https://storybook.js.org/docs/ai/mcp/overview
- S13 Ren'Py docs, Displayables (Placeholder). https://www.renpy.org/doc/html/displayables.html
- S14 inkle, ink. https://inklestudios.com/ink/ · inkjs https://github.com/y-lohse/inkjs
- S15 yarn-spinner-runner-ts (npm). https://www.pkgstats.com/pkg:yarn-spinner-runner-ts
- S16 Edwin_at_work, "Robot Resources VN dev blog 3", itch.io, 2025-11-17. https://itch.io/blog/1116066/robot-resources-vn-dev-blog-3
- S17 Forsythia Productions, "Sprites, Camera, Action!". https://forsythiaproductions.itch.io/of-sense-and-soul/devlog/480454/sprites-camera-action-vn-cinematography-in-of-sense-and-soul
- S18 bookwriter.vip, VN character sheet (업체 글). https://www.bookwriter.vip/vn-character-sheet-designer
- S19 PC Gamer, Steam Week in Review (AI disclosures). https://pcgamer.com/gaming-industry/steam-week-in-review-more-than-300-games-released-on-steam-last-week-and-120-of-them-had-ai-disclosures/
- S20 Jakob Nielsen, "Why You Only Need to Test with 5 Users", NN/g, 2000. https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/
- S21 Sara Paul·Maria Rosala, "The Wizard of Oz Method in UX", NN/g, 2024-04-19. https://www.nngroup.com/articles/wizard-of-oz/
- S22 Amplitude, Fake door testing. https://amplitude.com/explore/experiment/fake-door-testing
- S23 Learning Loop, Concierge. https://learningloop.io/plays/concierge
- S24 Lenny's Newsletter, "Introducing the Foundation Sprint" (Knapp·Zeratsky, *Click*, 2025). https://www.lennysnewsletter.com/p/introducing-the-foundation-sprint
