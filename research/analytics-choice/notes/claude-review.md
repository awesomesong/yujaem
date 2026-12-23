검토 결과 시작

대상 계획: ~/.cache/hc-reports/plan-launch-analytics-og.md (2026-12-23 점검, 저장소 파일은 고치지 않음, 앱·빌드 실행 안 함)

## 지적

### 1. 높음 · 대상 1 · B안(Vercel만)은 조각 9를 채우지 못함
- 문제: spec.md 조각 9는 "저장·원문 클릭·7일 재방문, 검색어·검색 뒤 누른 항목, 본 분야·지역, 내린 깊이, 나가기 전 마지막 행동, 오류"를 재야 끝난다("이벤트가 분석 도구에 들어오는 것을 확인"). Hobby의 Vercel Web Analytics는 페이지뷰만 받는다. 게다가 방문자 식별값이 24시간 뒤 버려져 7일 재방문도 잴 수 없다. 사용자가 원한 "Pro가 아니어도 분석"이 Vercel에서는 '페이지뷰·유입 경로·기기'까지라는 점을 사용자에게 먼저 알려야 한다.
- 근거:
  - https://vercel.com/docs/analytics/limits-and-pricing 표 "Custom Events | - | Included" (Hobby 칸 비어 있음)
  - https://vercel.com/docs/analytics/custom-events "Custom Events are available on Enterprise and Pro plans"
  - https://vercel.com/docs/analytics/privacy-policy "The lifespan of a visitor session is not stored permanently, it is automatically discarded after 24 hours."
  - docs/spec.md 만드는 순서 표 9행, docs/STATE.md KILL/CONTINUE "저장 수·원문 클릭 수·7일 재방문율을 기록"
- 제안: B안은 후보에서 뺀다. Vercel을 넣는다면 A·C의 보조(페이지뷰)로만.

### 2. 중간 · 대상 1 · Vercel 분석 한도는 팀 전체 합산이고 넘으면 7일 동안 끊김
- 문제: 월 50,000 이벤트는 같은 Vercel 계정의 모든 프로젝트가 함께 쓴다. 넘으면 3일 뒤 7일 동안 수집이 멈추고 Hobby는 추가 구매가 안 된다. STATE.md의 부하 가정(하루 1만 명 × 20화면)이면 하루 만에 넘는다. 지인 20~50명 단계에서는 괜찮지만, 링크가 퍼지는 순간 기록이 끊기는 때가 하필 가장 중요한 때다. C안과 함께 넣으면 페이지뷰를 두 곳에서 세는 중복이기도 하다. next.config.ts의 사진 변환을 끈 이유(팀 공용 무료 한도)와 같은 구조다.
- 근거:
  - https://vercel.com/docs/analytics/limits-and-pricing "events are shared across all projects under the same Vercel account" / "Vercel continues to collect events for 3 days. Collection then pauses for 7 days" / "Hobby teams can't purchase additional events."
  - next.config.ts 주석 "무료 한도(30일 5,000번)를 팀의 모든 프로젝트가 함께 써서"
- 제안: C안을 고르면 Vercel Web Analytics는 넣지 않는다(PostHog가 페이지뷰도 셈). 넣는다면 '보조'로 두고, 넘어서 멈춰도 결정에 쓰는 숫자는 PostHog에서 본다고 정한다.

