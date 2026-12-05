# 움직임

값은 `DESIGN.md` YAML의 `motion`.

## 움직이는 것은 다섯 가지뿐
| 상황 | 토큰 | 방식 |
|---|---|---|
| 메시지 나오기 | text-reveal | 말풍선 안에서 한 글자씩. 탭하면 즉시 전체 표시 |
| 표정 이모티콘 나옴 | state-change | 채팅방에 페이드로 나타남 |
| 시트 열림 | surface-enter | 아래에서 올라오며 나타남(도움, 교정 시트, 결제 화면) |
| 닫힘 | surface-exit | 열림보다 짧게 |
| 화면 사이 이동 | surface-enter | 다음 화면이 옆에서 부드럽게 밀려 들어옴(채팅방 고르기 → 에피소드 고르기 → 채팅방 등) |

## 하지 않는 것
- 튀는(bounce·elastic) 효과, 화면 흔들기, 반짝이 입자
- 너비·높이·위치(top/left) 애니메이션. `transform`과 `opacity`만
- 자동 재생이 끝날 때까지 기다리게 하기(항상 탭으로 건너뛰기)

## 줄인 움직임
`prefers-reduced-motion: reduce`이면 메시지는 한 번에 표시, 페이드는 0ms.

