# Claude 밖 AI 시안 도구·검사·무드보드 (원자료 노트, 2026-12-05)

조사 에이전트가 공식 가격표·문서를 직접 열어 확인(로그인 없이). 모두 실제 사용에는 계정 필요.

## 시안 도구
| 도구 | 무료 범위(공식) | 유잼에 쓸모 | 근거 | 강도 |
|---|---|---|---|---|
| Google Stitch (Labs BETA) | 공식 한도 비공개 [미확인] | MOBILE 지정, 변형 1~5개(REFINE/EXPLORE/REIMAGINE, 바꿀 축 선택), 이미지 첨부, HTML 내보내기, DESIGN.md 가져오기·내보내기 | stitch.google.com, github.com/google-labs-code/stitch-sdk, blog.google stitch-design-md(2026-04-21) | 강 |
| Figma Make | 하루 150·월 500 크레딧(처음부터 만들면 100+), Design 파일 3개 | 이미지 첨부 30개. 라이브러리 스타일 가져오기는 유료 | figma.com/pricing | 강 |
| v0 | 하루 메시지 7개 | 스크린샷 분석, Design Systems. Figma 연동 유료 | v0.app/pricing | 강 |
| Lovable | 하루 5크레딧(월 30) | 디자인 시스템 Business 이상 | lovable.dev/pricing | 강 |
| Bolt | 월 100만 토큰 | 디자인 시스템 Team | bolt.new/pricing | 강 |
| Banani | 월 12크레딧 + 하루 3회 | 모바일 가능, 내보내기 유료 | banani.co/pricing | 강 |
| MagicPath | $0: 자체 디자인 시스템, 코드 다운로드, Figma 가져오기 월 5·내보내기 월 3, 외부 에이전트 주 50회 | Claude Code로 움직이면 크레딧 안 씀 | magicpath.ai/pricing | 강 |
| Variant | 로그인 뒤 [미확인], 후기: 무료 200개 | 스크롤마다 새 변형 | variant.com | 중하 |
| Subframe | 프로젝트 1개, Claude 구독 연결 | — | subframe.com/pricing | 강 |
| Uizard | AI 생성 월 3회 | 너무 좁음 | uizard.io/pricing | 강 |
| Framer, Relume | 웹사이트용 | 앱 화면에 안 맞음[추론] | 각 pricing | 강 |
| Penpot | 오픈소스, 무료 전부 | 손으로 다듬는 곳 | penpot.app/pricing | 강 |
| Musho / Galileo | 서비스 종료로 보임 / Google 인수 후 Stitch | 제외 | 직접 접속, 기사 | 중하 |

## 디자이너가 쓰는 도구 (설문)
- UX Tools State of Prototyping 2026 봄(n=1,478): 매주 Figma 82.6%, Claude 50.8%, ChatGPT 48.2%, Claude Code 38.4%, Figma Make 34.8%, FigJam 34.0%, Gemini 32.3%. v0·Lovable·Stitch는 상위 10개 밖. survey.uxtools.co/api/v1/stats/tools (강)
- NN/g AI in UX 2026(n=521): AI로 디자인 평가·검토 빈도 5점 중 2.59, 도입 막는 1위 결과물 품질 54%. nngroup.com/articles/ai-in-ux-survey-26 (중)
- 직급별 도구 비율은 어느 설문에도 없음

## AI 티 검사
| 방법 | 무료 범위 | 근거 | 강도 |
|---|---|---|---|
| impeccable detect | `npx impeccable detect <URL>`, 문제 있으면 종료 코드 2 | npm README v2.3.2 | 강 |
| Lyssna(옛 UsabilityHub) | 한 섹션 '빠른 연구' 무제한, 직접 모은 응답 15개 | lyssna.com/pricing | 강 |
| Maze | 월 연구 1개 | maze.co/pricing | 강 |
| PickFu | 무료 미니 설문(5명) 월 1회, 15개국 패널 응답당 $1~ | pickfu.com/pricing | 강 |
| Cosmos 'AI 숨기기' | 무드보드에서 AI 생성 이미지 숨김 | cosmos.so | 강 |

## 무드보드
Are.na 무료 연결 200개(help.are.na), Cosmos(색 검색·AI 숨기기, 요금 페이지 없음), Savee Pro 월 $9, Milanote 무료 100개, FigJam 파일 3개

## 근거 못 찾음
Stitch 공식 무료 한도, Variant·Visily 가격, MagicPath 무료 생성 수, Figma AI 보고서 원문 퍼센트, Lyssna 5초 테스트가 빠른 연구에 드는지
