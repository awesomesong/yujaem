# 검토 요청: 방문 분석 도구 선택, 공유 사진·파비콘 (유잼, 2026-12-25 공개)

작업 폴더: /Users/gangsonghui/coding/yujaem/.claude/worktrees/launch-prep (Next.js 16 App Router, cacheComponents, Vercel Hobby, Supabase)
사용자 결정: 방문 분석을 넣는다. Vercel은 Pro가 아니어도(무료 Hobby) 분석이 되어야 한다. 구글도 같이 넣을 수 있는지 물음.

## 1. 분석 도구 후보
- A. Vercel Web Analytics + 구글 애널리틱스(GA4)
- B. Vercel Web Analytics만
- C. Vercel Web Analytics + PostHog(docs/tech/stack.md에 이미 적힌 분석 도구)

부모(Claude)가 확인한 것
- Vercel Hobby: 월 50,000 이벤트(팀의 모든 프로젝트 합산), 넘으면 3일 뒤 7일 수집 중단, 사용자 정의 이벤트 없음(Pro부터), 보기 기간 1개월, 쿠키 없음. 근거 https://vercel.com/docs/analytics/limits-and-pricing
- 기획이 재려는 것(docs/spec.md 조각 9, docs/STATE.md KILL/CONTINUE): 저장 수·원문 클릭 수·7일 재방문율, 검색어·검색 뒤 누른 항목, 본 분야·지역, 내린 깊이, 나가기 전 마지막 행동, 오류
- GA4: 무료, 사용자 정의 이벤트 가능, _ga 쿠키(최대 2년), 구글(미국) 국외 이전, 광고 기능을 꺼야 처리방침의 '맞춤형 광고 없음'을 지킴, 광고 차단으로 빠짐
- 처리방침(docs/legal/privacy.md)은 지금 '분석 도구를 쓰지 않는다'고 씀. 시행일 2026-12-25, 아직 커밋 안 한 수정본이 작업 폴더에 있음
- 패키지 추가·stack.md 변경은 사람 확인, stack.md는 evidence-first로 먼저 바꾼다(CLAUDE.md, docs/anti-patterns.md 코드 절)

## 2. 공유 사진·파비콘
- 지금 Open Graph 사진과 파비콘이 모두 없다(src/app에 opengraph-image·icon 없음, public 폴더 없음)
- 제안: 공유 사진(1200×630) = 흰 바탕에 YUJAEM 워드마크(docs/design/mockups/logo.html, src/components/logo.tsx) + 짧은 문구. 파비콘 = 앱 아이콘(U + 분홍 공 두 개)
- 상세 화면은 행사 사진이 있으면 그 사진을 og:image로(미커밋 src/app/items/[id]/page.tsx), 없으면 사이트 공유 사진으로 돌아감
- 카카오는 OG 사진을 오래 캐시해, 바꾸려면 파일 이름을 바꿔야 한다는 사례가 있음(https://devtalk.kakao.com/t/og/151262). 공개 전에 확정하려 함
- 구현 후보: Next.js 파일 규칙(app/opengraph-image.tsx를 ImageResponse로, 또는 정적 png), app/icon.(svg|png), apple-icon. 문서는 node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/
