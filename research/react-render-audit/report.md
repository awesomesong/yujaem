# 유잼 화면별 React 렌더링 점검

대상 `b60cd73` · Next.js 16.5.0 · React 19.3.1 · [빌드 기록](notes/build.md)

홈은 전체를 브라우저에서 그리는 화면이 아니다. 공통 HTML을 먼저 보내고 지역·검색 조건에 따른 결과를 서버에서 이어 보낸다. 요청별로 달라지는 내용을 고려하면 렌더링 방식을 바꿀 근거는 아직 없다. 비회원의 로그인 창 첫 열기에 쓴 React 렌더 시간은 중앙값 3.7ms였다. 모바일 시뮬레이션에서 홈 LCP 중앙값은 9.11초였다. 홈 3회와 상세 1회 모두 같은 유형의 표지 이미지가 LCP 요소였다.

## 화면과 빌드 결과

`next.config.ts:10`에서 Cache Components를 켰다. ◐는 부분 사전 렌더링(PPR)이다. 빌드 때 생성한 HTML(SSG에 해당)과 요청 시 서버가 스트리밍하는 부분(SSR)이 공존한다. 표시된 재검증 1시간·만료 1일은 정적 결과에 해당한다. ISR은 캐시된 결과를 다시 생성하는 방식이지 사용자별 목록을 1시간 고정한다는 뜻이 아니다. `use client`는 자바스크립트 경계다. 첫 방문에는 HTML을 받아 상호작용을 연결하고, 이후 이동 때 클라이언트 컴포넌트는 브라우저에서 렌더링한다(CSR).

아래 위치는 `src/` 기준이다. 공통 `app/layout.tsx:41`이 세션 Promise를 넘기고 `components/saves-provider.tsx:219`에서 소비한다. `lib/supabase/server.ts:22-23`은 요청과 쿠키를 읽는다.

| 화면·경로 | 빌드 | 근거와 적합성 |
|---|---|---|
| 홈·피드 `/`, 검색 `/?q=…` | ◐ | `app/page.tsx:20-38,62-67` 검색 조건·지역 쿠키를 읽고 결과만 별도 Suspense로 분리. `lib/feed-db.ts:281-283` 지역 목록만 `hours` 캐시. 개인 조건과 공용 데이터가 구분된다. |
| 상세 `/items/[id]` | 표에 기호 없음, 1h/1d | `app/items/[id]/page.tsx:26-44` 매개변수를 기다려 본문과 메타데이터에서 같은 조회를 공유. `lib/feed-db.ts:168,187` 요청별 DB와 책의 지역을 사용한다. ID별 완전 정적 생성으로 분류할 수 없다. |
| 저장 `/saved` | ◐ | `app/saved/page.tsx:24-53` 정렬·현재 사용자 확인 후 저장 목록 조회. 사용자별 응답이 필요하다. |
| 계정 `/account`, 탈퇴 `/account/withdraw` | ◐ | `app/account/page.tsx:20`, `app/account/withdraw/page.tsx:56-61` 세션과 저장 개수에 의존한다. 비회원은 홈으로 이동한다. |
| 개인정보 `/privacy`, 약관 `/terms` | ◐ | `app/privacy/page.tsx:9`, `app/terms/page.tsx:9` 고정 문서와 공통 레이아웃을 함께 사용. 문서 자체는 정적이지만 경로 전체는 ◐다. 공통 세션 비용이 있는지 확인할 대상이다. |
| 피드 추가 `/feed/more`, 검색 추천 `/search/suggestions` | ƒ | 각각 `app/feed/more/route.ts:12-29`, `app/search/suggestions/route.ts:13-19` 요청 쿼리별 JSON. 독립 화면이 아니다. |
| 로그인 `/auth/callback` | ƒ | `app/auth/callback/route.ts:11-16` 인증 코드 교환 후 이동하는 처리기. 별도 로그인 페이지가 아니다. |
| `/dev/components` | ◐ | `app/dev/components/page.tsx:12` 운영 빌드에서 404. 사용자 화면 측정에서 제외한다. |

## 화면별 JS 크기