### 3. 높음 · 대상 1 · 7일 재방문을 재려면 브라우저에 남는 식별값이 꼭 필요하고, 그러면 처리방침 세 곳을 고쳐야 함
- 문제: '쿠키 없는' 방식은 모두 7일 재방문을 잴 수 없다. Vercel은 24시간(지적 1), PostHog 쿠키 없는 모드는 날마다 다른 사람으로 센다. 그래서 C안은 PostHog 기본 저장 방식(`ph_<토큰>_posthog` 쿠키 365일 + localStorage)을 써야 하고, GA4(A안)는 `_ga` 쿠키 2년을 쓴다. 지금 처리방침(작업 폴더 수정본)과 부딪히는 곳: ① 2절 "분석 도구와 광고 도구를 쓰지 않습니다" ② 9절 "유잼은 아래 쿠키와 브라우저 저장 공간만 씁니다"(표에 분석 쿠키 없음) ③ 6절 수탁자·7절 국외 이전 표(PostHog Inc.나 Google LLC 없음. PostHog Cloud는 US와 EU(프랑크푸르트)뿐이라 어느 쪽이든 국외 이전).
- 근거:
  - https://posthog.com/tutorials/cookieless-tracking "Users that do not give cookie consent appear as different people each day." / "hash(team_id, daily_salt, ip_address, user_agent, hostname)"
  - https://posthog.com/docs/libraries/js/persistence "By default, PostHog uses `localStorage+cookie` persistence." / "expires after `365` days"
  - https://support.google.com/analytics/answer/11397207 `_ga` "Used to distinguish users." 기본 만료 "2 years"
  - https://posthog.com/docs/privacy/data-storage EU는 "hosted on servers based in Frankfurt", 다른 지역 언급 없음
  - docs/legal/privacy.md(작업 폴더) 61줄 2절, 117줄 9절, 86~105줄 6·7절
