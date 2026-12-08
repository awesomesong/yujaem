# 레퍼런스를 줘도 AI가 제멋대로 가는 문제: 스킬·하네스 조사

기준일 2026-12-06. 질문: 창업자가 고른 레퍼런스대로 화면을 만들게 하려면 무엇을 써야 하나. 앞선 조사: `research/design-without-ai-look/`, `research/ai-design-tools-and-skills/`, `research/delegating-by-intent/`.

## 왜 어긋나나
- impeccable 원문(설치본 `.claude/skills/impeccable/reference/new-work-comp.md`): "Models systematically believe their HTML, CSS, and SVG recreation of an image succeeded when it did not". 그래서 시안 이미지를 '분위기판'이 아니라 '잰 계약'으로 다루고, 화면을 시안과 숫자로 비교하는 관문을 둔다 [관행: impeccable ★122k, 2026-12-05 push]
- 이번 시안 작업은 레퍼런스를 말로 풀어 DESIGN.md 토큰으로 옮긴 뒤 Claude가 CSS로 다시 그렸다. 화면과 레퍼런스를 숫자로 비교하는 단계가 없었다 [추론]
- 레퍼런스가 남의 앱 캡처라 AI 도구에 넣지 않기로 했다(`research/design-reference-copyright/`). 그래서 '우리 것으로 승인된 시안 그림'이 아직 없다 [추론]

## 찾은 스킬·하네스
| 도구 | 하는 일 | 사람이 쥐는 것 | 출처 |
|---|---|---|---|
| impeccable comp-led build | 승인된 시안 그림 하나를 기준으로 영역 좌표·색·글자 크기를 재서 spec을 만들고, 단계마다 `comp-diff`로 화면과 시안을 비교. 첫 화면은 72% 이상 맞고 '시안에 없는 요소'가 0이어야 통과. 시안에 없는 테두리·장식은 쓰지 못함 | 시안 3장 중 고르기, 판(그림) 검토, 첫 화면 승인 | `reference/new-work-comp.md`, `visualize.md` |
| impeccable live / generate | 브라우저에서 요소를 클릭하고 원하는 변화를 말하면 변형 3~8개를 바로 바꿔 보여 줌. 고른 것만 코드에 남음 | 어떤 안을 남길지 | `reference/live.md`, `generate.md` |
| emilkowalski `learn-taste` | 대화 속 사용자의 교정(명시, 조용한 수정, 반복 조정, 거절)을 모아 이유와 함께 DESIGN.md 규칙·린트 검사로 씀. 사용자가 말하지 않은 규칙은 쓰지 않음, 이유를 지어내지 않음, 제안 후 승인만 기록 | 규칙 승인 | github.com/emilkowalski/skills/blob/main/skills/learn-taste/SKILL.md (★63k, 2026-12-02 push) |
| emilkowalski `prototype` | 변형 스위처로 여러 안 비교 | 고르기 | 같은 저장소 `skills/prototype` |
| Figma MCP + figma-design-to-code | Figma 화면을 원본으로 코드 구현 | Figma에서 직접 그림 | 이 세션에 플러그인 설치됨(인증 필요). 공식 문서는 이번에 열지 못함 |

## 이 저장소에 맞춘 순서 [추론]
1. 우리 것인 시안 그림을 만든다: impeccable comp 라운드(이미지 생성 필요) 또는 창업자가 Stitch·Figma에서 DESIGN.md로 만든 화면. 남의 앱 캡처는 넣지 않는다
2. 창업자가 하나를 승인하면 comp-led build로 코드화. 관문 숫자가 Claude의 '됐다'를 대신한다
3. 세부는 live로 창업자가 클릭해 고른다
4. 고친 것은 learn-taste로 DESIGN.md·검사에 남긴다

## 확인 못 한 것
- impeccable comp 라운드에 쓸 이미지 생성 도구가 이 환경에 있는지(`/impeccable` 실행 시 context가 알려 줌)
- Figma MCP 공식 문서(developers.figma.com 접속 거부)
- learn-taste·prototype은 아직 설치하지 않아 실제로 돌려 보지 않음

## 배치·크기를 맞추는 실무 방식 (2026-12-06 추가, 원문 확인)
- Figma 공식 가이드: 디자이너가 Claude Code가 읽을 프레임을 실제 컴포넌트·토큰으로 직접 만들고, Figma MCP로 읽게 한다. "스크린샷에서 색·간격을 추측하는 대신" 디자인 시스템과 맞는 코드가 나온다고 씀. https://www.figma.com/resource-library/claude-code-for-designers/ [공식: Figma]
- kent-tokyo(DEV, 2026-06): ① 화면·요소 목록을 글로 먼저 ② 컴포넌트 구조를 글로 ③ 색·글자·간격 규칙(DESIGN.md) ④ 컴포넌트 하나씩 만들고 확인 ⑤ 스크린샷을 찍고 숫자로 2~3개만 고치게 함("헤더가 너무 높다. h-16으로") ⑥ 범위를 묶음("글자 크기만 바꾸고 배치·색은 건드리지 마") ⑦ 되돌아가면 이전 스크린샷과 비교해 의도치 않은 변화부터 나열. "전체 균형이 이상하다"는 AI가 실행할 수 없는 피드백이라고 씀. https://dev.to/kent-tokyo/what-i-do-before-letting-claude-code-touch-web-app-design-53n0 [관행]
- 공통: 배치(무엇이 어디에 얼마나)는 사람이 먼저 정하고(와이어프레임·Figma 프레임), AI는 정해진 배치를 코드로 옮기고 숫자 피드백으로 고친다 [추론: 위 두 출처 + 앞선 조사]
