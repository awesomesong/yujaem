# 분야 탭을 떠 있는 유리 막대로: 근거

조사일 2026-12-13. 창업자가 시안 `docs/design/mockups/glass-tabs/index.html`의 B(떠 있는 유리 막대)를 골랐다. 이 문서는 그 모양을 웹에서 만들 때 따를 근거를 모은다.

## 공식 문서 (이번에 연 페이지)
| 무엇 | 문서가 말하는 것 | URL |
|---|---|---|
| 유리를 어디에 쓰나 | 리퀴드 글래스는 탭 막대·사이드바 같은 조작·이동 요소를 위한 층이고, 내용 층 위에 떠서 아래 내용이 스크롤되며 비쳐 보이게 한다. 내용 층에는 쓰지 말고, 직접 만든 조작 요소에는 아껴서 가장 중요한 요소에만 쓴다 | https://developer.apple.com/design/human-interface-guidelines/materials |
| 흐림 | `backdrop-filter`는 요소 뒤쪽에 흐림 등을 적용하므로 요소 바탕이 투명하거나 반투명해야 보인다. Baseline 2024. 조상에 opacity<1, filter, mask, backdrop-filter 등이 있으면 그 경계에서 효과가 끊긴다 | https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter |
| 브라우저 | Safari 18부터 접두사 없이, 9~17은 `-webkit-`. Chrome 76, Firefox 103 | https://github.com/mdn/browser-compat-data/blob/main/css/properties/backdrop-filter.json |
| 위에 붙기 | `position: sticky`는 top 같은 값이 있어야 붙고, 스크롤 장치(overflow가 visible이 아닌 것)를 가진 가장 가까운 조상을 기준으로 붙는다 | https://developer.mozilla.org/en-US/docs/Web/CSS/position |
| 움직임 줄이기 | `prefers-reduced-motion: reduce`는 사용자가 불필요한 움직임을 줄여 달라고 한 것이다. 움직임 애니메이션을 줄이거나 다른 것으로 바꾼다 | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion |
| 글자 대비 | 글자는 4.5:1 이상. 실제로 그려지는 바탕에 대해 잰다 | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum |

## 실사례 (GitHub, 2026-12 기준)
| 저장소 | 무엇 |
|---|---|
| lvlrSajjad/react-native-blur-overlay (★101) | React Native용 리퀴드 글래스·흐림 판과 탭 막대 |
| CNDY1390/liquid-glass-surfaces (★13) | 웹용 iOS 26식 유리 탭 막대, WebGL2 굴절 |
| kagantemizkan/expo-android-glass-view (★25) | 안드로이드용 유리 탭 막대 |

웹 실사례는 별이 적다. 굴절까지 하려면 WebGL이나 SVG 필터가 필요한데 사파리에서 안 되거나 무거워, 우리는 흐림 + 반투명 + 테두리 빛만 쓴다.

## 우리가 정한 것
- 유리는 분야 막대 하나에만(애플 '아껴서, 조작 요소에만'). 카드·판·버튼에는 쓰지 않는다
- 막대 바탕은 흰색 반투명이라 아래가 어떤 그림이어도 글자 대비가 흰 바탕에 가깝다

## 탭 크기 (2026-12-13)
| 출처 | 막대 높이 | 아이콘 | 이름 |
|---|---|---|---|
| iOS 26 떠 있는 탭 막대를 다시 만든 [ryanashcraft/fabbar](https://github.com/ryanashcraft/fabbar) `Sources/FabBar/Internal/Constants.swift` (별 369, 2026-03 갱신, "iOS 26 탭 막대에 맞춘 값"이라고 밝힘) | 62pt, 유리 안쪽 2pt | 칸 28pt, SF Symbol 18pt | 10pt |
| 애플 HIG Tab bars (https://developer.apple.com/design/human-interface-guidelines/tab-bars) | iPhone 치수는 없음. 68pt는 tvOS | - | - |

우리 막대는 높이 약 90px(칸 44px + 이름 13px + 안쪽 여백)이라 iOS의 1.5배였고, 탭 폭이 78px로 고정이라 '전시·공연'처럼 굵은 긴 이름이 고른 표시 밖으로 나갔다. 그래서 아이콘 28px(휴대폰)·32px(PC), 막대 안쪽 4px, 탭 폭은 이름 + 좌우 10px(최소 56px)로 바꿨다. 고른 표시를 양끝이 둥근 알약(rounded-full)으로 두면 짧은 이름은 동그라미, 긴 이름은 길쭉한 알약이 되어 모양이 달라 보였다. 폭을 모두 같게(84px) 하면 짧은 이름 사이가 너무 벌어졌다. 그래서 폭은 이름 길이대로 두고 고른 표시를 모서리 20px 둥근 네모로 바꿔, 폭이 달라도 같은 모양으로 보이게 했다(사용자 결정). 이름은 iOS 10pt까지 줄이지 않고 13px로 둔다: 3D 아이콘 아래 한글 두세 글자를 읽기 위해서다.

고른 표시 바탕(`glass-pill`)과 막대의 대비는 1.1:1이다. 고른 상태는 굵은 이름(검은 그림 위에서도 7.5:1)으로도 알 수 있어, 바탕 표시는 보조로 둔다(WCAG 1.4.11은 상태를 알아보는 데 꼭 필요한 표시에만 3:1을 요구한다: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). 테두리는 유리 느낌을 해쳐 넣지 않는다(사용자 결정).

## 확인 못 한 것
- 반투명 막대 위 글자 대비는 아래로 지나가는 그림에 따라 달라진다. verify에서 진한 표지 위로 막대가 지날 때를 따로 잰다
- 애플 탭 막대 문서(https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)는 읽었지만 iPhone 탭 막대 치수는 없다. iOS 값은 fabbar로만 확인했다
- 무신사 앱의 분야 탭 치수: 공개 자료가 없고 앱을 직접 재지 못했다
