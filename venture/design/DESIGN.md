---
version: alpha
name: Yujaem
description: SVG 일러스트 아바타 프로필 사진과 표정 이모티콘을 가진 한국 사람과 메신저 채팅방에서 글로 대화하는 모바일 웹. 흰 바탕에 그림자 없는 옅은 회색·옅은 분홍 말풍선, 파스텔 분홍 한 색을 포인트로 쓰고 그 위 글자는 진한 자두색이다.
colors:
  base: "#FFFFFF"
  surface: "#FFFFFF"
  surface-soft: "#F6F6F6"
  ink: "#101010"
  ink-soft: "#555555"
  lavender: "#E9D0E9"
  primary: "#F7C6E0"
  primary-deep: "#F0ABD0"
  on-primary: "#5A1A45"
  primary-ink: "#B03581"
  primary-soft: "#FAE9FC"
  tint: "#F7F2FE"
  line: "#E9E9E9"
  error: "#C8331B"
  logo-ball: "#F2559B"
  highlight: "#F9F1A9"
  tile: { lavender: "#E0E2F3", blue: "#DBE7F5", green: "#E0F2CD", yellow: "#F9F1A9", peach: "#F7D0AD" }
  speech:
    hae: "#D3EFE7"
    haeyo: "#FCE6C8"
    hasipsio: "#DDE4F8"
  speech-ink:
    hae: "#145B52"
    haeyo: "#6E4200"
    hasipsio: "#2A3D7A"
