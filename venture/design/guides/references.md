# 참고 방식과 도구 (시니어 디자이너 실무 기준)

조사일 2026-12-02. 이 폴더 구조가 왜 이렇게 생겼는지의 근거.

## 고른 시안 (색·글자·모양·움직임의 기준, 사용자 결정)
[AI Language Learning App UI Animation – Virtual AI Tutor (Tonmoy Das, Dribbble)](https://dribbble.com/shots/27856047-AI-Language-Learning-App-UI-Animation-Virtual-AI-Tutor). 가져오는 것: 흰 바탕과 흰 둥근 카드, 아주 옅은 그림자, 검정 굵은 제목, 분홍 그라데이션 주 버튼, 라벤더·분홍 포인트, 부드러운 화면 전환, 그리고 사용자가 보낸 같은 계열 화면 두 장의 구성(사용자 결정, 이미지는 대화로 받음): **레퍼런스 1** 인물 큰 그림 위에 말풍선이 겹쳐 쌓이고 말풍선마다 듣기·번역 원 버튼, **레퍼런스 2** 위에 이름 머리줄과 둥근 인물 카드, 아래 채팅. 바꿔 쓰는 것: 가운데 마이크 자리는 글 입력창·보내기, 픽사풍 인물은 웹툰풍 2D. 인물 그림·아이콘·문구는 가져오지 않고 우리 컴포넌트로 새로 그린다(법적 근거: `research/디자인 참고와 저작권/report.md`). 특징 정리: `research/AI 티 없는 디자인 작업 방식/notes/feel_references.md`

## 실무에서 쓰는 파일 형식 → 우리 적용
| 실무 방식 | 무엇 | 우리 파일 |
|---|---|---|
| **DESIGN.md** (Google Labs, 2026, alpha, Apache-2.0) | YAML 토큰 + 정해진 순서의 글 10개 절. `@경로` 참조로 다른 파일을 가리킬 수 있음 | `DESIGN.md` 하나가 입구, 세부는 `@guides/`, `@components/`, `@acting/`으로 나눔 |
| **디자인 토큰 표준** (W3C DTCG Format 2025.10, 첫 안정판) | 색·글꼴·간격을 JSON 토큰으로. Figma 변수·코드와 같은 값 공유 | 값은 DESIGN.md YAML에만. 필요하면 CLI로 tokens.json 내보내기(workflow.md) |
| **분야별 참고 파일** (impeccable 스킬: 타이포·색 대비·공간·모션·인터랙션·반응형·UX 글쓰기) | 한 파일에 다 넣지 않고 분야마다 하나, 필요한 것만 읽음 | `guides/` 파일 하나 = 분야 하나 |
| **컴포넌트 문서 틀** (EightShapes, Carbon, Storybook 문서 관행) | 컴포넌트마다 구성(anatomy)·쓰임·상태·접근성 | `components/*.md` 같은 틀 |
| **스티커 시트** (DESIGN.md 스펙 권장) | 컴포넌트를 실제 HTML로 한 장에 그려 `<!-- COMPONENT: 이름 -->` 표시 | `components/sticker-sheet.html` |
| **대사 태그** (Ink: 줄마다 메타데이터 태그) | 대사 한 줄에 표정·말투·학습 순간을 붙여 엔진이 읽음 | `acting/script-format.md` |
| **표정 그림 세트** (비주얼노벨 인물 그림 방식) | 인물마다 같은 구도로 표정만 다른 그림 여러 장, 앱은 표정 이름만 넘김 | `acting/vocabulary.md` 이름 → 표정 그림 |
| **Do's and Don'ts** | 실수 목록을 가드레일로 | `guides/anti-slop.md` |

## 도구 흐름
도구 비교와 우리 선택은 `workflow.md` 1절(한 곳에만 씀).

## 게임·비주얼노벨 UI 참고처 (그림이 아니라 구조만 참고)
- **Game UI Database**: 게임 약 1,000개 화면 모음. '대화' 화면 검색해 대사 상자·이름표·선택지 배치 비교
- **itch.io VN UI 키트**: 대사 상자, 이름 상자, 전체 화면 서술(NVL), 선택 버튼, 확인 창 구성이 공통. **에셋은 라이선스 확인 전 사용 금지**
- **NomnomNami VN UI 가이드**(11쪽 PDF): 대사 가독성·선택지 설계
- **웹 VN 엔진** WebGAL, Monogatari: 기록 보기·자동 진행·건너뛰기 같은 기능 목록 참고
- 특정 게임·웹툰 화면을 그대로 따라 그리지 않는다(캐릭터 법 기준은 `../docs/product/character.md`)

## 장면 화면 참고 (App Store 스크린샷, 링크만. 화면 구성만 참고)
| 후보 | 화면 | 빌릴 것 |
|---|---|---|
| A [Praktika](https://apps.apple.com/us/app/praktika-ai-language-tutor/id1624701477) 2번째 | 캐릭터가 장소 배경을 꽉 채움 | 대화 시작의 인물 큰 그림(모양 1) |
| D [Duolingo](https://apps.apple.com/us/app/duolingo-learn-languages/id570060128) 5번째 | 카페 그림 속 캐릭터 + 스피커 달린 말풍선 | 장소 배경 + 말풍선 듣기 버튼 |
| E [Loora](https://apps.apple.com/us/app/speak-english-with-loora-ai/id1552708303) 1번째 | 영상 창 아래로 대화 기록이 쌓임 | 위 인물 카드 + 아래 대화 기록(모양 2) |
| F Praktika 3번째 | 캐릭터는 위 1/3, 나머지 채팅 | 모양 2의 비율 |

## 출처
Figma MCP·Code Connect: figma.com/blog/the-benefits-of-code-connect-in-mcp · Storybook MCP: storybook.js.org/docs/ai/mcp/overview · 도구 설문: uxtools.co/survey/design-systems/overview · DESIGN.md spec: github.com/google-labs-code/design.md (docs/spec.md) · DTCG: w3.org/community/reports/design-tokens/CG-FINAL-format-20251028 · impeccable: github.com/pbakaus/impeccable · 컴포넌트 문서: storybook.js.org/blog/how-to-document-your-design-system-best-practices-tools · Game UI Database: 80.lv/articles/game-ui-database-collecting-references-to-inspire-designers · NomnomNami: nomnomnami.itch.io/how-can-i-design-a-good-ui-for-my-vn
