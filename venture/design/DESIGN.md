---
version: alpha
name: Yujaem
description: 서울의 장소에서 웹툰풍 2D 인물과 글로 대화하는 모바일 웹. 흰 바탕에 라벤더·분홍을 포인트로 쓴다.
colors:
  base: "#FFFFFF"
  surface: "#FFFFFF"
  surface-soft: "#F6F6F6"
  ink: "#101010"
  ink-soft: "#555555"
  lavender: "#E9D0E9"
  primary: "#D040B8"
  primary-deep: "#B858A8"
  primary-soft: "#FBEBF8"
  on-color: "#FFFFFF"
  night: "#1B2340"
  error: "#C8331B"
  speech:
    banmal: "#0F736E"
    haeyo: "#A35F00"
    seyo: "#2F4B9A"
typography:
  display: { fontFamily: SUIT, fontSize: 32px, fontWeight: 800, lineHeight: 1.15 }
  nameplate: { fontFamily: SUIT, fontSize: 17px, fontWeight: 700, lineHeight: 1.2 }
  headline-lg: { fontFamily: SUIT, fontSize: 24px, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.01em }
  dialogue: { fontFamily: SUIT, fontSize: 19px, fontWeight: 600, lineHeight: 1.55 }
  dialogue-sub: { fontFamily: SUIT, fontSize: 14px, fontWeight: 400, lineHeight: 1.45 }
  body-md: { fontFamily: SUIT, fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
  label-md: { fontFamily: SUIT, fontSize: 14px, fontWeight: 700, lineHeight: 1.2 }
  label-lg: { fontFamily: SUIT, fontSize: 19px, fontWeight: 700, lineHeight: 1.2 }
rounded: { none: 0px, sm: 6px, md: 10px, lg: 18px, full: 999px }
spacing: { xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, 2xl: 32px }
motion:
  state-change: { duration: 120ms, timingFunction: ease-out }
  surface-enter: { duration: 240ms, timingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
  surface-exit: { duration: 160ms, timingFunction: ease-in }
  text-reveal: { duration: 28ms, timingFunction: "steps(1)" }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.on-color}", typography: "{typography.label-lg}", rounded: "{rounded.full}", height: 56px }
  button-primary-pressed: { backgroundColor: "{colors.primary-deep}" }
  send-button: { backgroundColor: "{colors.primary}", textColor: "{colors.on-color}", rounded: "{rounded.full}", size: 56px }
  reply-input: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", typography: "{typography.body-md}", rounded: "{rounded.full}", height: 52px }
  scene-button: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.full}", size: 60px }
  speech-toggle: { backgroundColor: "{colors.surface}", textColor: "{colors.ink-soft}", rounded: "{rounded.full}", height: 48px }
  speech-toggle-selected: { backgroundColor: "{colors.lavender}", textColor: "{colors.ink}" }
  bubble: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", typography: "{typography.dialogue}", rounded: "{rounded.lg}", padding: 16px }
  bubble-me: { backgroundColor: "{colors.primary-soft}", textColor: "{colors.ink}", typography: "{typography.dialogue}", rounded: "{rounded.lg}", padding: 16px }
  nameplate: { textColor: "{colors.ink}", typography: "{typography.nameplate}" }
  bottom-sheet: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.lg}", padding: 16px }
  choice: { backgroundColor: "{colors.surface-soft}", textColor: "{colors.ink}", typography: "{typography.body-md}", rounded: "{rounded.lg}", padding: 16px }
  choice-selected: { backgroundColor: "{colors.primary-soft}", textColor: "{colors.ink}" }
  speech-tag-banmal: { backgroundColor: "{colors.speech.banmal}", textColor: "{colors.on-color}", rounded: "{rounded.full}" }
  speech-tag-haeyo: { backgroundColor: "{colors.speech.haeyo}", textColor: "{colors.on-color}", rounded: "{rounded.full}" }
  speech-tag-seyo: { backgroundColor: "{colors.speech.seyo}", textColor: "{colors.on-color}", rounded: "{rounded.full}" }
  convo-card: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.lg}", height: 120px }
---
# Yujaem 디자인 시스템

## Overview
형식: Google Labs DESIGN.md (alpha). 값은 위 YAML이 유일한 원본이고, 아래 글과 `guides/`·`components/`는 "언제, 왜"만 말한다. 경로는 이 파일이 있는 폴더 기준.
서울의 장소에서 그곳 사람을 만나 글로 대화하는 느낌. 인물은 웹툰풍 2D 그림(AI 생성)이고 대사에 맞춰 표정 그림이 바뀐다. 대화를 시작하면 장소 배경 위 인물 큰 그림에 말풍선이 겹쳐 쌓이고, 대화가 길어지면 인물이 위쪽 둥근 카드로 줄고 아래로 채팅이 이어진다(사용자가 보낸 레퍼런스 1·2, `@guides/references.md`). 첫 화면에서 보여야 할 것은 버튼이 아니라 인물과 대사다. 느낌은 담백하고 정갈한 쪽이다. 한국다움은 장면·인물·말에 두고, 말풍선·버튼은 깔끔한 앱처럼 절제한다. 색·글자·모양·움직임은 창업자가 고른 시안(`@guides/references.md` 맨 위)을 따른다. 도구 지도와 AI 작업 규칙은 `@workflow.md`. 화면 말투는 공부 말 대신 대화·장면 같은 일상 말이고, 금지 목록과 대신 쓸 말은 `../docs/anti-patterns.md`가 원본이다.

## Colors
말투 색(speech)은 반말·해요체·-세요를 구분하는 학습 신호라 장식으로 쓰지 않는다. 나머지는 흰 바탕·흰 카드와 검정 글자, 포인트 두 색이다. 분홍(primary)은 화면당 가장 중요한 행동 하나, 라벤더는 고른 상태처럼 작은 면에만 쓴다. 쓰임과 대비: `@guides/color.md`

## Typography
한글 화면이 기본이라 한글 글꼴부터 고른다. 글꼴은 SUIT 하나로 대사·UI·이름표·제목을 모두 쓴다. 크기·로마자 표기·라이선스: `@guides/typography.md`

## Layout, Shapes
모바일 웹 세로 화면, 한 손 엄지. 장면 화면 구성: `@guides/layout.md`. 말풍선은 흰 둥근 카드에 아주 옅은 그림자로 장면과 떼어 놓고, 말풍선 옆 듣기·번역 버튼은 원형이다.

## Motion & Micro-interaction
대사는 한 글자씩 나오고 탭하면 바로 다 보인다. 인물은 표정 그림을 바꿔 연기하고, UI는 화면 사이 전환과 인물이 위 카드로 줄어드는 전환만 움직인다. `@guides/motion.md`

## Components
화면에 쓸 수 있는 목록: `@components/inventory.md`
- 장소 배경 그림(정갈한 실내 + 한국 요소 한두 개) → `@guides/backgrounds.md`, 인물 그림·연기(표정 그림) → `@acting/vocabulary.md`, 학습 순간별 반응 → `@acting/beats.md`, 대본·대사 JSON → `@acting/script-format.md`
- 말풍선·이름표·말투 태그 → `@components/dialogue.md`, 글 입력·[도움]의 쉬운 답 → `@components/reply.md`, 대화 카드·다시 쓰기·버튼 → `@components/cards.md`
- 그려진 견본(한 장에 모두) → `@components/sticker-sheet.html` (새 색·말풍선 화면으로 다시 그릴 차례, STATE.md). 피할 것 → `@guides/anti-slop.md`