- 제안: C안을 고르면 처리방침에 넣을 것: 수집 도구 이름(PostHog), 수집 회사(PostHog Inc.), 항목(쿠키 식별값, 본 화면 주소, 누른 버튼·항목, 내린 깊이, 기기·브라우저, 국가/도시 추정 등 실제 보낼 것만), 목적(서비스 개선 통계), 보유 기간(무료 요금제 보관 1년, 근거 https://posthog.com/pricing "The Free plan keeps events for 1 year"), 거부 방법(쿠키 막기·지우기, 가능하면 화면 안의 '통계 끄기'). 1-2절 표에도 한 줄 추가. 다른 방법으로 '로그인 회원만 DB(Supabase)로 재방문 집계'가 있으나, 로그인 전 둘러보는 대부분의 방문자는 빠진다.

### 4. 높음 · 대상 1 · 처리방침 시행일(2026-12-25)과 분석 켜는 날을 맞춰야 함
- 문제: 처리방침은 12-25에 첫 판으로 시행된다. 분석 코드가 켜지는 배포가 처리방침 수정보다 먼저 나가면, 시행 중인 처리방침이 사실과 다르게 된다(2절 "쓰지 않습니다"). 공개 뒤에 넣으면 13절대로 미리 알리고 바뀌기 전과 후를 비교해 보여야 한다. 공개 전에 넣으면 첫 판에 함께 넣어 변경 안내 없이 끝난다.
- 근거: docs/legal/privacy.md 13절 "처리하는 항목이나 목적이 바뀌는 등 이용자에게 중요한 변경이면 바뀌기 전과 후를 나란히 비교해 보여 드립니다"
- 제안: 12-25 전에 넣을 거면 분석 코드와 처리방침 수정을 같은 PR·같은 배포에 묶는다. 일정이 빠듯하면 공개 때는 분석 없이 내고(2절 그대로), 공개 뒤 처리방침 변경 안내(7일 전 공지 등 13절 절차)와 함께 켜는 것을 사용자에게 선택지로 보인다. 조각 9 완료 기준은 둘 다 채울 수 있다.

### 5. 중간 · 대상 1 · 검색어가 주소(`?q=`)에 있어 페이지뷰와 함께 분석 회사로 감
- 문제: 피드 검색은 `/?q=검색어` 주소를 쓴다(src/app/page.tsx). 페이지뷰를 자동으로 세는 도구(Vercel·GA4·PostHog 모두)는 기본으로 주소를 보낸다. 처리방침은 검색어가 가는 곳을 OpenAI·검색 기억·접속 기록만으로 적었고, 검색 칸에 개인정보가 들어갈 수 있다고 스스로 경고한다. GA 약관은 구글이 개인을 알아볼 수 있는 정보를 보내지 못하게 한다. 조각 9가 '검색어'를 재려 하므로 검색어를 보낼지, 보내면 어떻게 적을지 정해야 한다.
- 근거:
  - https://vercel.com/docs/analytics/privacy-policy 저장 항목 "URL" / "Query Params (Filtered)", https://vercel.com/docs/analytics/redacting-sensitive-data `beforeSend`로 `url.searchParams.delete('secret')`
  - https://marketingplatform.google.com/about/analytics/terms/us/ 7절 "to Google that Google could use or recognize as personally identifiable information."
  - docs/legal/privacy.md 53줄 "검색 칸에 이름·전화번호·주소·건강 정보처럼 … 쓰지 마세요"
- 제안: 페이지뷰 주소에서 `q`를 지우고(Vercel은 `beforeSend`, PostHog는 보내기 전 가공 옵션. PostHog 쪽 정확한 옵션 이름은 이번에 확인 못 함), 검색어는 '검색' 이벤트의 속성으로 따로 보낸다. 처리방침 1-2절 검색어 줄과 7절에 '분석 도구(PostHog)로도 보냄, 보관 기간'을 넣는다. GA4를 쓰면 검색어를 보내지 않는 쪽이 약관 위험이 적다.

### 6. 중간 · 대상 1 · A안(GA4)의 추가 위험과 할 일
- 문제: (1) docs/tech/stack.md 분석 줄은 PostHog다. GA4와 `@vercel/analytics`는 둘 다 stack.md에 없는 외부 서비스라, anti-patterns 코드 절대로 stack.md부터 evidence-first로 바꾸고 사람 확인을 받아야 한다. (2) `_ga` 쿠키 2년. (3) 구글 '데이터 공유 설정' 중 'Google products & services'를 켜면 구글이 데이터를 자기 목적에도 분석한다. 처리방침 2절 "다른 회사가 유잼에서 이런 정보를 모으도록 허용하지도 않습니다"를 지키려면 모두 꺼야 한다. (4) GA 약관이 GA 사용과 수집 방식 공개를 요구한다. (5) 탐색·유입경로 보고서는 보관 기간(2개월 또는 14개월) 설정을 받는다. 기본 표준 보고서는 영향 없음. (6) 행태정보 처리방침 기재 항목: 2024년 작성지침 개정이 제3자가 가져가는 행태정보에 '수집도구 명칭, 수집 사업자, 도구 종류, 항목, 목적, 거부방법'을 적게 했다는 2차 자료가 있다(원문은 확인 못 함).
- 근거:
  - docs/tech/stack.md 186줄 "분석 | PostHog", docs/anti-patterns.md 29줄 "`docs/tech/stack.md`에 없는 라이브러리·외부 서비스 더하기. 필요하면 stack.md부터 바꾼다"
  - https://support.google.com/analytics/answer/1011397 "When you turn this setting ON, Google can access and analyze data to better understand online behavior and trends."
  - https://marketingplatform.google.com/about/analytics/terms/us/ "You must disclose the use of Google Analytics, and how it collects and processes data."
  - https://support.google.com/analytics/answer/7667196 "2 months" 또는 "14 months", "the data retention setting does not affect standard aggregated reports"
  - 2차 자료: 검색 요약 속 신&김 뉴스레터 https://www.shinkim.com/newsletter/2024/Healthcare/2024061/02.pdf (본문은 직접 열지 못함)
- 제안: A안을 고르면 위 6가지를 '해야 할 일'에 넣는다. 다만 C안이 이미 stack.md에 있고, 사용자 정의 이벤트·재방문(retention)을 한 곳에서 보므로 GA4를 따로 넣을 까닭이 약하다. 사용자가 '구글도 같이'를 원한 이유(익숙함, 검색 유입 확인 등)를 물어보고, 검색 유입이면 이미 STATE 숙제에 있는 구글 서치 콘솔로 충분한지 같이 보인다.

### 7. 중간 · 대상 1 · C안(PostHog)을 고를 때 구현 주의
- 문제와 할 일:
  - 패키지 추가(`posthog-js`)는 사람 확인 대상이다. 설정 파일은 `instrumentation-client.ts`, `defaults` 날짜를 쓴다는 것이 공식 Next.js 안내다.
  - 광고 차단을 피하는 Next rewrites 역방향 프록시 안내는 `skipTrailingSlashRedirect: true`도 함께 켜라고 한다. 이 설정은 사이트 전체의 끝 슬래시 리다이렉트를 끄므로, 새로 만든 sitemap·canonical 주소와 겹쳐 잡히는지 확인해야 한다.
  - 로그인 회원에게 `identify()`로 Supabase 회원번호를 붙이면 계속 남는 식별자가 되어 처리방침 항목이 늘어난다. 처음에는 붙이지 않거나 처리방침에 적는다.
  - 세션 녹화(무료 월 5,000개)와 자동 클릭 수집은 검색 칸 입력·화면 글자를 담을 수 있으니 처음에는 끄고 조각 9의 이벤트만 직접 보내는 쪽이 처리방침을 짧게 지킨다. 다만 PostHog의 자동 수집·녹화 끄는 옵션 이름은 이번에 열어 확인하지 못했다.
  - 무료 월 100만 이벤트이고, '청구 한도'에 닿으면 수집을 멈춘다. 카드 없이 무료 한도를 넘으면 어떻게 되는지는 확인 못 함.
  - 외부 출처처럼 인터페이스 뒤에 두라는 CLAUDE.md 규칙에 맞춰, 화면 코드는 `track(이름, 속성)` 같은 우리 함수만 부르고 테스트에서는 가짜를 쓴다.
- 근거:
  - https://posthog.com/docs/libraries/next-js "instrumentation-client.ts", `defaults: '2026-08-30'`, 역방향 프록시 안내와 `skipTrailingSlashRedirect: true`
  - https://posthog.com/tutorials/cookieless-tracking "a persistent distinct ID is considered Personal Data under GDPR"
  - https://posthog.com/pricing 무료 "1,000,000 events", "5,000 recordings", "At the limit, PostHog stops ingesting that product's data."
  - src/lib/security-headers.ts: CSP는 `frame-ancestors 'none'`만이라 분석 스크립트를 막지 않음(확인함)

### 8. 높음 · 대상 2 · 사진 없는 상세 화면은 사이트 공유 사진으로 돌아가지 않을 가능성이 큼
- 문제: 계획은 "없으면 사이트 공유 사진으로 돌아감"이라 했지만, 미커밋 src/app/items/[id]/page.tsx는 사진이 없을 때 `openGraph`를 `images` 없이 통째로 정한다. Next 16.5 소스를 보면 화면의 `openGraph`는 위(layout·루트 파일)에서 정한 openGraph를 그대로 덮어쓰고, 파일 규칙 사진(`app/opengraph-image.png`)은 '그 파일이 있는 구간'을 합칠 때만 붙는다. 그래서 루트에 사진 파일을 두어도 `/items/[id]`의 사진 없는 항목은 og:image가 빠진다(카카오 미리보기에 사진 없음). 소스를 읽어 확인했고, 빌드해서 <head>를 본 것은 아니다.
- 근거:
  - node_modules/next/dist/lib/metadata/metadata-resolution-primitives.js `case 'openGraph': newResolvedMetadata.openGraph = … resolveOpenGraph(metadata.openGraph, …)` (덮어쓰기), `mergeStaticMetadata`의 "file based metadata is specified and current level metadata openGraph.images is not specified"
  - node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/opengraph-image.md "A page's explicit `openGraph.images` … overrides the corresponding `opengraph-image` … file. This includes files in the same segment and images inherited from parent segments."
  - src/lib/site.ts 주석 "layout의 openGraph를 통째로 덮으므로(얕은 합침)"
- 제안: 상세 화면은 사진이 없을 때도 `images`에 사이트 공유 사진 주소를 직접 넣는다(정적 파일이면 `public/`가 없으니 주소를 고정하는 방법을 정해야 함: 예 `app/opengraph-image.png`가 만드는 주소를 쓰지 말고 고정 경로 파일을 두거나, `OPEN_GRAPH_BASE`에 기본 images를 넣는 방법). 구현 뒤 `next build && next start`로 사진 있는/없는 항목 각각의 <head> og:image를 확인하는 테스트를 넣는다.

### 9. 중간 · 대상 2 · ImageResponse보다 정적 PNG가 맞음(글꼴·번들·cacheComponents)
- 문제: 공유 사진에 '짧은 한국어 문구'가 들어간다. ImageResponse는 woff2를 못 읽고(ttf·otf·woff만), 번들 500KB 한도가 있다. 저장소의 Pretendard Bold.otf는 약 1.5MB, 가변 ttf는 약 6.7MB라 글꼴을 줄이는(subset) 작업이 필요하다. 또 인터넷의 ImageResponse 예제는 `export const runtime = 'edge'`를 자주 쓰는데 cacheComponents에서는 `runtime` 내보내기가 금지다. 사진은 날마다 바뀌지 않으므로 코드로 만들 이유가 없다. 워드마크는 SVG 경로라 브라우저에서 docs/design/mockups/logo.html을 1200×630으로 찍으면 글꼴 문제 없이 시안과 똑같다.
- 근거:
  - node_modules/next/dist/docs/app/api-reference/functions/image-response.md "Only `ttf`, `otf`, and `woff` font formats are supported." / "Maximum bundle size of `500KB`."
  - node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md "Cache Components requires the Node.js runtime and does not support the `runtime` route segment config."
  - opengraph-image.md: 정적 파일은 `.jpg/.png/.gif`, 8MB 넘으면 빌드 실패, `opengraph-image.alt.txt`로 og:image:alt
- 제안: `app/opengraph-image.png`(1200×630) + `opengraph-image.alt.txt`(예: "유잼 YUJAEM 로고와 한 줄 소개"). 문구는 사용자 확인을 받는다(CLAUDE.md '질문 먼저'). 원본 시안 파일을 docs/design/에 함께 둔다.

### 10. 중간 · 대상 2 · 카카오 캐시와 비율
- 문제: (1) 카카오 직원 답은 '같은 사진 경로면 카카오 서버와 앱에 캐시되니 파일 이름을 바꾸거나 캐시 버스팅하라'다. Next 파일 규칙은 사진 주소 끝에 생성 값(`?<generated>`)을 붙인다. 내용이 바뀌면 주소가 바뀌므로 '파일 이름 바꾸기'를 따로 할 필요가 줄어든다(빌드 결과로 확인 필요). 다만 '페이지 미리보기 정보' 캐시는 별개라 STATE 숙제의 [카카오톡 URL 메타정보 관리] 초기화는 그대로 필요하다. (2) 비율: 1200×630(1.91:1)은 카카오의 허용 비율(1:1, 2:1, 4:3)과 달라 자동으로 잘릴 수 있다는 카카오 포럼 글이 있다(공식 문서 원문은 못 찾음).
- 근거:
  - https://devtalk.kakao.com/t/og/151262 직원 답 "파일명을 변경하거나 Cache Busting 처리를 통해 다른 이미지 경로를 사용하도록 수정하셔야 합니다."
  - https://developers.kakao.com/docs/ko/tool/common "URL의 OG 태그를 변경한 경우, 카카오 서버에 캐시된 스크랩 미리보기 정보를 초기화해야 이후 공유 시 변경 내용이 반영됩니다."
  - opengraph-image.md `<meta property="og:image" content="<generated>" />`, metadata-resolution-primitives.js 주석 "turbopack appends a hash to all images"
  - 비율: 검색 요약 속 카카오 포럼 https://devtalk.kakao.com/t/og-image-800x400/147559 · https://devtalk.kakao.com/t/scrap-url/116202 (원문 직접 열지 않음, "허용 범위(1:1, 2:1, 4:3)를 넘어 서는 경우 … 자동 crop")
- 제안: 1200×630을 유지하되 로고·문구를 가운데 약 1100×550(2:1) 안쪽, 더 안전하게는 가운데 정사각 근처에 몰아 카카오·페북 양쪽에서 잘려도 보이게 한다. 공개 PR 합친 뒤 카카오 도구로 실제 미리보기를 확인한다(이미 숙제에 있음).

### 11. 중간 · 대상 2 · 파비콘은 '앱 아이콘' 하나가 아니라 시안의 작은 크기 변형을 써야 함
- 문제: docs/design/mockups/logo.html에는 아이콘이 크기별로 다르다. 앱 아이콘 `icon()`은 32px 이하에서 획 14·공 10.5로 굵어지고, 브라우저 탭용 `fav`는 둥근 모서리(rx 22)·획 16·공 12로 따로 그렸다. 계획은 "파비콘 = 앱 아이콘(U + 분홍 공 두 개)"으로만 적어 이 변형을 놓칠 수 있다. 또 Next 규칙상 `favicon`은 .ico만, `apple-icon`은 jpg·png만 된다.
- 근거:
  - logo.html 150~153줄 `const tiny=size<=32, sw=tiny?14:11, r=tiny?10.5:9;`, 166줄 `const fav=`<svg viewBox="0 0 100 100"><rect … rx="22" …`
  - node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/app-icons.md 표: favicon `.ico`, icon `.ico .jpg .jpeg .png .svg`, apple-icon `.jpg .jpeg .png`; "`sizes="any"` is added to icons when the extension is `.svg`"
- 제안: `app/icon.svg` = 시안의 탭용 `fav`, `app/apple-icon.png`(180×180) = 시안 `icon()` 큰 크기(정사각, 모서리는 기기가 깎는다고 보는 게 보통이나 iOS 공식 근거는 이번에 확인 못 함), 필요하면 `app/favicon.ico`(32·16). `manifest`는 이번 범위가 아니면 넣지 않는다.

### 12. 낮음 · 대상 2 · 바탕색이 서로 다름(사용자에게 보여 고르게)
- 문제: 공유 사진은 '흰 바탕', 아이콘은 시안대로 연분홍 `#FAE9FC` 바탕이고, 브라우저 `themeColor`는 `#FFFFFF`다. 일부러 그런 거면 괜찮지만 사용자가 보는 디자인이라 추정으로 정하면 안 된다.
- 근거: logo.html `function icon(size, bg='#FAE9FC', …)`, src/app/layout.tsx `themeColor: "#FFFFFF"`, CLAUDE.md "사용자가 보거나 겪는 것(화면, 문구, … 디자인)은 쓰기 전에 질문한다"
- 제안: 공유 사진 1~2안과 아이콘을 한 화면에 나란히 놓은 완성 시안으로 사용자에게 고르게 한다.

### 13. 낮음 · 대상 2 · 상세 화면의 출처 사진을 og:image로 쓸 때
- 문제: 화면에는 '출처가 허락한 사진만' 보인다. og:image로 걸면 카카오·페이스북 서버가 그 사진을 가져가 캐시한다. 허락 범위가 '우리 화면에 보이기'만인지, 공유 미리보기까지인지 출처마다 다를 수 있다. 출처 사진 서버가 외부 요청을 막으면 카카오 미리보기가 사진 없이 나온다.
- 근거: docs/spec.md 수용 조건 4 "사진(출처가 허락한 것만)", docs/anti-patterns.md "이용 약관이 허락하는 범위만", 검색 요약 속 카카오 안내 "외부 접근이 불가능한 경우 이미지 스크랩에 실패할 수 있다"(원문 직접 열지 않음)
- 제안: 사진을 쓰는 출처(src/lib/image-hosts.ts 목록)의 허락 범위를 research/auto-collection-sources 근거에서 한 번 확인하고, 막히는 출처는 사이트 사진으로 돌린다(지적 8의 기본값과 같은 길).

## 확인 못 함
- 개인정보 보호법 제30조 원문(law.go.kr 본문이 불러와지지 않음)과 개인정보보호위원회 「개인정보 처리방침 작성지침」(2024·2026) 원문. 행태정보 기재 항목은 2차 자료로만 봄
- PostHog: 보내기 전 가공(주소에서 q 지우기) 옵션 이름, 자동 수집·세션 녹화 끄는 옵션 이름, 카드 없이 무료 한도를 넘을 때 동작, US Cloud의 물리적 위치
- 카카오 공식 OG 사진 권장 크기·비율(공식 문서에서 찾지 못함, 포럼 글만)
- iOS 홈 화면 아이콘 모서리·크기 공식 근거
- 지적 8과 10의 Next 동작은 소스·문서로만 확인했고 빌드해서 <head>를 보지 않음

## 추천
- 1: C안(PostHog, 기본 쿠키+localStorage 저장, 세션 녹화·자동 수집 끄고 조각 9 이벤트만 직접 보냄, 페이지뷰 주소에서 q 제거) + Vercel Web Analytics는 넣지 않음. 이유: B는 사용자 정의 이벤트와 7일 재방문이 Hobby에서 불가능하고, A는 stack.md 밖 서비스 두 개와 2년 쿠키·구글 데이터 공유 위험을 더하는데 C가 이미 stack.md에 있고 무료 100만 이벤트·1년 보관으로 조각 9를 한 곳에서 다 잰다. 처리방침 2·6·7·9절과 1-2절을 같은 배포에서 고치고, 12-25 전에 못 맞추면 공개 뒤 13절 절차로 켜는 선택지를 사용자에게 보인다.
- 2: 정적 `app/opengraph-image.png`(1200×630, 가운데 2:1 안전 영역, alt.txt) + `app/icon.svg`(시안의 탭용 변형) + `app/apple-icon.png`(180), 상세 화면은 사진이 없을 때 사이트 사진을 `images`에 직접 넣음. 이유: 한국어 글꼴·500KB·cacheComponents runtime 제약을 피하고, Next가 붙이는 생성 값으로 카카오 사진 캐시 문제가 줄며, 지금 코드대로면 사진 없는 상세 화면은 og:image가 빠지기 때문.

## 출처
- https://vercel.com/docs/analytics/limits-and-pricing
- https://vercel.com/docs/analytics/privacy-policy
- https://vercel.com/docs/analytics/custom-events
- https://vercel.com/docs/analytics/redacting-sensitive-data
- https://posthog.com/pricing
- https://posthog.com/docs/libraries/next-js
- https://posthog.com/docs/libraries/js/persistence
- https://posthog.com/tutorials/cookieless-tracking
- https://posthog.com/docs/privacy/data-storage
- https://support.google.com/analytics/answer/11397207
- https://support.google.com/analytics/answer/7667196
- https://support.google.com/analytics/answer/1011397
- https://marketingplatform.google.com/about/analytics/terms/us/
- https://devtalk.kakao.com/t/og/151262
- https://developers.kakao.com/docs/ko/tool/common
- 2차(검색 요약만): https://devtalk.kakao.com/t/og-image-800x400/147559 , https://devtalk.kakao.com/t/scrap-url/116202 , https://www.shinkim.com/newsletter/2024/Healthcare/2024061/02.pdf
- 저장소: docs/spec.md, docs/STATE.md, docs/tech/stack.md, docs/legal/privacy.md(작업 폴더 수정본), docs/anti-patterns.md, src/app/layout.tsx, src/app/items/[id]/page.tsx(미커밋), src/lib/site.ts, src/lib/security-headers.ts, docs/design/mockups/logo.html, src/components/logo.tsx, node_modules/next/dist/docs(metadata·image-response·cacheComponents), node_modules/next/dist/lib/metadata/metadata-resolution-primitives.js

검토 결과 끝 | 지적 13건