`.next/server/app/**/page_client-reference-manifest.js`의 `entryJSFiles`에서 루트 layout과 해당 page의 파일을 합쳐 중복을 뺐다. 빌드 파일 바이트와 파일별 Node `gzipSync` 길이의 합이다. 공통 런타임·추가 로드까지 포함한 실제 전송량과 다르다.

| 경로 | 파일 수 | 원본 B | gzip B |
|---|---:|---:|---:|
| `/` (검색 포함) | 3 | 195371 | 67105 |
| `/items/[id]` | 4 | 199087 | 68810 |
| `/saved` | 4 | 197524 | 68353 |
| `/account` | 3 | 167868 | 58164 |
| `/account/withdraw` | 4 | 200726 | 69324 |
| `/terms`, `/privacy` 각각 | 3 | 195371 | 67105 |

## React Profiler — 비회원 홈

[측정 코드](notes/profile.cjs) · [커밋별 원자료](notes/profile.json). Chrome 390×844, CPU 제한 없이 새 브라우저 컨텍스트 3개에서 각각 카드 24개를 확인했다. 첫 카드의 저장 버튼으로 로그인 창을 열고 닫는 동작을 두 번 반복했다. 쓰기 요청은 차단하도록 설정했고 시도 0건, 페이지 예외 0건이었다.

| 구간 | 회차별 렌더 합계(ms) | 중앙값(ms) | 회차당 커밋 수 |
|---|---|---:|---:|
| 초기 표시 | 27.0 / 17.3 / 18.6 | 18.6 | 11 |
| 첫 열기 | 3.6 / 3.8 / 3.7 | 3.7 | 5 |
| 첫 닫기 | 0.8 / 0.9 / 1.1 | 0.9 | 4 |
| 다시 열기 | 1.5 / 1.2 / 1.4 | 1.4 | 5 |
| 다시 닫기 | 0.8 / 0.7 / 1.0 | 0.8 | 4 |

서버 재시작 후 제공된 프로파일링 빌드에서 측정했다. 브라우저에서만 계측 코드를 추가했다. `hydrateRoot`의 자식을 React Profiler로 감싸고 각 상태 확인 후 750ms까지 루트 `onRender`의 `actualDuration`을 합산했다. 이 수치는 DOM 반영 시간이나 사용자가 기다린 시간, INP가 아니다. 계측용 환경에서 비회원 창 열기를 최적화할 근거는 약하다. 로그인 후 저장 상태 변경과 카드별 재렌더 수는 이 측정으로 알 수 없다.

## Lighthouse 실측

[측정값](notes/lighthouse.json). 서버 재시작 후 모든 측정의 Script 응답이 HTTP 200임을 확인했다. Profiler 콜백을 주입하지 않았지만 프로파일링 지원 빌드이므로 일반 배포 빌드와 비용이 다를 수 있다.

[측정 스크립트](notes/measure.mjs) · Lighthouse 13.9.1 기본 모바일 시뮬레이션, 로컬 운영 빌드, 비로그인. 전체 1회 후 `--home`으로 홈만 2회 추가했다. 모두 최초 문서 HTTP 200, CLS 0. JS는 네트워크에서 Script로 분류된 요청의 전송 바이트 합이다. 실제 사용자 분포가 아니다.

| 화면 | LCP ms | TBT ms | JS 전송 B |
|---|---:|---:|---:|
| 홈 1·2·3회 | 13674 / 8201 / 9108 | 959.7 / 51.5 / 38 | 각 215051 |
| 홈 첫 카드 상세 | 7664 | 288.6 | 217306 |
| 저장 비회원 안내 | 771 | 47.5 | 216849 |
| 개인정보 | 1074 | 55 | 215051 |
| 약관 | 927 | 40.5 | 215051 |
| 계정 → 홈 | 12720 | 42.5 | 216383 |
| 탈퇴 → 홈 | 9270 | 170.5 | 217821 |

계정·탈퇴는 홈으로 이동한 결과라 해당 화면의 성능으로 쓰지 않는다. 홈 첫 회 TBT가 나머지 두 회보다 높아 단일 원인으로 단정하기 어렵다.