typography:
  display: { fontFamily: Wanted Sans, fontSize: 32px, fontWeight: 800, lineHeight: 1.15 }
  chat-title: { fontFamily: Wanted Sans, fontSize: 17px, fontWeight: 700, lineHeight: 1.2 }
  headline-lg: { fontFamily: Wanted Sans, fontSize: 24px, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.01em }
  dialogue: { fontFamily: Wanted Sans, fontSize: 16px, fontWeight: 400, lineHeight: 1.375 }
  dialogue-sub: { fontFamily: Wanted Sans, fontSize: 14px, fontWeight: 400, lineHeight: 1.45 }
  body-md: { fontFamily: Wanted Sans, fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
  label-md: { fontFamily: Wanted Sans, fontSize: 14px, fontWeight: 700, lineHeight: 1.2 }
  label-lg: { fontFamily: Wanted Sans, fontSize: 19px, fontWeight: 700, lineHeight: 1.2 }
rounded: { none: 0px, sm: 6px, md: 10px, lg: 12px, xl: 20px, full: 999px }
spacing: { xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 24px, 2xl: 32px }
motion:
  state-change: { duration: 120ms, timingFunction: ease-out }
  surface-enter: { duration: 240ms, timingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
  surface-exit: { duration: 160ms, timingFunction: ease-in }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", typography: "{typography.label-lg}", rounded: "{rounded.lg}", height: 48px }
  button-primary-pressed: { backgroundColor: "{colors.primary-deep}" }
  send-button: { backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.lg}", size: 44px }
  reply-input: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", typography: "{typography.body-md}", rounded: "{rounded.lg}", height: 44px }
  round-button: { backgroundColor: "{colors.tint}", textColor: "{colors.ink}", rounded: "{rounded.lg}", size: 44px }
  speech-toggle: { backgroundColor: "{colors.surface-soft}", textColor: "{colors.ink-soft}", rounded: "{rounded.sm}", height: 44px, width: 260px }
  speech-toggle-selected: { backgroundColor: "{colors.lavender}", textColor: "{colors.ink}" }
  bubble: { backgroundColor: "{colors.surface-soft}", textColor: "{colors.ink}", typography: "{typography.dialogue}", rounded: "{rounded.xl}", padding: "14px 16px" }
  bubble-me: { backgroundColor: "{colors.primary-soft}", textColor: "{colors.ink}", typography: "{typography.dialogue}", rounded: "{rounded.xl}", padding: "10px 16px" }
  chat-title: { textColor: "{colors.ink}", typography: "{typography.chat-title}" }
  bottom-sheet: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.xl}", padding: 16px }
  choice: { backgroundColor: "{colors.surface-soft}", textColor: "{colors.ink}", typography: "{typography.body-md}", rounded: "{rounded.lg}", padding: 16px }
  choice-selected: { backgroundColor: "{colors.primary-soft}", textColor: "{colors.ink}" }
  speech-tag-hae: { backgroundColor: "{colors.speech.hae}", textColor: "{colors.speech-ink.hae}", rounded: "{rounded.sm}" }
  speech-tag-haeyo: { backgroundColor: "{colors.speech.haeyo}", textColor: "{colors.speech-ink.haeyo}", rounded: "{rounded.sm}" }
  speech-tag-hasipsio: { backgroundColor: "{colors.speech.hasipsio}", textColor: "{colors.speech-ink.hasipsio}", rounded: "{rounded.sm}" }
  convo-row: { backgroundColor: "{colors.base}", textColor: "{colors.ink}", height: 60px }
  correction-card: { backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.lg}", padding: 12px }
  new-word: { backgroundColor: "{colors.highlight}", textColor: "{colors.ink}", rounded: "{rounded.sm}" }
  profile-tile: { backgroundColor: "{colors.tile.lavender}", rounded: "{rounded.lg}", size: 46px }
---
# Yujaem 디자인 시스템

## Overview
형식: Google Labs DESIGN.md (alpha). 값은 위 YAML이 유일한 원본이고, 아래 글과 `guides/`·`components/`는 "언제, 왜"만 말한다. 경로는 이 파일이 있는 폴더 기준.
한국 사람과 문자를 주고받는 느낌. 모든 대화는 일반 메신저 모양의 채팅방에서 하고, 대화 상대는 SVG 일러스트 아바타 프로필 사진과 가끔 보내는 표정 이모티콘으로 나온다. 채팅방에서 보여야 할 것은 버튼이 아니라 상대와 메시지다. 느낌은 담백하고 정갈한 쪽이다. 한국다움은 상대·말·문화 팁에 두고, 말풍선·버튼은 깔끔한 앱처럼 절제한다. 색·모양은 창업자가 보낸 앱 화면 캡처 6장에서 픽셀로 잰 공통 스타일을, 움직임은 창업자가 고른 시안을 따르고, 포인트 분홍은 창업자가 고른 파스텔 톤이다(`@guides/references.md`). 도구 지도와 AI 작업 규칙은 `@workflow.md`. 화면 말투는 공부 말 대신 대화·채팅 같은 일상 말이고, 금지 목록과 대신 쓸 말은 `../docs/anti-patterns.md`가 원본이다.

## Logo
대문자 워드마크 YUJAEM, U 위 분홍 공 두 개가 눈이 되어 U와 웃는 얼굴을 만든다. 재미는 그 얼굴에만 두고 글자는 같은 너비·같은 간격으로 단정하게. 공은 logo-ball, 어두운 바탕에서는 primary. 가로 80px보다 작은 자리는 U + 두 공 아이콘. 모양·아이콘·움직임: `mockups/logo.html`

## Colors
말투 색(speech)은 반말·해요체·하십시오체를 구분하는 학습 신호라 장식으로 쓰지 않는다. 나머지는 흰 바탕(base), 흰 카드, 옅은 회색 상대 말풍선·옅은 분홍 내 말풍선, 검정 글자다. 분홍(primary)은 화면당 가장 중요한 행동 하나, 라벤더는 고른 상태처럼 작은 면, 파스텔 판(tile)은 캐릭터 그림 뒤에만, 노란 형광펜(highlight)은 새 표현에만 쓴다. 쓰임과 대비: `@guides/color.md`

## Typography
한글 화면이 기본이라 한글 글꼴부터 고른다. 글꼴은 Wanted Sans 하나로 메시지·UI·상대 이름·제목을 모두 쓴다. 크기·로마자 표기·라이선스: `@guides/typography.md`

## Layout, Shapes
모바일 웹 세로 화면, 한 손 엄지. 채팅방 구성: `@guides/layout.md`. 상대 말풍선은 옅은 회색, 내 말풍선은 옅은 분홍이고 그림자 없이 크게 둥글다(xl 20px). 상자·버튼·카드는 lg 12px, 칩은 md 10px, 태그는 sm 6px로 모양마다 다르게 둥글린다. 말풍선 안에는 글과 새 표현 형광펜만 두고, 상대 묶음 첫 말풍선 옆에 작은 프로필 사진, 묶음 아래 한 줄에 보낸 시간과 [번역] 아이콘을 둔다. 교정은 내 말풍선 아래 흰 교정 카드로 붙는다. 대화는 입력 줄 바로 위부터 쌓인다. 그림자는 흰 카드에만 아주 옅게 쓴다.

## Motion & Micro-interaction
상대 메시지는 '입력 중' 표시 뒤 말풍선이 한 번에 나타나고, 여러 개면 시간차를 두고 하나씩 나온다. 상대는 표정 이모티콘으로 감정을 보이고, UI는 화면 사이 전환과 아래에서 올라오는 판만 움직인다. `@guides/motion.md`

## Components
화면에 쓸 수 있는 목록: `@components/inventory.md`
- 대화 상대 그림(프로필 사진·표정 이모티콘) → `@acting/vocabulary.md`, 그림 기준 → `@acting/art-brief.md`, 학습 순간별 반응 → `@acting/beats.md`, 대본·메시지 JSON → `@acting/script-format.md`
- 말풍선·말투 태그 → `@components/dialogue.md`, 글 입력·[도움]의 쉬운 답 → `@components/reply.md`, 채팅방 줄·에피소드 목록·다시 쓰기·버튼 → `@components/cards.md`
- 그려진 견본(한 장에 모두) → `@components/sticker-sheet.html`, 웹 화면 전체 와이어프레임 → `mockups/wireframes.html`, 눌러 보는 채팅방 시안 → `mockups/pick-and-chat.html`. 피할 것 → `@guides/anti-slop.md`
