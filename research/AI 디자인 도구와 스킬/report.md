# AI로 디자인할 때 "Claude 스타일"을 피하고 몰입을 지키는 법

기준일 2026-12-03. 원자료: [디자이너 도구](notes/designer_tools.md), [GitHub 디자인 스킬](notes/github_design_skills.md).

## 왜 시안이 "Claude 스타일"이 됐나
- Anthropic 공식 frontend-design 스킬(v1.1.1)은 AI가 몰리는 기본 룩 첫째로 "크림 배경(#F4F1EA 근처) + 세리프 + 테라코타 포인트"를 적고, 이것을 선택이 아니라 기본값이라고 부른다. 우리 DESIGN.md의 크림 종이(#FFF8EC)가 여기에 해당한다.
- impeccable의 금지 목록에는 오프셋 그림자(`4px 4px 0`), 같은 모양 카드 반복, 중첩 카드가 있다. 우리 견본의 잉크 테두리 + 비낀 그림자 + 카드가 그대로 걸린다.
- 이 컴퓨터에는 frontend-design이 두 개 있다: 전역 `~/.claude/skills/frontend-design`(커뮤니티판, 282줄, 크림 경고 없음)과 공식 플러그인(71줄, 경고 있음). 지시가 없으면 Claude는 자기가 좋아하는 미감 중 하나를 고른다(Nate Parrott, Anthropic).

## 시니어 디자이너의 공통 순서
1. **레퍼런스 먼저**: Game UI Database(무료, 대사창 필터), Mobbin(연 $120, MCP), Refero(MCP + anti-slop 스킬), Savee·Cosmos 무드보드
2. **서로 크게 다른 방향 3~6개**: Claude Design, Google Stitch(variants), Variant, Figma Make. 비슷한 변주 여러 개는 한 안이다(Figma)
3. 하나 고르고 나머지에서 디테일 한두 개만
4. 색 4~6개·글꼴·시그니처 요소 하나로 토큰화. "대담함은 한 곳에만"(공식 스킬)
5. 코드로 만들고 폰 크기 스크린샷을 시안과 비교하며 고침

## GitHub 스킬 (실제 파일 확인)
| 스킬 | 하는 일 | 이 앱에 |
|---|---|---|
| anthropics frontend-design(공식) | 계획 → "흔한 기본값인가" 점검 → 코드 | 공식판으로 통일 |
| pbakaus/impeccable | critique·audit·distill·quieter·polish, 클리셰 검출 규칙 62개, 390×844 폰 화면 비평 | 주 도구 후보 |
| emilkowalski/skills | learn-taste(고친 이유를 규칙으로), prototype(변형 스위처), mobile-native·gestures | 보조 |
| Vercel web-design-guidelines | 접근성·상호작용 하한선 | 보조 |
| Figma MCP + Code Connect | Figma가 원본일 때만 효과 | Figma를 원본으로 정하면 |
| ui-ux-pro-max, taste-skill | 키워드 팔레트·웹사이트용, 토큰 소모 큼 | 비추천 |
비주얼노벨·게임 UI 전용 스킬은 없다.

## 대화 장면에서 집중을 지키는 원칙 (조사 기반 추론)
1. 캐릭터가 화면의 주인: 배경 + 캐릭터를 화면 가득, 카드·테두리·그림자는 대사창 하나로(Duolingo Video Call)
2. 한 번에 주요 행동 하나: 듣는 중엔 마이크나 선택지만(Speak 마이크 링, Duolingo Push-To-Talk)
3. 도움은 요청할 때만: 번역·힌트·교정은 탭해야 열림(Speak), 대화 기록은 끝난 뒤
4. 대사창은 장식보다 가독성: 대비로 구분, 화면 아래 15~20%(VN UI 가이드)
5. 피드백은 UI 대신 캐릭터 몸으로: 듣는 반응·생각하는 표정으로 응답 지연도 감춤(Duolingo Lily)

## 한계
Duolingo·Linear 디자인팀의 AI 작업 글, Talkie·Praktika·Character.AI 화면 해설은 못 찾음. 도구 가격은 공식 페이지 재확인 필요.
