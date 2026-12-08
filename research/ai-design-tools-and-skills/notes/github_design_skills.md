# GitHub 디자인 스킬·플러그인·에이전트 조사 (2026-12-03)

목적: Claude Code가 만드는 "늘 같은 디자인"(크림 배경, 두꺼운 테두리, 오프셋 그림자, 둥근 카드, 노란 CTA)과 집중이 안 되는 장면 UX를 고칠 도구 찾기.
표기: [1차] = `gh api`로 저장소 파일을 직접 읽음. [2차] = 블로그·리뷰. 별·최근 푸시는 2026-12-03 `gh api repos/...` 값.

## 한눈에 보기

| 저장소 | 별 | 최근 푸시 | 성격 | 반-제네릭 장치 |
|---|---|---|---|---|
| pbakaus/impeccable | 120.9k | 2026-12-02 | 명령 24개 + 결정적 검출기 + 훅 | 금지 목록, 검출 규칙 62개, 2-에이전트 비평, 브라우저 변형 |
| Leonxlnx/taste-skill | 124.6k | 2026-11-26 | 랜딩/회사 웹사이트 빌더 | 하우스 룰, Stop 훅 게이트, 실사진 강제 |
| nextlevelbuilder/ui-ux-pro-max-skill | 157.5k | 2026-12-02 | CSV 검색형 디자인 DB | 제품 유형별 스타일·팔레트 추천 |
| emilkowalski/skills | 62.1k | 2026-12-02 | 모션·디자인 엔지니어링 21개 | Before/After 리뷰 표, 변형 스위처, 취향 학습 |
| anthropics/skills (frontend-design 외) | 203.6k | 2026-12-01 | 공식 스킬 | AI 디자인 군집 5종 명시, 2단계 계획·자기점검 |
| vercel-labs/agent-skills (web-design-guidelines) | 35.4k | 2026-11-20 | 규칙 대조 리뷰 | `file:line` 지적 |
| vercel-labs/web-interface-guidelines | 1.3k | 2026-10-05 | 규칙 원문 | 상호작용·접근성 세부 |
| OneRedOak/claude-code-workflows | 3.9k | 2026-10-09 (design-review 폴더는 2025-08-19) | Playwright 디자인 리뷰 에이전트 | 7단계 라이브 점검, 스크린샷 근거 |
| figma/mcp-server-guide | 2.3k | 2026-12-02 | Figma MCP + 스킬 | 변수·Code Connect로 추측 제거 |
| google-labs-code/design.md | 29.3k | 2026-11-18 | DESIGN.md 형식 + lint | 토큰 참조·대비 검사 |
| google-labs-code/stitch-skills | 15.6k | 2026-12-01 | Stitch MCP 스킬 | `generate_variants`, taste-design |
| codeswithroh/tastemaker | 0.6k | 2026-10-11 | 레퍼런스 보드 + 스타일 락 | 실제 레퍼런스 이미지에 고정 |
| raunofreiberg/interfaces | 2.0k | 2023-09-07 | 체크리스트 | 정체(사실상 vercel 가이드로 이어짐) |

비주얼 노벨·게임 UI 전용 스킬: `gh search repos`로 "visual novel ui skill", "game ui skill claude" 검색 결과 0건. 직접 만들어야 하는 영역.

## 1. pbakaus/impeccable [1차] https://github.com/pbakaus/impeccable
- 구성: `/impeccable <명령> <대상>`. Build(shape·init·document·extract), Evaluate(critique·audit), Refine(polish·bolder·quieter·distill·harden·onboard), Enhance(animate·colorize·typeset·layout·delight·overdrive), Fix(clarify·adapt·optimize), Iterate(live·generate).
- 입력: `PRODUCT.md`(init이 질문해서 작성), `DESIGN.md`, 대상 파일·URL. 웹은 `impeccable shot`으로 렌더를 보고 검증.
- 모드 구분: Persuade / Operate / Read / Experience. 장면 화면은 "Experience"("the interface recedes")에 가까움.
- 반-제네릭: `reference/craft-floor.md`의 Refuse 목록에 사용자의 불만이 그대로 있음. "Hard offset shadows (`box-shadow: 4px 4px 0`) outside a world that is actually neobrutalist." 같은 카드 반복, 중첩 카드, 아이브로 라벨, 그라데이션 텍스트, 이모지 아이콘, 카테고리로 정한 라이트/다크도 금지.
- 검출기: README "62 deterministic rules … No LLM, no API key." 편집 후 자동 실행되는 훅, CLI(`npx impeccable detect <dir|url>`, `--json`, `--sarif`), 크롬 확장.
- critique: 디자인 리뷰(A)와 검출기·브라우저 증거(B)를 서로 못 보는 하위 에이전트 둘로 돌리고 합침. 폰 뷰포트 390x844 명시. 단일 컨텍스트로 돌면 "DEGRADED" 배너를 의무로 붙임.
- 변형: `live`는 개발 서버 위 오버레이에서 요소를 골라 변형을 바꿔 끼우고, 채택하면 소스에 기록. `generate [n]`은 고르기 없이 변형 n개.
- 단점: 런처 바이너리 다운로드, PRODUCT.md·사이드카·설정 등 상태 파일이 늘어남. 리뷰 글도 "more machinery"를 단점으로 꼽음[2차]. README 스스로 기존 화면 다듬기에 가장 강하다고 함. 우리 DESIGN.md(Google 형식)와 impeccable `document`가 쓰는 DESIGN.md 형식이 호환되는지는 확인 못 함(추정 금지, 설치 전 `doctor`로 확인 필요).

