---
name: focus-ring-audit
description: 화면에서 포커스(초점) 테두리가 두 겹으로 겹쳐 보일 때, 입력칸·버튼을 누르거나 Tab으로 옮기면 outline·border가 중복으로 생길 때, "포커스 테두리 중복", "outline 두 개", "focus 링 겹침", "포커스 전체 점검", "/focus-ring-audit"라는 말이 나오면 쓴다. 내장 브라우저로 모든 페이지의 초점 가능한 요소를 하나씩 재서 테두리가 둘 이상 생기는 곳을 찾고 고친다.
---

# 포커스 테두리 중복 찾기·고치기

목표: 초점이 간 곳마다 테두리는 **하나**. 입력칸은 둥근 칸 모양(감싸는 요소) 테두리 하나, 그 밖의 버튼·링크는 자기 테두리 하나.

## 1. 페이지 띄우기
- `preview_start {name: "web"}`. 이미 다른 세션의 개발 서버가 3100에 떠 있다는 오류가 나면 `preview_start {url: "http://localhost:3100"}`(같은 폴더라 고친 코드가 그대로 보인다)
- 브라우저 창이 숨어 있으면 `:focus-visible`이 맞지 않아 아무것도 안 잡힌다. 창을 띄우고(`show_pane` "preview") 페이지 빈 곳을 한 번 누른다
- 끝났다는 조건: 아래 스크립트가 `error` 없이 `checked` 숫자를 돌려준다

## 2. 모든 화면에서 재기
[scripts/find-double-focus.js](scripts/find-double-focus.js)를 읽어 내용을 통째로 `javascript_tool`에 넣는다. 요소마다 focus() 전후로 자신·조상 5단계·자손의 outline·box-shadow·border를 비교해, 새로 생긴 테두리가 둘 이상이면 `doubles`에 넣는다.

재는 화면(페이지를 옮기면 스크립트를 다시 넣는다):
- `src/app/**/page.tsx`의 모든 경로. 동적 경로(`[id]`)는 피드의 첫 링크로 연다
- 열려야 보이는 것: 지역 고르기, 계정 메뉴, 검색어를 넣어 나타나는 지우기 버튼 등. 열거나 입력한 뒤 다시 잰다
- 휴대폰 크기(`resize_window` mobile)에서 한 번 더. 끝나면 `preset: "desktop"`으로 되돌린다
- 끝났다는 조건: 모든 화면의 결과를 표(화면 · checked · doubles)로 모았다

## 3. 고치기
`rings`에 나온 요소의 클래스로 `src/`에서 찾는다. 원인별로:

| 보이는 것 | 원인 | 고치는 법 |
|---|---|---|
| 입력칸 안에 네모 테두리, 바깥에 둥근 테두리 | 전역 `:focus-visible`이 레이어 밖에 있으면 input의 `outline-none` 유틸리티를 이긴다(레이어 밖 일반 선언이 모든 레이어보다 우선: https://developer.mozilla.org/en-US/docs/Web/CSS/@layer) | `src/app/globals.css`의 전역 초점 규칙을 `@layer base { }` 안에 둔다 |
| 칸 안의 버튼(지우기 X)에 초점이 가면 칸 테두리 + 버튼 테두리 | 감싸는 요소가 `focus-within:`으로 테두리를 그림 | `has-[input:focus]:outline-2 has-[input:focus]:outline-on-surface`로 입력칸에 초점이 있을 때만 그린다 (https://tailwindcss.com/docs/hover-focus-and-other-states#styling-based-on-descendants) |
| 같은 요소에 outline과 ring(box-shadow)이 함께 | 두 방식을 섞음 | 전역 규칙과 같은 outline 한 가지로 맞추고 다른 쪽을 지운다 |

- 입력칸 모양의 테두리는 감싸는 요소(label·form)에, input 자신은 `outline-none`
- 테두리를 아예 없애서 해결하지 않는다. 키보드로 옮겨 다닐 때 어디 있는지 보여야 한다
- 끝났다는 조건: 고친 파일 목록과 원인이 표의 어느 줄인지 적었다

## 4. 완료 기준
- 2단계 화면 전부 `doubles: []`
- 고친 곳을 눌러서·Tab으로 옮겨서 `zoom` 화면으로 테두리 하나인지 확인해 보여 준다
- `pnpm check`, `pnpm test` 통과 (`venture/docs/tech/harness.md`)
