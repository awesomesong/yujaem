# 사진 없는 표지 제목은 얼마나 커야 하나

조사일 2026-12-07. 질문: 표지 폭에 비례(12자까지 10.5%, 22자까지 9%, 그 이상 7.7%)로 두면 휴대폰 상세 21px, PC 카드 26px이 되는데 너무 큰가.

## 확인한 것
| 근거 | 연 곳 | 본 것 |
|---|---|---|
| Open Library 글자 표지 | github.com/internetarchive/openlibrary `static/css/components/illustration.css`, `static/css/legacy.css` | 표지 130~175px 폭에 제목은 본문 글자 크기를 그대로 물려받음(`font-size: inherit`), 굵게 키우지 않음. 폭 대비 약 9~11% |
| Material 3 글자 단계 | github.com/material-components/material-web `tokens/versions/v0_192/_md-sys-typescale.scss` (m3.material.io 표는 그림이라 글로 안 읽힘) | Headline Small 1.5rem(24), Title Large 1.375rem(22), Title Medium 1rem(16), Body Large 1rem(16) |
| Apple HIG 글자 단계 | https://developer.apple.com/design/human-interface-guidelines/typography 'iOS, iPadOS Dynamic Type sizes' Large(기본) 표 | Large Title 34, Title 2 22, Title 3 20, Headline 17, Body 17 |
| 유잼 DESIGN.md | `docs/design/DESIGN.md` typography | 상세 제목 `headline-md` 22px, PC 페이지 제목 `headline-display` 32px, 구역 제목 `title-lg` 20px, 카드 제목 `title-md` 15px |
| 쇼핑 앱 실측 | `research/shared-design-traits-top-apps/report.md` | 목록 글자 12~16px, 큰 글자는 배너 그림 안에만 |

## 판단 [추론]
- 휴대폰 카드(약 175px) 18px: 폭 대비 비율이 Open Library와 같고 페이지 제목(22px)보다 작아 괜찮다.
- 휴대폰 상세 21px: 바로 아래 같은 제목이 `headline-md` 22px로 다시 나와, 같은 말이 거의 같은 크기로 두 번 보인다.
- PC 카드 26px: 구역 제목(20px)보다 크고 페이지 제목(32px) 다음으로 큰 글자가 격자에 여러 번 반복된다. 두 디자인 시스템에서 26px은 화면 제목 바로 아래 단계(M3 Headline Small 24 위, HIG Title 1 28 근처)라 카드 안 글로는 크다.
- 글자 단계만 보면 상세·PC가 크지만, 표지는 그림처럼 쓰는 판이라 Spotify처럼 글자·그림을 함께 비례시키는 사례가 더 가깝다(아래 표).

## 글자와 그림을 함께 둔 타일: Spotify '모두 둘러보기' (2026-12-07 open.spotify.com/search 를 열어 DOM 크기를 잼)
| 창 폭 | 타일 | 제목 | 그림 |
|---|---|---|---|
| 좁은 창 | 200×113px | 16px 700, 왼쪽 위 16px 여백 | 정사각 120px(타일 폭 60%), 25° 기울여 오른쪽 아래에서 잘림 |
| 1440 창 | 288×162px | 24px 700 | 정사각 172px(타일 폭 60%) |

- 타일이 커지면 글자(폭의 약 8%)와 그림(폭의 60%)이 **같이** 커진다. 글자 크기에 상한을 두지 않는다.
- 글자 높이 : 그림 크기 = 16 : 120 ≈ 0.13. 유잼 표지는 짧은 제목 10.5% : 그림 84% ≈ 0.125로 거의 같다.
- 유잼 그림은 이미 표지 폭의 84%로 표지와 함께 커진다(DESIGN.md FeedCardTextCover). 글자에만 상한을 두면 PC에서 글자는 작아지고 그림은 그대로라 이 비율이 깨진다 [추론].

## 확인 못 한 것
리디·밀리의서재·왓챠피디아의 표지 없는 항목 실제 화면, Apple Books 기본 표지의 글자 크기.