## 2. anthropics/skills → frontend-design 등 [1차] https://github.com/anthropics/skills
- `skills/frontend-design/SKILL.md`(최근 수정 2026-09-03): AI 디자인 군집 5종을 명시. 1번이 "a warm cream background (near #F4F1EA)", 4번이 같은 반경·같은 회색 그림자의 "SaaS-card kit".
- 과정: 색 4~6개·서체·레이아웃(ASCII 와이어프레임)·원칙으로 계획 → "비슷한 프롬프트면 나도 여기로 가나?" 점검 → 그 뒤에 코드. 스크린샷 자기비평, "액세서리 하나 빼기".
- 같은 저장소의 canvas-design(정적 아트), theme-factory(정해진 테마 적용), webapp-testing(Playwright 스크립트 테스트)은 디자인 판단 도구가 아님.
- anthropics/claude-code의 `plugins/`는 지금 README만 있고, frontend-design 플러그인은 공식 마켓플레이스로 옮겨짐.
- 로컬 확인: `~/.claude/skills/frontend-design/SKILL.md`(282줄, `source: community`, "designer-engineer, not a layout generator")와 공식 플러그인 v1.1.1(71줄)이 **같은 이름으로 둘 다 설치**됨. 커뮤니티판에는 크림·오프셋 경고가 없음. 어느 쪽이 불리는지에 따라 결과가 달라질 수 있음. 리뷰 글도 "두 버전 유통"을 단점으로 지적[2차].

## 3. nextlevelbuilder/ui-ux-pro-max-skill [1차]
- `scripts/search.py "<제품> <업종> <키워드>" --design-system`이 CSV(스타일 80, 팔레트 194, 폰트 페어 74, UX 가이드 141, 스택 23)에서 골라 `design-system/<slug>/MASTER.md`로 저장.
- 반-제네릭은 "제품 유형에 맞는 스타일 고르기" 방식. 이모지 아이콘·hover 의존 등 금지 표는 있으나 시각적 클리셰 목록은 약함.
- 단점[2차]: 키워드 매칭이 엉뚱한 팔레트를 준 사례, 렌더 검증 없이 텍스트 추천만, 토큰 소모 큼(하루 한도 15~22%). 이미 DESIGN.md가 있는 이 프로젝트에선 중복.

## 4. emilkowalski/skills [1차] https://github.com/emilkowalski/skills
- 21개. 관련 높은 것: `emil-design-eng`(리뷰를 Before/After/Why 표로 강제), `prototype`(여러 버전을 스위처로 비교), `mobile-native`(100vh, 탭 하이라이트, 안전 영역), `gestures`(스와이프·시트 1:1 추적), `break-ui`(최악 데이터로 깨기), `review-animations`, `remove-animations`.
- `learn-taste`: 세션 중 사용자의 정정(명시적 지적, 직접 고친 값, 되돌리기)을 모아 이유와 함께 DESIGN.md·프로젝트 스킬·lint로 기록. 원칙 "A check beats a sentence." 사용자가 말하지 않은 규칙은 추가 금지.
- 단점: 레이아웃·색 방향은 약하고 모션·상호작용 중심.

## 5. Vercel [1차]
- `vercel-labs/agent-skills/skills/web-design-guidelines`: 고정 커밋의 `command.md` 규칙과 파일을 대조해 `file:line`으로 지적. 포커스, 44px 터치 타깃, 입력 16px, `touch-action`, 로딩 상태 등.
- 미적 방향은 다루지 않음. 접근성·상호작용 하한선 점검용. (react-best-practices는 성능용, 로컬에 이미 있음)
- rauno `interfaces`는 2023-09 이후 멈춤.

## 6. OneRedOak/claude-code-workflows → design-review [1차]
- `design-review-agent.md`: Playwright MCP로 0~7단계(흐름, 1440/768/375 반응형, 시각 폴리시, WCAG, 견고성, 코드 건강, 콘솔). 지적은 Blocker/High/Medium/Nit, "Problems Over Prescriptions", 스크린샷 근거.
- 기준은 별도 `design-principles-example.md`를 프로젝트에 두고 CLAUDE.md 스니펫으로 연결.
- 단점: 2025-08 이후 안 바뀜, 도구 이름이 옛 Playwright MCP 기준, 데스크톱 1440부터 시작, `model: sonnet` 고정. 템플릿으로 고쳐 쓰는 용도.

