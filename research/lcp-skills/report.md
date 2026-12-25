# 홈·상세 LCP 개선용 공개 스킬 비교

**첫 선택은 Chrome DevTools의 `debug-optimize-lcp`다.** [기존 측정](../react-render-audit/notes/lighthouse.json)에서 홈 세 번(중앙값 9.11초)과 상세 한 번(7.66초)의 LCP 요소가 같은 유형의 표지였다. 이미지가 언제 발견되고 언제 화면에 나타나는지부터 확인할 필요가 있다. 스킬은 진단·검증 절차를 제공하며 설치 자체로 로딩이 빨라지지는 않는다.

## GitHub 원문 대조

링크는 조사한 리비전의 SKILL.md다. 라이선스는 저장소 기준이다.

| 우선순위 | 스킬·저장소 | 유잼에서 할 일 | 조건·한계 |
|---|---|---|---|
| 1 | [debug-optimize-lcp · ChromeDevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/264c4c889c22aea63ea6f0b068f6f547ca756e43/skills/debug-optimize-lcp/SKILL.md) · BSD-3-Clause | `LCPBreakdown`, `LCPDiscovery`, 네트워크 요청과 실제 요소를 대조하고 변경 전후 trace 비교 | 전체 절차에는 Chrome DevTools MCP가 필요하다. |
| 대안 | [web-perf · Cloudflare](https://github.com/cloudflare/skills/blob/632f781b4a1f889050af7dbf70e83375135ba1ad/skills/web-perf/SKILL.md) · Apache-2.0 | 이미지 외 CSS·JS·네트워크 경쟁까지 넓게 조사하고 예상 절감량으로 순서를 정한다. | MCP 없이도 가능한 범위에서 코드·네트워크를 조사한다. 1순위와 중복이 크다. |
| 검증 | [core-web-vitals · Addy Osmani](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/core-web-vitals/SKILL.md) · MIT | 실험실과 실제 방문 데이터를 구분하고 LCP 개선 후 INP·CLS 회귀를 확인한다. | 실제 방문 수치는 별도 데이터가 있어야 한다. |
| 이미지 전송이 병목일 때 | [performance · Addy Osmani](https://github.com/addyosmani/web-quality-skills/blob/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/performance/SKILL.md) · MIT | `srcset`, `sizes`, 이미지 크기, 요청 우선순위를 비교한다. | 프레임을 한 장에 담은 표지라 표시 폭과 파일 폭이 다르다. |
| 서버·JS가 병목일 때 | [next-performance](https://github.com/vercel/next.js/blob/7ee36b41619f4b6d094307a9421046b3fe4ab30c/skills/next-performance/SKILL.md) / [next-bundle-optimizer](https://github.com/vercel/next.js/blob/7ee36b41619f4b6d094307a9421046b3fe4ab30c/skills/next-bundle-optimizer/SKILL.md) · Vercel · MIT | 서버는 Request Insights, 브라우저는 초기 JS 분석으로 분기한다. | 개발 서버 분석과 운영 성능 측정은 구분한다. [이전 저장소](https://github.com/vercel-labs/next-skills)는 새 위치를 안내한다. |

## 첫 실험 제안

1. 프로파일링 옵션을 뺀 운영 빌드로 홈과 고정된 상세 URL을 반복 측정한다. 캐시·CPU·네트워크·화면 폭을 맞추고, 같은 카드와 `currentSrc`가 선택됐는지 기록한다. 실제 사진 표지와 그림 표지를 나눠 본다.
2. 첫 HTML 응답, 이미지 요청 대기, 전송, 표시 대기를 같은 trace 안에서 비교한다. 부분 사전 렌더링에서는 HTML 첫 바이트와 카드 마크업 도착 시각이 다를 수 있다. 기존 홈 trace의 요청 대기 299~413ms와 전송 34~57ms는 시뮬레이션 LCP 9.11초의 직접 분해값이 아니다.
3. `src/components/feed-card-text-cover.tsx:17-20`과 `src/components/wiggle-art.tsx:47-65`에서 표지 후보를 확인한다. 늦은 발견이 입증되면 첫 화면의 유력 후보 한 장만 `loading="eager"`로 바꾼 실험부터 한다. 다음 실험에서 `fetchPriority="high"`를 따로 비교한다. 마크업 도착이 늦을 때는 실제 선택되는 `srcSet`·`sizes`와 일치하는 preload를 검토한다. 기존 Vercel 스킬의 `rendering-resource-hints`도 참고할 수 있다.
4. 대조군과 실험군을 번갈아 최소 5회씩 측정해 LCP 중앙값·편차, 이미지 중복 전송, CLS·TBT를 비교한다. [web.dev 기준](https://web.dev/articles/optimize-lcp)은 실제 방문의 75번째 백분위수 2.5초 이하다. 로컬 중앙값은 비교용이다.

## 도입 조건

[Chrome DevTools MCP README](https://github.com/ChromeDevTools/chrome-devtools-mcp#readme)에 따르면 사용 통계 수집이 기본이며 CrUX 조회로 URL이 전송될 수 있다. 로컬 조사에는 `--no-usage-statistics`와 `--no-performance-crux`를 지정하고 별도의 비로그인 브라우저를 사용한다. 스킬을 가져오는 것과 MCP 연결은 별도 작업이다. 이번 조사는 설치·설정·성능 변경을 포함하지 않는다.
