# AI 티를 줄이는 스킬·공식 자료 (원자료 노트, 2026-12-05)

조사 에이전트가 직접 열거나 gh api로 확인. 별 수·push 날짜는 2026-12-05 기준.

| 이름 | 핵심 지시 | URL | 확인 | 강도 |
|---|---|---|---|---|
| Anthropic 블로그 "Improving frontend design through Skills" (2025-11-12) | 'distributional convergence'. 기본값 "Inter fonts, purple gradients on white backgrounds, and minimal animations". 처방으로 "Layer CSS gradients", "Dominant colors with sharp accents", "Vary between light and dark" (수치 근거 없음, 스크린샷 비교) | https://claude.com/blog/improving-frontend-design-through-skills | 열람 | 강 |
| Anthropic 쿡북 prompting_for_frontend_aesthetics (수정 2026-10-24) | 위 블로그의 약 400토큰 프롬프트. "You tend to converge toward generic, 'on distribution' outputs… 'AI slop'" | https://github.com/anthropics/claude-cookbooks/blob/main/coding/prompting_for_frontend_aesthetics.ipynb | gh api | 강 |
| 공식 frontend-design SKILL.md (skills 저장소 2026-09-03 #1713, 플러그인 v1.1.1 2026-10-26) | AI 군집 5개: ①크림+세리프+테라코타 ②"near-black background with a single bright… accent" ③신문형 ④"identical rounded cards, one border-radius on everything… gradient washes as decoration" ⑤"meta strings joined with middle dots", "tinted near-black (#0B0B0B, #111)". "Spend your boldness in one place", "remove one accessory". 계획 → 기본값 점검 → 코드. "Where the brief pins down a visual direction, follow it exactly" | https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md | gh api 전문 | 강 |
| Claude Design (Anthropic Labs) | 프롬프트로 시안·프로토타입. 코드·디자인 파일을 읽어 디자인 시스템을 만들고 Claude Code로 handoff. `/design-sync`·`/design`. AI 티 방지 장치 설명 없음. 출시일 2026-04-17은 기사로만 확인 | https://www.anthropic.com/news/claude-design-anthropic-labs , https://claude.com/blog/claude-design-stays-on-brand-for-daily-work , https://support.claude.com/en/articles/14604397 | 열람 | 강 |
| pbakaus/impeccable (122.0k, push 2026-12-04, cli 4.13.3, 이 저장소 4.13.2) | 명령 24개(bolder·quieter·distill·colorize·typeset·layout·animate·delight·overdrive / critique·audit / polish·harden·clarify·adapt·optimize·onboard / live·generate·shape·init·document·extract). 탐지 규칙 62개(slop 30 + quality 32). craft-floor Refuse: "Glass and blur as decoration", 이모지 아이콘, "Light or dark picked by category instead of the physical use scene". "A pinned brief or committed visual world overrides anything here except a ban". design-system-color/-font/-radius/-font-size가 DESIGN.md 밖 값을 drift로 잡음 | https://github.com/pbakaus/impeccable | gh api | 중 |
| JCarterJohnson/vibecoded-design-tells → unslop-ui (557, 2026-06-24) | Reddit 47개 서브레딧 320만 글 분석. 지적 비율: 다 똑같음 6.1%, shadcn/Tailwind 기본 2.5%, AI 보라 2.3%, 그라데이션 2.0%, 과한 애니메이션 1.1%, 둥근·알약 0.8%, 다크+네온 0.7%, 이모지 0.5%, Inter 0.4%, 글래스 0.2%. "does not impose a look" | https://github.com/JCarterJohnson/vibecoded-design-tells | gh api | 중 |
| Leonxlnx/taste-skill 2.5.1 (125.6k, 2026-12-04) | 회사 웹사이트용. "Violet or lavender in the page's own design: accent, ground, gradient, effect colour or tint" 금지. 자체 스크립트가 팔레트를 정함(원본 둘) | https://github.com/Leonxlnx/taste-skill | gh api | 중 |
| mobbin/skills (공식, 98, 2026-11-26) | redesign-screen: Mobbin 실제 앱 화면 근거로 한 화면 재디자인, "The redesign stays in your own design system". plain-writing | https://github.com/mobbin/skills | gh api | 중하 |
| shadcn-ui/ui skills/shadcn (2026-12-03) | "Use semantic colors… never raw values", DESIGN.md → shadcn 테마. CSS 변수가 두 번째 원본이 될 수 있음 | https://github.com/shadcn-ui/ui/tree/main/skills/shadcn | gh api | 중 |
| superdesigndev/superdesign-skill (1.1k, 2026-08-21) | 자체 캔버스(로그인)에서 변형 시안, `.superdesign/design-system.md`를 따로 둠(원본 둘) | https://github.com/superdesigndev/superdesign-skill | gh api | 중하 |

## 지금 시안(scene-ui.html)에 걸리는 것 (규칙 원문과 시안 코드를 손으로 대조, 탐지기 실행 안 함)
- 보라 기운 도는 거의 검정 + 밝은 노랑 하나: 중립색 8개 색상각 255~261°(공식 ②⑤, taste-skill)
- 같은 크기 카드 + 135° 두 색 그라데이션(공식 ④, impeccable, Reddit 그라데이션)
- "식당 사장님 · Cleared" 가운뎃점 메타 + 영어 상태어(공식 ⑤)
- DESIGN.md 밖 값: 반경 24·20·16·3px, 색 #BDB6CA·#CFC8DC·#3A3446, 글자 20·15·13px(impeccable design-system-*)
- 도형으로 그린 캐릭터·가게(impeccable shape-assembled-illustration)
- 모두 둥글고 반투명, 강조점 없음(공식 "one border-radius on everything", "Spend your boldness in one place")
- 장면 없는 목록 화면까지 어두움(impeccable "Light or dark picked by category")
- 해당 없음: Inter, 이모지 아이콘, 그라데이션 글자, 글로우, blur 글래스, 오프셋 그림자, 크림 바탕

## 근거 못 찾음
Claude Design 공식 출시일과 코드 동기화 방식, Refero·Mobbin 스킬의 DESIGN.md 읽기, 작은 anti-slop 저장소 내용, 게임·대화 장면 UI 전용 AI 티 목록
