# API 오류 코드와 AI의 규격 참조: 유잼에 필요한 최소 변경

**질문:** 기존 오류 코드와 API 문서만으로 무엇이 충분하고, 새 규칙·스킬·자동 검사는 언제 필요한가?

**결론:** 공통 코드 수보다 클라이언트가 실패에서 회복하는 방법이 기준이다. 현재 [API 규격](../../docs/tech/api-request.md)은 코드 추가 기준과 미등록 코드 처리까지 갖췄다. 가장 작은 개선 후보는 `AGENTS.md`에서 API 작업 직전에 이 문서를 읽도록 직접 안내하는 한 줄이다. 아래는 조사 결과이며 규칙 변경이나 구현 승인이 아니다.

## 1. 공통 코드와 기능별 코드는 어떻게 나누나?

| 공식 문서·실제 코드 | 확인한 동작 | 유잼에 적용할 때의 차이 |
|---|---|---|
| [Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md#L322-L330) · [호환성](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md#L377-L383) | 실행 중 복구 가능한 문제에는 구별할 수 있는 코드를, 복구할 수 없는 사용 오류에는 공통 코드를 권한다. 최상위 코드는 API 계약이다. | 코드 구분 기준을 참고한다. Azure 전용 헤더와 버전 정책까지 유잼에 필요한 근거는 없다. |
| [Microsoft Graph](https://github.com/microsoft/api-guidelines/blob/vNext/graph/articles/errorResponses.md#L12-L37) · [수신자 지침](https://learn.microsoft.com/en-us/graph/errors) | 상위 코드는 유지하고 세부 이유를 중첩한다. 클라이언트는 이해하는 가장 구체적인 코드를 선택한다. 개발자용 메시지는 바뀔 수 있다. | 유잼은 단일 `code`와 HTTP 상태로 구분한다. 새 코드 도입 시 기존 클라이언트가 상태만으로도 처리할 수 있는지 확인할 필요가 있다. |
| [Supabase Auth 지침](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/auth/debugging/error-codes.mdx#L31-L36) · [코드 정의](https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/src/lib/error-codes.ts#L1-L19) · [SDK 처리](https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/src/lib/fetch.ts#L79-L145) | 목록 밖의 서버 코드도 올 수 있다. 약한 비밀번호와 세션 누락 등은 별도 처리하고 나머지는 일반 오류에 코드를 담아 전달한다. | 알려지지 않은 코드와 JSON 파싱 실패는 서로 다른 상황이다. 알려지지 않은 문자열도 HTTP 실패라는 사실은 유지된다. |
| [Auth.js 오류 페이지](https://github.com/nextauthjs/next-auth/blob/main/packages/core/src/lib/pages/error.tsx#L24-L80) | 같은 403도 접근 거부와 만료된 링크에는 다른 안내를 쓴다. 매핑이 없으면 기본 화면을 선택한다. | 사용자가 할 일이 다를 때 별도 안내가 유용한 사례다. 모든 코드에 문구 하나씩이 필요하거나 문구를 한 파일에 모아야 한다는 근거는 아니다. |

### 유잼 적용 판단

- **기존 코드 재사용:** 실패 이후의 안내와 조치가 같다면 기능 이름만 붙인 새 코드의 이익이 작다. 405·409·422·502·503·504를 일괄 추가할 근거나 공통 코드의 표준 개수는 확인되지 않았다.
- **새 코드 검토:** 같은 HTTP 상태라도 호출자가 취할 조치가 다르고 서버가 두 원인을 구별할 수 있으면, 기존 코드로 구별되지 않는 이유와 미등록 시 동작을 먼저 확인한다. 새 HTTP 상태가 실제 서버 계약에 필요해지면 그때 공통 코드도 검토한다.
- **문구 분리:** 서버 `message`가 달라져도 동작은 같아야 한다. 유잼에서는 같은 서버 오류도 추천은 줄을 숨기고 더보기는 기존 카드를 유지한다. 전역 오류 문구를 무조건 띄우는 방식은 이 차이를 잃는다. 성공 안내도 실제 사용자 행동에 따라 판단할 부분이다.

## 2. 규격 문서는 자동으로 읽히나?

[AGENTS.md](../../AGENTS.md)는 기술 문서 폴더를 가리키고, [기술 스택](../../docs/tech/stack.md)이 API 규격으로 연결된다. [CLAUDE.md](../../CLAUDE.md)는 `@AGENTS.md`를 가져온다. **시작 지침을 읽는 것, 링크한 본문을 여는 것, 결과가 규격을 지키는 것은 별개**다.

| 근거 | 확인한 범위 |
|---|---|
| [Codex AGENTS.md](https://developers.openai.com/codex/guides/agents-md/) · [Skills](https://developers.openai.com/codex/skills/) | 프로젝트 루트에서 시작 디렉터리까지 지침을 수집하며 우선순위와 크기 한도가 있다. 저장소 스킬 기본 탐색 경로는 `.agents/skills`다. 유잼의 `.claude/skills`를 일반 Codex CLI도 자동 발견한다고 전제하기 어렵다. |
| [Claude Code 메모리](https://code.claude.com/docs/en/memory) · [스킬](https://code.claude.com/docs/en/skills) | `@`로 가져온 문서는 문맥에 포함된다. 일반 세션의 스킬 본문은 호출 시 로드된다. 지침은 강제 설정이 아니며 전체 문서 가져오기는 문맥을 차지한다. |
| [Next.js AGENTS.md](https://github.com/vercel/next.js/blob/canary/AGENTS.md#L132) · [OpenClaw AGENTS.md](https://github.com/openclaw/openclaw/blob/main/AGENTS.md#L33) | 각각 특정 도구 호출 전, 테스트 수정 전 읽을 문서를 지목한다. 조건부 안내를 실제로 쓰는 사례이며 준수율 측정 결과는 아니다. |

**미적용 제안:** 루트 `AGENTS.md`의 작업 규칙에 다음 한 줄만 추가하는 안이다.

> 브라우저와 유잼의 같은 출처 JSON API 사이의 요청·응답을 추가하거나 변경하기 전에 `docs/tech/api-request.md`를 읽고 해당 기능에 필요한 항목을 적용한다.

위 경로는 루트 파일에 넣을 문안이다. 규격 본문은 `docs/tech/api-request.md` 한 곳에 유지한다. 검토자는 실제 변경 한 곳에서 `signal` 전달, 정상 빈 결과와 실패의 구분, 미등록 코드 처리를 해당 조항과 대조할 수 있다.

## 3. 스킬이나 검사를 더 만들어야 하나?

| 후보 | 현재 판단 | 재검토할 조건 |
|---|---|---|
| 기존 `api-boundary` 연결 | [현재 스킬](../../.claude/skills/api-boundary/SKILL.md)은 서버 입력과 쿼리 검증도 다룬다. 브라우저만 고치는 작업의 유일한 진입점으로는 범위가 다르다. | 서버와 브라우저 양쪽 계약을 변경할 때 참조 누락이 반복되면 관련 단계에 링크를 추가한다. |
| 새 전용 스킬·전체 문서 자동 가져오기 | 지금은 조건부 안내와 기존 체크리스트를 먼저 쓸 수 있다. | 여러 작업에서 동일한 절차가 반복되고 원본 안내만으로 누락이 지속될 때 비교한다. |
| 직접 `fetch` 금지 검사 | [Biome noRestrictedGlobals](https://biomejs.dev/linter/rules/no-restricted-globals/)는 특정 전역 이름을 제한할 수 있지만 호출 목적이나 응답 계약 준수를 증명하지 않는다. 현재 [두 조회](../../src/app/feed-parts.tsx)는 전환 전이고 공통 함수도 구현 전이다. | 실제 전환 후 브라우저 전용 대상과 공통 함수·서버 호출 등 예외를 구분할 수 있고 위반이 반복된다면 좁은 규칙부터 검토한다. |

**한계:** 공개 저장소 링크는 조회 시점의 브랜치 기준이다. 개별 설치 설정, pi의 일반 링크 자동 로드, AI별 준수율과 검사 오탐률은 측정하지 않았다. 6개 코드의 실제 사용 빈도나 충분성은 운영 요청 기록 없이 확정할 수 없다.
