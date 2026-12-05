# 참고 방식과 도구 (시니어 디자이너 실무 기준)

조사일 2026-12-02. 이 폴더 구조가 왜 이렇게 생겼는지의 근거.

## 고른 시안 (색·글자·모양·움직임의 기준, 사용자 결정)
[AI Language Learning App UI Animation – Virtual AI Tutor (Tonmoy Das, Dribbble)](https://dribbble.com/shots/27856047-AI-Language-Learning-App-UI-Animation-Virtual-AI-Tutor). 가져오는 것: 분홍 그라데이션 주 버튼, 라벤더·분홍 포인트, 부드러운 화면 전환. 바탕·말풍선·카드 모양은 아래 캡처 6장의 공통 스타일을 따른다. 화면 구성은 일반 메신저 채팅방(`layout.md`), 대화 상대는 웹툰풍 2D 프로필 사진과 표정 이모티콘(사용자 결정). 캐릭터 그림·아이콘·문구는 가져오지 않고 우리 컴포넌트로 새로 그린다(법적 근거: `research/디자인 참고와 저작권/report.md`). 특징 정리: `research/AI 티 없는 디자인 작업 방식/notes/feel_references.md`

## 화면 구조 레퍼런스
채팅방 목록 필터(메신저 5개)와 에피소드 회차 목록·특별편 구분(연재·스토리 앱): `research/연재형 채팅 화면 레퍼런스/report.md`. G4는 웹툰·카카오페이지 회차 목록 + Mystic Messenger식 특별편 따로 묶음(사용자 결정)

## 창업자가 보낸 앱 화면 캡처 6장 (출처 링크 받는 중, `../../QUESTIONS.md` F)
픽셀로 잰 공통 스타일과 측정값: `../../../research/레퍼런스 캡처 공통 스타일/report.md`. 캡처 원본은 저장소에 넣지 않는다.
- 가져온 것(색·크기·배치만): 흰 바탕, 그림자 없는 옅은 회색 상대 말풍선과 옅은 분홍 내 말풍선(모서리 24px), 말풍선 옆 작은 원 버튼, 위 줄 가운데 이름 + 양옆 연보라 원 버튼, 캐릭터 뒤 파스텔 둥근 네모 판, 흰 둥근 카드·아주 옅은 그림자, 굵은 검정 제목 + 회색 보조 글
- 가져오지 않는 것: 캐릭터 그림(3D·반실사 대신 웹툰풍 2D, 사용자 결정)과 아이콘·문구, 채팅방 위 큰 캐릭터 카드(작은 프로필만, 사용자 결정), 늘 보이는 쉬운 답 칩(쉬운 답은 [도움] 안, `../components/reply.md`), "Lesson"·"Level" 같은 공부 말(`../../docs/anti-patterns.md`). 메시지 시간 표시는 질문 중(D17)

## 실무에서 쓰는 파일 형식 → 우리 적용
| 실무 방식 | 무엇 | 우리 파일 |
|---|---|---|
| **DESIGN.md** (Google Labs, 2026, alpha, Apache-2.0) | YAML 토큰 + 정해진 순서의 글 10개 절. `@경로` 참조로 다른 파일을 가리킬 수 있음 | `DESIGN.md` 하나가 입구, 세부는 `@guides/`, `@components/`, `@acting/`으로 나눔 |
| **디자인 토큰 표준** (W3C DTCG Format 2025.10, 첫 안정판) | 색·글꼴·간격을 JSON 토큰으로. Figma 변수·코드와 같은 값 공유 | 값은 DESIGN.md YAML에만. 필요하면 CLI로 tokens.json 내보내기(workflow.md) |
| **분야별 참고 파일** (impeccable 스킬: 타이포·색 대비·공간·모션·인터랙션·반응형·UX 글쓰기) | 한 파일에 다 넣지 않고 분야마다 하나, 필요한 것만 읽음 | `guides/` 파일 하나 = 분야 하나 |
| **컴포넌트 문서 틀** (EightShapes, Carbon, Storybook 문서 관행) | 컴포넌트마다 구성(anatomy)·쓰임·상태·접근성 | `components/*.md` 같은 틀 |
| **스티커 시트** (DESIGN.md 스펙 권장) | 컴포넌트를 실제 HTML로 한 장에 그려 `<!-- COMPONENT: 이름 -->` 표시 | `components/sticker-sheet.html` |
| **대사 태그** (Ink: 줄마다 메타데이터 태그) | 대사 한 줄에 표정·말투·학습 순간을 붙여 엔진이 읽음 | `acting/script-format.md` |
| **표정 세트** (캐릭터 표정 시트) | 상대마다 같은 구도로 표정만 다른 그림 여러 장, 앱은 표정 이름만 넘김 | `acting/vocabulary.md` 이름 → 표정 이모티콘 |
| **Do's and Don'ts** | 실수 목록을 가드레일로 | `guides/anti-slop.md` |

## 도구 흐름
도구 비교와 우리 선택은 `workflow.md` 1절(한 곳에만 씀).

## 출처
Figma MCP·Code Connect: figma.com/blog/the-benefits-of-code-connect-in-mcp · Storybook MCP: storybook.js.org/docs/ai/mcp/overview · 도구 설문: uxtools.co/survey/design-systems/overview · DESIGN.md spec: github.com/google-labs-code/design.md (docs/spec.md) · DTCG: w3.org/community/reports/design-tokens/CG-FINAL-format-20251028 · impeccable: github.com/pbakaus/impeccable · 컴포넌트 문서: storybook.js.org/blog/how-to-document-your-design-system-best-practices-tools
