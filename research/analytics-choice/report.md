# 방문 분석 도구 고르기 (조각 9)

조사일 2026-12-23. 사용자 결정: 방문 분석을 넣는다, Vercel은 Pro가 아니어도(무료 Hobby) 되어야 한다. **도구와 켜는 시점은 아직 사용자가 정하지 않았다.** 원자료: `notes/question.md`(검토에 넘긴 질문), `notes/claude-review.md`(Claude 검토, 지적 13건), `notes/codex-review.md`(Codex 검토, 지적 11건).

## 후보와 두 검토의 추천
| 안 | 내용 | Claude | Codex |
|---|---|---|---|
| A | Vercel Web Analytics + GA4 | 비추천(스택 밖 서비스 둘, 2년 쿠키, 구글 데이터 공유 설정) | 두 대시보드를 꼭 원할 때만 |
| B | Vercel Web Analytics만 | 빼야 함(조각 9를 못 잼) | 25일 공개 때만 조건부 |
| C | PostHog(+Vercel) | **추천**: PostHog만, Vercel은 넣지 않음 | 스택 결정 유지를 중시하면 적합 |
| D | GA4만 | (질문에 없었음) | **추천**(공개 뒤): 결정적으로 안 될 이유 없음 |

## 두 검토가 같이 확인한 사실
- Vercel Hobby Web Analytics: 월 5만 이벤트(같은 팀 모든 프로젝트 합산), 넘으면 3일 뒤 7일 수집 중단, 사용자 정의 이벤트 없음(Pro부터), 방문자 식별값은 24시간 뒤 버려짐 → 저장·원문 클릭·7일 재방문을 잴 수 없다. https://vercel.com/docs/analytics/limits-and-pricing · https://vercel.com/docs/analytics/privacy-policy
- 7일 재방문을 재려면 브라우저에 남는 식별값(쿠키)이 필요하다: GA4 `_ga` 최대 2년(https://support.google.com/analytics/answer/11397207), PostHog 기본 쿠키+localStorage 365일(https://posthog.com/docs/libraries/js/persistence).
- 검색어가 주소(`/?q=`)에 있어 페이지 조회를 자동으로 세면 검색어가 분석 회사로 간다. GA4는 `q`를 사이트 검색으로 자동 수집하고, 약관이 개인을 알아볼 수 있는 정보 전송을 금지한다. 주소에서 `q`를 지우고 필요하면 따로 정한 이벤트로 보낸다.
- GA4를 쓰면 광고 기능·Google 신호·데이터 공유를 끈다(처리방침 2절 '맞춤형 광고 없음'). PostHog를 쓰면 자동 수집·세션 녹화를 끄고 조각 9 이벤트만 보낸다(무료 월 100만 이벤트, 1년 보관 https://posthog.com/pricing).

## 넣을 때 할 일
1. 사용자에게 도구(A~D)와 켜는 시점을 받는다. `docs/tech/stack.md`의 분석 줄은 PostHog라, GA4로 가면 stack.md부터 evidence-first로 바꾸고 STATE.md 결정 표를 맞춘다.
2. 지표 정의를 먼저 정한다(Codex 지적 5): 저장 성공 1회, 원문 클릭(항목 ID·출처), 7일 재방문(첫 방문 다음 날부터 7일 안), 검색 뒤 클릭, 본 분야·지역, 피드 깊이(마지막으로 본 카드 순번), 마지막 행동, 오류는 Sentry와 나눔.
3. 처리방침(`docs/legal/privacy.md`)을 **분석 코드와 같은 배포에서** 고친다: 2절 '분석 도구를 쓰지 않습니다', 1-2절 표, 6절 맡긴 곳, 7절 국외 이전(Google LLC 또는 PostHog Inc., 미국/EU), 9절 쿠키 표와 거부 방법. 처리방침 첫 판 시행(2026-12-25) 뒤에 켜면 13절대로 바뀌기 전과 후를 비교해 미리 알린다.
4. 만 14세 미만도 로그인 없이 쓰므로, 동의를 받는 방식이면 아동 처리 기준을 먼저 정한다(Codex 지적 4). 법적 근거가 충분한지는 두 검토 모두 확인 못 함.
5. 패키지(`posthog-js` 또는 GA 스크립트·`@next/third-parties`)는 사람 확인 뒤 추가하고, 화면 코드는 `track(이름, 속성)` 같은 우리 함수 뒤에 둔다(테스트는 가짜).
6. 검사: 주소에 `q`가 실리지 않는지, 이벤트가 분석 도구에 들어오는지(조각 9 '끝났다는 점검').

## 확인 못 함
개인정보보호위원회 처리방침 작성지침 원문의 행태정보 기재 항목, PostHog 주소 가공·자동 수집 끄는 옵션 이름, 실제 계정의 계약 조건.
