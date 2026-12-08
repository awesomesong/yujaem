# AI 티 없는 디자인: 도구와 작업 방식 (2026-12-05)

원자료: [notes/skills_and_official.md](notes/skills_and_official.md)(스킬·공식 자료), [notes/designer_workflow.md](notes/designer_workflow.md)(디자이너 작업 방식·아트 디렉션·글꼴), [notes/tools_free.md](notes/tools_free.md)(Claude 밖 시안 도구·검사·무드보드), [notes/references_seoul.md](notes/references_seoul.md)(법적으로 쓸 수 있는 서울 장소 사진·화면 레퍼런스), [notes/directions.md](notes/directions.md)(사진에서 뽑은 방향 4개와 Stitch 입력 글, 사진 출처는 refs/CREDITS.md). 앞선 조사: `research/ai-design-tools-and-skills/`, `research/archive/human-character-chat-ui-references/`. 강도는 각 노트에. [추론]은 판단.

## 결론
- AI 티는 '모델이 가장 흔한 선택으로 몰리는 것'(Anthropic 공식: distributional convergence)이다. 금지 목록만으로는 다른 흔한 룩으로 옮겨 갈 뿐이고, 시니어 디자이너는 **실제 레퍼런스에서 방향을 뽑아 입력을 정한다**(Crespo "결과가 아니라 입력을 프롬프트하라", Adobe 스타일 프로필)
- 지금 시안(drafts/scene-ui.html)은 공식 frontend-design이 꼽는 AI 군집에 여러 개 걸린다. 원인은 실제 레퍼런스 이미지 없이 Claude가 흔한 패턴(통화 앱·VN·말풍선)을 CSS로 그린 데 있다 [추론]

## 지금 시안에서 AI 티로 보이는 점
| 점 | 근거 |
|---|---|
| 보라 기운 도는 거의 검정(색상각 255~261°) + 밝은 노랑 하나 | 공식 frontend-design 군집 ②⑤, taste-skill 보라 틴트 금지 |
| 같은 크기 카드에 두 색 그라데이션 | 공식 군집 ④, impeccable 카드 반복, Reddit 지적 2위권 |
| "식당 사장님 · Cleared" 가운뎃점 메타 + 영어 상태어 | 공식 군집 ⑤ |
| 모든 것이 둥글고 반투명, 기억에 남는 요소 없음 | 공식 "one border-radius on everything", "Spend your boldness in one place" |
| DESIGN.md 밖 값(반경·색·글자 크기) | impeccable design-system drift 규칙 |
| CSS 도형으로 그린 캐릭터·가게 | impeccable shape-assembled-illustration |
| 장면이 없는 목록 화면까지 어두움 | impeccable "Light or dark picked by category" |

## 시니어 디자이너 작업 순서 (공통)
1. 레퍼런스를 넓게 모으고 말로 풀어 공통 어휘를 만든다(Crespo, Adobe)
2. 성격이 확실히 다른 방향 3~4개를 같은 화면으로 만든다(Duolingo Punchy·Soft·Modular·Flat). 비슷한 변주 여러 개는 한 안이다(Figma, 앞선 조사)
3. "목적이 있나·분명한가"로 비평하고 하나를 고른다(Duolingo)
4. 브리프와 토큰으로 묶는다. 대담함은 한 곳에만(공식 스킬), 세계에서 온 반복 요소 몇 개(Every, Persona 5 빨강 한 색)
5. 폰 크기로 만들고 다듬는다. 모션은 반복으로 끌어올린다(Tolan)

## 게임·캐릭터 앱이 '손으로 만든 느낌'을 내는 방법
- UI를 세계 안의 물건으로: Coffee Talk(찬장·커피 머신), Firewatch(지도·무전기), Unity diegetic UI 분류
- 장소·문화에서 온 모티프: Duolingo(음식·명절), 배민 을지로체(을지로 간판), 토스페이스(한국 사물)
- 전용 글꼴이나 장소 글꼴 하나: Duolingo Feather, Persona 5

## 스킬·도구 판정 (이 저장소의 원본은 DESIGN.md 하나)
| 도구 | 판정 | 이유 |
|---|---|---|
| 공식 frontend-design(2026-09 개정) | 쓴다. 전역의 커뮤니티판 대신 | 기본값 군집 5개 점검, 브리프가 있으면 따름 |
| impeccable detect·critique | 시안마다 돌린다 | DESIGN.md 밖 값(drift)과 AI 티 규칙 62개를 잡음, 기존 원본을 존중 |
| mobbin redesign-screen | Mobbin 유료일 때만 | 실제 앱 화면 근거, 원본 존중 |
| Claude Design | 보류 | 디자인 시스템을 따로 저장해 원본이 둘이 될 위험(공식 문서에 동기화 설명 없음) |
| taste-skill, superdesign, shadcn | 쓰지 않음 | 웹사이트용이거나 원본을 따로 만듦 |

## 1인 + Claude Code에 맞춘 사람 손
- 무료 비평: ADPList 시니어 디자이너 1:1. 화면 1~3장 단건 의뢰: 크몽(장당 5만 원~)
- 캐릭터 입 모양·모션은 전문 애니메이터 몫이 크다(Duolingo 캐릭터마다 입 20개+, Tolan IK + 키프레임)
- UI 키트(Untitled UI 등)는 흔한 SaaS 룩을 더할 수 있다 [추론]

## Claude 밖 시안 도구 (무료 범위는 공식 가격표)
- 디자이너가 매주 쓰는 도구: Figma 82.6%, Claude 50.8%, Claude Code 38.4%, Figma Make 34.8%. v0·Lovable·Stitch는 상위 10개 밖(UX Tools 2026 봄, n=1,478)
- Google Stitch: 모바일 지정, 변형 1~5개(바꿀 축 선택), 레퍼런스 이미지 첨부, HTML 내보내기, DESIGN.md 가져오기·내보내기. 공식 무료 한도는 비공개
- Figma Make: 월 500 크레딧(처음부터 만들면 100+), 이미지 첨부. 라이브러리 스타일은 유료
- MagicPath·Subframe: 무료로 Claude Code와 연결, 캔버스에서 여러 안 비교
- v0·Lovable·Bolt: 앱 빌더라 무료 한도가 좁고 탐색 단계에 덜 맞음 [추론]
- 사람 판정(무료): Lyssna 빠른 연구(직접 모은 15명), PickFu 미니 설문(5명, 월 1회), Maze 월 1개 연구. 무드보드: Cosmos(AI 이미지 숨기기), Are.na(연결 200개)

## 레퍼런스 사진의 법적 조건
- 앱에도 쓸 수 있는 것: CC0·퍼블릭 도메인, 공공누리 1유형(출처표시), CC BY(출처표시), CC BY-SA(같은 라이선스로 공개), Unsplash·Pexels(얼굴·상표 권리는 별도)
- Unsplash 사진은 AI 데이터셋 관련 사용 금지(terms 8조)라 AI 시안 도구에 넣지 않는다 [추론]
- 상표·얼굴이 크게 나온 사진, 서울한컷(공공누리 4유형), 게임·앱 화면은 참고용으로만

## 근거 못 찾음
Stitch 공식 무료 한도, 포토코리아 개별 사진 라이선스, 카페 진동벨·메뉴판 정면 사진, Speak·Praktika의 디자인 과정, 게임·대화 장면 UI 전용 AI 티 목록, 한글 글꼴 짝짓기 공식 가이드, 한국 3D 캐릭터 외주 단가, 서울서체 라이선스(페이지마다 다름)
