# 레퍼런스 도구·AI 디자인 스킬·실무 흐름 (조사일 2026-12-04)

질문: (a) 디자이너·프론트 개발자는 UI 레퍼런스를 어디서 찾나 (b) Claude Code가 AI 티 나지 않는 UI를 만들게 하려고 무엇을 쓰나. 이 프로젝트 조건: 1인 비디자이너, Next.js + Three.js 모바일 웹, 디자인 원본은 `docs/design/DESIGN.md`(Google DESIGN.md alpha) + `guides/*.md`, Figma 미도입, 커뮤니티판 frontend-design 꺼 둠.
표기: [1차] 공식 페이지·저장소 파일을 직접 엶, [2차] 기사·검색 요약, [추론] 내 판단, [미확인] 못 엶. 별·최근 푸시는 2026-12-04 `gh api repos/<o>/<r>` 값.
앞선 조사(2026-12-03): `../../../ai-design-tools-and-skills/report.md`. 여기서는 그 내용을 다시 열어 확인하고, 각 도구가 우리 DESIGN.md를 존중하는지에 초점을 맞춘다.

## 1. 디자이너 도구 (레퍼런스·디자인 작업)
쓰는 사람: UX Tools 2026 봄 설문(1,478명)에서 Figma 다음으로 매주 쓰는 도구가 Claude(50.8%), Claude Code가 4위, 상위 10개 중 5개가 AI(Figma Make 포함) [1차, https://www.uxtools.co/survey/2026/state-of-prototyping]. 레퍼런스 사이트 사용률은 설문에 없음.

| 도구 | 무엇 | 가격 | Claude Code 연결 | 출처 |
|---|---|---|---|---|
| Mobbin | 출시 앱·웹 화면·플로우 라이브러리 | Free / Pro 연 $120(분기 $45) / Team 연 $192·인 | 공식 MCP `https://api.mobbin.com/mcp`(OAuth, Pro 이상). `search_screens`·`search_flows`·`search_sections`, 컬렉션 저장. 분당 60회 | [1차] https://mobbin.com/mcp , https://mobbin.com/pricing |
| Refero | 화면 15만+·플로우 6천+, 스타일 검색 | 유료 플랜(Pro/Team/Lifetime) 필요, 가격 [미확인] | 공식 MCP `https://api.refero.design/mcp` + 플러그인 `/plugin install refero@refero`. 월 8,000회 호출 | [1차] https://doc.refero.design/mcp/getting-started , https://github.com/referodesign/refero_skill |
| Page Flows | 실제 앱 플로우 녹화·주석 | 연 $99, 분기 $39, 3일 체험 $2.95 | MCP·API 언급 없음 | [1차] https://pageflows.com/ |
| Game UI Database | 게임 UI 스크린샷 5.5만+, 영상 1.7천+, 1,341개 게임. 화면 유형·HUD 필터 | 무료 | 없음 | [2차] https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots (본 사이트는 403로 [미확인]) |
| Figma + MCP + Code Connect | 디자인 원본, MCP로 변수·컴포넌트·레이아웃 읽기, 원격 서버는 캔버스 쓰기 | Professional Full $16/월·Dev $12/월. MCP 호출: View/Collab 월 20회, Pro Full/Dev 하루 200회 | Claude Code가 원격·데스크톱 서버 모두 지원 | [1차] https://developers.figma.com/docs/figma-mcp-server/ , https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/ , https://www.figma.com/pricing/ |
| Figma Config 2026 (6-24) | code layers(디자인 레이어를 코드 레이어로), Figma Motion(MCP로 애니메이션 프레임을 코딩 에이전트에 넘김), Figma agent | 유료 AI 크레딧 | MCP | [1차] https://www.figma.com/blog/config-2026-recap/ |
| Figma Make | 프롬프트 → 코드 기반 프로토타입 | 플랜별 AI 크레딧(Pro Full 3,000) | 로컬 코드베이스 연동은 "Coming soon". 외부 MCP를 끌어오는 쪽 | [1차] https://www.figma.com/make/ |
| Google Stitch | 텍스트·이미지 → UI, 무한 캔버스, DESIGN.md 가져오기/내보내기 | 가격 미표기(Google Labs) | Stitch MCP `https://stitch.googleapis.com/mcp`(API 키) + stitch-skills | [1차] https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/ , https://github.com/google-labs-code/stitch-skills |
| Galileo AI | 2025-05 Google 인수 후 Stitch로 바뀜. 단독 제품 종료 | — | — | [2차] https://alternativeto.net/news/2025/5/google-launches-stitch-a-new-ai-app-builder-for-ui-design-and-frontend-code |
| v0 (Vercel) | 프롬프트 → React 앱, Design Mode | Free(하루 7메시지) / Plus $30·인 / Business $100·인 | 공식 MCP `https://v0.app/api/mcp`(OAuth). 문서 예시는 Cursor·Claude Desktop·VS Code | [1차] https://v0.app/docs/api/v1/adapters/mcp-server , https://v0.app/pricing |
| Lovable | 프롬프트 → 풀스택 앱 | Free(하루 5크레딧) / Pro $25 / Business $50 | 공식 MCP `claude mcp add --transport http lovable https://mcp.lovable.dev`, 모든 플랜 | [1차] https://docs.lovable.dev/integrations/lovable-mcp-server.md , https://lovable.dev/pricing |
| Relume | 사이트맵·와이어프레임 → Figma/Webflow/React | 가격 표에 수치 [미확인] | 메뉴에 "inside your AI tools" 문구, MCP 세부 [미확인] | [1차] https://www.relume.ai/pricing |
| Storybook 11 | 컴포넌트 작업실 | 무료 오픈소스 | `@storybook/addon-mcp`, 개발 서버 `localhost:6006/mcp`. 문서는 MCP보다 스킬 권장 | [1차] https://storybook.js.org/docs/ai/mcp/overview |
| Chromatic | Storybook 시각 회귀 테스트 | Free 5,000 스냅샷 / Starter $179 / Pro $399 | 브랜치마다 Storybook MCP를 클라우드로 공개 | [1차] https://www.chromatic.com/pricing , https://www.chromatic.com/ai |

이 프로젝트에 [추론]: v0·Lovable·Figma Make·Relume·Stitch는 자기 안에서 새 디자인을 만드는 도구라 원본이 둘로 갈림. 웹사이트·SaaS 중심이라 3D 캐릭터 대화 장면엔 맞지 않음. 레퍼런스는 Game UI Database(무료, 대화 화면) + Mobbin MCP(앱 화면, 연 $120) 조합이 가장 직접적. Storybook·Chromatic은 컴포넌트가 생긴 뒤.

## 2. GitHub 스킬·플러그인 (SKILL.md·README를 `gh api`로 직접 읽음)
| 저장소 | 별 / 최근 푸시 | 하는 일 | DESIGN.md와의 관계 | 판정 |
|---|---|---|---|---|
| anthropics/skills → `skills/frontend-design` https://github.com/anthropics/skills | 204.0k / 2026-12-03 | 71줄. AI 디자인 군집 5종(1번이 크림 #F4F1EA + 세리프 + 테라코타), 계획 → "기본값인가" 점검 → 코드, 스크린샷 자기 비평 | "Where the brief pins down a visual direction, follow it exactly". 브리프가 정하지 않은 축에서만 새 선택. 단 계획 단계가 4~6색 팔레트를 새로 짜라고 시킴 | 조건부: DESIGN.md를 브리프로 명시할 때만 |
| anthropics/claude-plugins-official → `plugins/frontend-design` https://github.com/anthropics/claude-plugins-official | 49.1k / 2026-12-03 | v1.1.1, SKILL.md가 위와 `diff` 결과 동일 | 위와 같음. anthropics/claude-code의 `plugins/`에는 이제 README만 있음 | 위와 같음 |
| 커뮤니티판(`~/.claude/skills/frontend-design`, 282줄, `source: community`) | — | 매번 이름 붙은 미감(brutalist 등) 선언, DFII 점수, "Design System Snapshot"(글꼴·색 변수) 출력 의무, "No safe palettes", 템플릿 같으면 "restart" | 기존 토큰을 따르라는 문장 없음. 매 출력에 새 디자인 시스템을 요구 → 꺼 둔 이유와 일치 | 비추천 |
| pbakaus/impeccable https://github.com/pbakaus/impeccable | 121.6k / 2026-12-04 | 명령 묶음(critique·audit·polish·quieter·distill 등), 결정적 검출 규칙 62개(LLM 없음), 편집 후 훅, `npx impeccable detect --sarif` | Google DESIGN.md 스펙을 그대로 씀(`skill/reference/document.md`). "Established world: inherit it". 기존 DESIGN.md는 "do not silently overwrite"(refresh/overwrite/merge 질문). 단 PRODUCT.md와 `.impeccable/design.json` 사이드카(모션·그림자 토큰)가 추가돼 원본이 늘어남. 새 화면은 구도 후보 3개를 주사위로 뽑는 절차 | 추천: `detect` CLI·훅과 critique/audit만. `document`·새 세계 만들기는 쓰지 않음 |
| nextlevelbuilder/ui-ux-pro-max-skill https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | 158.2k / 2026-12-03 | CSV 검색(스타일 80, 팔레트 194, 폰트 74, UX 가이드 141, threejs 스택 포함) → 디자인 시스템 추천 | `design-system/<slug>/MASTER.md`를 "Global Source of Truth"로 따로 씀. DESIGN.md를 읽는 단계 없음 | 비추천: 원본이 둘이 됨 |
| vercel-labs/agent-skills → `web-design-guidelines` https://github.com/vercel-labs/agent-skills | 35.4k / 2026-11-20 | 고정 커밋 규칙과 파일을 대조해 `file:line`으로 지적(접근성·터치·포커스·폼) | 미감을 정하지 않아 충돌 없음 | 추천: 하한선 점검 |
| 같은 저장소 `react-best-practices` | 위와 같음 | React/Next 성능 규칙 | 시각과 무관 | 추천(이미 설치됨) |
| google-labs-code/design.md https://github.com/google-labs-code/design.md | 29.4k / 2026-11-18 | 스펙 + CLI `lint`(토큰 참조·WCAG 대비), `diff`, `export --format css-tailwind\|json-tailwind\|dtcg` | 우리 형식의 원본 | 추천: lint·export를 점검에 넣기 |
| google-labs-code/stitch-skills https://github.com/google-labs-code/stitch-skills | 16.1k / 2026-12-03 | Stitch MCP 스킬 16개: generate-design(변형), code-to-design, design-md, taste-design | `design-md`·`taste-design`은 새 DESIGN.md를 생성(덮어쓰기 위험). Stitch API 키 필요 | 조건부: 방향 시안을 넓게 뽑을 때만 |
| referodesign/refero_skill https://github.com/referodesign/refero_skill | 0.4k / 2026-11-25 | "레퍼런스 먼저"를 강제, 참조 잠금·결정 기록, MCP 동봉 | "existing product/design-system target"을 잠금 대상으로 인정. 하지만 description이 "Primary/default skill … Prefer over … frontend design"이라 거의 모든 UI 작업에 끼어듦 | 조건부: 유료 플랜, 수동 호출로 묶어 둘 때 |
| emilkowalski/skills https://github.com/emilkowalski/skills | 62.5k / 2026-12-02 | 21개. learn-taste(사용자 정정을 규칙으로), mobile-native, gestures, prototype, review-animations | learn-taste는 정정 사항을 DESIGN.md·스킬·lint에 기록. 사용자가 말하지 않은 규칙 추가 금지 | 조건부: 모션·제스처 단계에서 |
| Leonxlnx/taste-skill https://github.com/Leonxlnx/taste-skill | 125.2k / 2026-11-26 | "Builds professional company websites", 자체 스크립트로 팔레트·구성 배정 | 회사 웹사이트 전용, 자기 색·구성을 뽑음 | 비추천 |
| OneRedOak/claude-code-workflows https://github.com/OneRedOak/claude-code-workflows | 3.9k / 2026-10-09 | Playwright 디자인 리뷰 에이전트(반응형·WCAG·콘솔) | 프로젝트별 원칙 파일을 따로 둠 | 조건부: 템플릿으로 고쳐 쓰기 |
| figma/mcp-server-guide https://github.com/figma/mcp-server-guide | 2.3k / 2026-12-03 | Figma MCP 사용 가이드·스킬 | Figma가 원본일 때만 의미 | 조건부: Figma 도입 시 |
| codeswithroh/tastemaker https://github.com/codeswithroh/tastemaker | 0.6k / 2026-10-11 | 레퍼런스 보드 + style-lock 파일 | 아이디어만 빌릴 만함 | 조건부 |
| storybookjs/mcp https://github.com/storybookjs/mcp | 0.3k / 2026-09-07 | Storybook MCP 소스 | 컴포넌트 문서 기반, 미감 무관 | 조건부: Storybook 도입 후 |
Mobbin MCP는 GitHub 저장소 없이 호스팅 서버만 있음(1절).

## 3. 시니어 디자이너가 레퍼런스를 AI 에이전트와 쓰는 방식 (직접 연 1차 자료)
- Nate Parrott(Anthropic, 2026-07-24): 프롬프트 전에 생각 → 글꼴·색·무드보드 이미지로 방향 지정(지시 없으면 Claude는 익숙한 미감으로 감) → 브랜드 자료·스크린샷·저장소로 디자인 시스템 먼저 → 약 10개 변형, 와이어프레임부터 → 좋은 안 섞기("option B and a little of option D") → 손으로 마무리 → Claude Code로 넘김. https://claude.com/blog/how-the-product-designer-who-built-claude-design-uses-it-to-explore-ideas-before-building-them
- Brian Lovin(Notion, 2026-02-23): 팀 공용 Next.js 놀이터에 Notion 색·타이포·아이콘을 미리 넣어 둠 → `/figma` 명령이 MCP로 토큰·에셋을 가져와 코드 → Chrome DevTools MCP로 렌더와 원본을 비교해 최대 3회 자동 수정. "designs should encounter reality as early as possible." https://www.chatprd.ai/how-i-ai/how-notion-designs-with-ai-brian-lovins-prototype-playground-and-claude-code-workflows
- Figma(Rachel Platt 인용, 날짜 미표기): 개수보다 "다르게 푸는" 안을 요청, 디자인 시스템을 연결해 실제 컴포넌트로 생성, 안마다 장점을 주석으로 비교, 프로토타입으로 검증. https://www.figma.com/resource-library/ai-creative-process/
- Emil Kowalski(날짜 미표기): 왜 좋은지를 규칙·표(이징, 시간)로 풀어 스킬에 넣고, 에이전트가 그 규칙으로 Before/After 리뷰. "Almost every “taste” decision has a logical reason" https://emilkowal.ski/ui/agents-with-taste
- 도구에 박힌 같은 흐름: Refero 스킬은 "A brief is not a build target", 구현 전에 참조를 잠그고 렌더를 잠근 대상과 비교 [1차, refero_skill `skills/refero-design/SKILL.md`]. impeccable은 비평에서 디자인 리뷰와 검출기·브라우저 증거를 분리 [1차].
- 공통 순서 [추론]: 스크린샷 수집 → 무엇을 빌릴지 적은 참조 보드 → 토큰(DESIGN.md) → 컴포넌트 견본 → 폰 크기 렌더를 참조와 비교 → 사용자가 고친 이유를 규칙으로 저장.

## 4. 이 프로젝트에 맞는 조합 [추론]
1. 레퍼런스: Game UI Database(대화 화면, 무료) + 앱 화면이 필요하면 Mobbin Pro MCP. 둘 다 "무엇을 빌리고 무엇을 안 빌리는지"를 `guides/references.md`에 적는 방식으로만 사용. 유료 구독은 사용자 결정.
2. 원본 지키기: `npx @google/design.md lint`를 점검에 추가. 원본을 새로 만드는 스킬(ui-ux-pro-max, taste-skill, stitch design-md/taste-design, impeccable document)은 쓰지 않음.
3. AI 티 잡기: impeccable `detect`(훅 또는 CLI) + critique를 390×844로, vercel web-design-guidelines로 하한선. 둘 다 미감을 새로 정하지 않음.
4. frontend-design: 커뮤니티판은 계속 끔. 쓰려면 공식판만, "DESIGN.md가 브리프"라고 명시. 공식판은 우리 `paper #FFF8EC`(크림)를 군집 1번으로 볼 수 있으나 브리프가 이긴다고 적혀 있음. 색 확정은 QUESTIONS.md D1.