**우선 비교 후보 — `rendering-resource-hints`**: 홈 3회와 상세 1회의 LCP 요소는 `div.relative > div.@container > div.absolute > img.absolute`였다. `src/components/wiggle-art.tsx:52-65`의 표지는 `loading="lazy"`를 쓴다. 홈 trace에서 요청 대기는 299~413ms, 전송은 34~57ms였다. 이 관측 시간은 위 모바일 시뮬레이션 시간과 직접 합산할 수 없다. 첫 화면 표지 하나만 일찍 요청하는 실험으로 LCP와 다른 리소스에 미치는 영향을 비교할 만하다. 지연 로딩이 주원인이라고 확정한 것은 아니다.

## 규칙별 대조

우선순위는 스킬 분류 기준이다. 실제 지연이 입증되지 않은 항목은 수정 대상으로 올리지 않았다.

| 우선순위·규칙 | 위치 | 관찰·확인할 점 |
|---|---|---|
| 최상 `async-parallel`, `async-suspense-boundaries` | `app/feed-results.tsx:52-53`, `app/page.tsx:62`, `lib/feed-db.ts:188` | 피드와 건수, 책 소장과 도서관 조회가 각각 병렬이다. 검색 결과의 대기 범위도 분리했다. |
| 최상 `async-parallel` | `lib/saves-db.ts:35-45` | 저장 목록을 받은 뒤에 지역을 읽는다. 독립적으로 시작할 수 있지만 지역 캐시가 따뜻하면 절감 시간이 작을 수 있다. |
| 최상 `bundle-conditional` | `components/saves-provider.tsx:38,190` | 공통 제공자가 로그인 흐름을 정적으로 가져온다. 페이지별 크기만으로 로그인 코드의 기여도는 분리할 수 없다. |
| 높음 `server-cache-react` | `lib/supabase/server.ts:71`, `app/items/[id]/page.tsx:26`, `lib/saves-db.ts:29,35-37` | 인증과 상세는 요청 안에서 재사용한다. 저장 ID와 상세 목록은 같은 표를 읽지만 열이 달라 동일 요청 중복으로 단정할 수 없다. |
| 중상 `client-swr-dedup` | `app/feed-parts.tsx:144,262-280` | 추천에 취소 제어, 추가 로드에 동시 실행 방지가 있다. 취소 제어 자체가 동일 요청의 재사용을 보장하지는 않는다. |
| 중간 `rerender-derived-state` | `components/saves-provider.tsx:172-183,216-225`, `app/feed-parts.tsx:210,217` | 하트 상태 Map이 바뀌면 컨텍스트 값이 바뀐다. 다른 카드의 소비자까지 갱신되는지, 비용이 큰지 측정이 필요하다. |
| 참고 `js-batch-dom-css` | `components/cover-title.tsx:14-33` | 제목을 맞출 때 높이를 반복 측정한다. 긴 제목의 카드 수와 레이아웃 시간이 함께 늘어나는지 확인해야 한다. |

## 확인하지 못한 것

- 로그인 후 화면은 미측정이다. INP는 상호작용이 없는 탐색 측정으로 얻지 못하며 TBT로 대체하지 않는다.
- 로그인·저장 변경·탈퇴 처리·인증 콜백은 실행하지 않았다. 문장 검색은 `lib/search/interpret.ts:26-38`에서 외부 호출과 캐시 쓰기가 가능하다.

## 기준과 설치 근거

- [Claude Code 스킬](https://code.claude.com/docs/en/skills.md): 프로젝트의 `.claude/skills/<이름>/SKILL.md`에서 로드한다.
- [Next.js 캐싱과 PPR](https://nextjs.org/docs/app/getting-started/caching), [재검증](https://nextjs.org/docs/app/getting-started/revalidating), [서버·클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components), [프로파일링 빌드](https://nextjs.org/docs/app/api-reference/cli/next): 설치본 `node_modules/next/dist/docs/app/`의 해당 원문을 확인했다.

| GitHub 실사례 | 적용 | 한계 |
|---|---|---|
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md) | `skills-lock.json`의 고정 커밋과 설치된 SKILL.md 일치. copy 방식. 규칙 폴더 72개 중 목차·서식 제외 70개. | 검토 지침이지 자동 차단 검사가 아니다. 설치만으로 성능 개선을 보장하지 않는다. |