## 7. Figma 공식 [1차] https://github.com/figma/mcp-server-guide
- MCP 도구 `get_design_context`(선택 영역을 React+Tailwind로), `get_variable_defs`, 원격 서버는 캔버스 쓰기. 스킬은 이미 로컬에 있는 figma-use·generate-design·generate-library·code-connect 등과 동일 계열.
- README: Code Connect가 없으면 "the model is guessing." 즉 Figma가 원본일 때만 품질이 오름. Figma 안의 디자인이 제네릭하면 그대로 옮겨짐.

## 8. Google design.md / Stitch [1차]
- `design.md`: YAML 토큰 + 산문 근거 형식, `npx @google/design.md lint`가 깨진 토큰 참조와 WCAG 대비를 JSON으로 보고. 이미 쓰는 형식이므로 lint만 추가하면 됨.
- `stitch-skills`: Stitch MCP(API 키 필요). `generate-design`의 `generate_variants`(`creativeRange: "EXPLORE"`)로 다른 방향 시안 여러 개. `taste-design`은 금지 클리셰를 담은 DESIGN.md 생성(기본값 Creativity 9 등, 서체 화이트리스트가 고정돼 오히려 또 하나의 기본값이 될 위험).

## 9. 취향(taste) 계열 [1차]
- Leonxlnx/taste-skill 2.5.1: 회사·가게 웹사이트 전용("figma.com and x.ai are the bar"). Node 22+, 크롬, Stop 훅 게이트. 앱 장면 UI에는 맞지 않음. 토큰 소모가 셋 중 가장 크다는 리뷰[2차].
- codeswithroh/tastemaker: `.tastemaker/reference-board.md`와 `style-lock.md`로 실제 레퍼런스 이미지와 결정을 고정. 아이디어(레퍼런스 보드 + 결정 로그)만 가져다 쓸 만함.

## 리뷰·평판 [2차]
- superdesign.dev 비교(2026-07-02, 경쟁사 글): ui-ux-pro-max는 렌더 없이 텍스트 추천, taste는 랜딩 전용, frontend-design은 짧고 "agent still designs blind". https://superdesign.dev/blog/design-skills-reviewed
- uxplanet 실측(Medium, 회원 글): ui-ux-pro-max 18~45분·일일 한도 15~22%, taste 약 30%. https://uxplanet.org/i-tested-3-claude-code-skills-for-web-design-which-one-is-best-521137220dc1
- claudeskills.info: impeccable은 기존 화면 다듬기에 강함. https://claudeskills.info/blog/frontend-design-vs-impeccable-vs-ui-ux-pro-max/

## 의견: 이 창업자에게 맞는 조합

문제의 뿌리는 두 가지. (1) 방향을 정할 레퍼런스가 없어 모델 기본값으로 수렴, (2) 렌더를 보고 고치는 루프가 없음. 스킬을 더 깔기보다 아래 3개를 한 흐름으로 묶는 것을 권함.

1. **레퍼런스 먼저(도구 아님, 습관)**: 모바일 비주얼 노벨·오토메 게임·웹툰 뷰어 장면 스크린샷 5~10장을 저장소에 두고, DESIGN.md에 "무엇을 빌리고 무엇을 안 빌리는지"를 적기(tastemaker의 reference-board 방식). 공식 frontend-design의 2단계 계획("비슷한 프롬프트면 같은 곳에 도착하나?")을 그 위에서 돌림. 로컬 frontend-design 중복(커뮤니티판 vs 공식)은 하나로 정리할지 사용자 확인 필요.
2. **impeccable을 주 도구로**: 기존 장면 화면에 `critique` → `distill`/`quieter`(장면 집중) → `polish`. 검출기 훅이 오프셋 그림자·카드 반복을 편집 때마다 잡음. 방향이 갈리면 `live`/`generate`로 변형 비교. 설치 전 DESIGN.md 형식 충돌 여부 확인.
3. **Playwright 스크린샷 루프(390x844 기준)**: impeccable critique의 B 평가가 이미 브라우저 증거를 쓰므로 별도 에이전트는 선택. 따로 둔다면 OneRedOak design-review를 템플릿으로 모바일 우선·장면 전용 점검(대사 가독성, 탭 영역, 시선이 한 곳에 모이는가)으로 고쳐 씀.
4. **(보조) emilkowalski `learn-taste` + `mobile-native`/`gestures`**: 세션 끝에 정정 사항을 DESIGN.md·lint로 굳히고, 탭으로 넘기기·시트 같은 장면 상호작용 품질을 맞춤.

Figma MCP는 Figma를 디자인 원본으로 쓰기로 정할 때만 추가(그 전엔 이득 적음). Stitch는 방향 시안을 넓게 뽑고 싶을 때 선택. ui-ux-pro-max·taste-skill은 이 제품(앱 장면 UI, 기존 DESIGN.md 있음)에는 겹치거나 방향이 맞지 않아 비추천.
