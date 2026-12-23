# 이어서 끝낼 작업 5개

**기한: 2026-12-25(금).** 만들다 멈춘 변경이 커밋되지 않은 채 한 컴퓨터의 작업 폴더에만 있다. 하나를 끝내 PR이 합쳐지면 표에서 체크하고 그 아래 설명을 지운다. 다섯 개가 모두 끝나면 이 파일과 `docs/STATE.md`의 링크를 지운다.

작업 폴더는 `~/coding/yujaem/.claude/worktrees/` 아래에 있고, 백업은 같은 컴퓨터의 `~/yujaem-worktree-backup-20261224/`에 폴더마다 압축 파일로 있다.

## 순서
쉬운 것과 사용자에게 바로 보이는 것을 먼저 한다. 4·5번은 지금 열려 있는 다른 작업과 같은 파일을 고치므로 그 작업이 합쳐진 뒤에 한다.

| 끝냄 | 순서 | 할 일 | 작업 폴더 | 브랜치 | 목표일 | 먼저 합쳐져야 할 작업 |
|---|---|---|---|---|---|---|
| [ ] | 1 | 깨진 사진 대신 글자 표지 보이기 | `phone-card-click` | `claude/phone-card-click` | 12-24 | 없음(`partly-paid`도 `src/lib/feed.ts`를 고침) |
| [ ] | 2 | 피드·저장함을 불러오는 동안 회색 자리 화면 보이기 | `serene-meitner-3b0de9` | `claude/feed-loading` | 12-24 | 없음(`save-check`·`partly-paid`도 `DESIGN.md`를 고침) |
| [ ] | 3 | 화면 점검에서 로딩 화면을 시간별로 재기 | `sad-poincare-eb179d` | `claude/verify-loading-capture` | 12-24 | 2번(고친 화면으로 확인) |
| [ ] | 4 | 도서관 책 수집이 실패하거나 느릴 때 기록 남기기 | `collect-failure-log` | `claude/collect-failure-log` | 12-25 | `partly-paid`(수집 파일 5개가 겹침) |
| [ ] | 5 | 가끔 실패하는 화면 테스트 줄이기 | `sad-hamilton-cebd07` | `claude/sad-hamilton-cebd07` | 12-25 | `save-check`(테스트 3개와 `saves-provider.tsx`가 겹침) |

25일까지 앞선 작업이 합쳐지지 않으면 4·5번은 사용자에게 알리고 날짜를 다시 정한다.

## 이어 하는 방법
1. 그 작업 폴더에서 새 세션을 열고 "`docs/unfinished-work.md`의 N번을 이어서 해 줘"라고 한다. 옛 폴더에는 이 파일이 없으니 본 폴더나 GitHub의 main에서 읽는다.
2. `git status --short`가 아래 "바뀐 파일" 수와 같은지 본다. 다르면 백업과 비교한다.
3. 지금 변경을 그 브랜치에 먼저 커밋한다. 그래야 다음 단계에서 잃지 않는다.
4. `git fetch origin` 뒤 `git merge origin/main`으로 최신 코드를 합치고 충돌을 푼다. main이 120개 넘는 커밋만큼 앞서 있어, 충돌이 없는 파일도 지금 코드와 맞는지 읽어 본다.
5. `pnpm install --frozen-lockfile` 뒤 `pnpm check`와 `pnpm test`를 돌린다. 화면이 바뀌는 1·2·5번은 `pnpm test:e2e`도 돌린다.
6. PR을 연다. 합치는 것은 사용자가 한다.

기존 테스트와 설정처럼 사람만 고치는 파일(`scripts/protected_paths.json`)은 AI가 바꿀 내용을 준비하고 사용자가 적용한다. 새로 만든 테스트는 AI가 고칠 수 있다.

## 1. 깨진 사진 대신 글자 표지
- **문제**: 서울 공공서비스예약이 `/cmsdata/…`처럼 사이트 이름 없는 사진 주소를 보내면 유잼 주소로 읽혀 404가 난다.
- **만든 것**: `isAllowedImage`가 `/`로 시작하는 주소 중 `/design/`만 허용한다. 이미 저장된 항목도 피드에서 읽을 때 걸러 글자 표지로 보인다.
- **main 상태**: 수집할 때(`src/lib/collect/run.ts`)는 거르지만 피드에서 읽을 때(`src/lib/feed.ts`)는 거르지 않는다.
- **바뀐 파일**: 3개(새 테스트 `src/lib/image-hosts.test.ts` 포함). main과 충돌 없음.
- **완료 기준**: 새 테스트가 통과하고, 저장함과 상세 화면도 같은 주소를 거르는지 확인했다.

## 2. 불러오는 동안 회색 자리 화면
- **문제**: `src/app/page.tsx`와 `src/app/saved/page.tsx`의 바깥 `Suspense`에 대신 보일 화면이 없어, 데이터가 늦으면 빈 화면이 보인다.
- **만든 것**: 새 컴포넌트 `src/components/feed-loading.tsx`, 두 화면 연결, 견본 화면, `e2e/loading.spec.ts`.
- **main 상태**: 그 뒤 검색 결과용 회색 카드 `src/components/search-results-loading.tsx`가 생겼다. 카드 모양을 두 벌 두지 말고 이것을 같이 쓰도록 합친다.
- **바뀐 파일**: 8개. 충돌: `docs/design/DESIGN.md`, `src/app/dev/components/showcase.tsx`, `src/app/globals.css`, `src/app/page.tsx`.
- **완료 기준**: 새 E2E가 통과한다(자리 화면이 보임, 본문이 오면 사라짐, 실제 포스터와 위치가 2px 안, 동작 줄이기 설정에서 멈춤). PR에 휴대폰·PC 전후 사진을 넣는다.

## 3. 로딩 화면을 시간별로 재기
- **문제**: verify 스킬이 응답 1.2초 뒤 한 번만 찍어, 같은 코드에서도 흰 화면과 완성 화면이 섞여 나왔다.
- **만든 것**: 화면이 바뀔 때마다 그림과 시각을 모아 판정하는 새 파일 `loading.mjs`(verify 스킬의 `scripts/lib/`). 느린 네트워크와 데이터만 3초 늦는 경우를 따로 잰다. 근거와 실험은 같은 폴더의 `research/ui-a11y-checks/report.md`에 더했다.
- **바뀐 파일**: 5개. 충돌: `.claude/skills/verify/SKILL.md`.
- **완료 기준**: 2번이 합쳐진 코드에서 피드와 저장함을 재면 "데이터만 늦음"에서 로딩 화면이 있다고 나온다.

## 4. 책 수집 실패 기록
- **문제**: 2026-12-16 수집에서 인기 대출 13곳 중 11곳이 실패하고 277초가 걸렸지만, 호출마다의 기록이 없어 느렸던 까닭을 찾지 못했다.
- **만든 것**: 호출이 실패하거나 느리면 대상·종류·걸린 시간을 `collect_runs.call_issues`에 남긴다. 오류 글에서 API 키를 가린다.
- **바뀐 파일**: 10개. main과 글자 충돌은 없지만 `partly-paid`와 5개가 겹친다.
- **주의**: DB가 바뀐다. 마이그레이션 `20261218000000_collect_call_issues.sql`은 이미 main에 있는 것보다 번호가 앞서므로, 합치기 전에 가장 최근 번호보다 뒤로 이름을 바꾼다. `supabase/database.types.ts`는 `pnpm db:types`로 다시 만든다. PR을 합치면 운영 DB에도 들어가므로 Codex 검토를 붙인다.
- **완료 기준**: 새 테스트 `library-call-issues.test.ts`가 통과하고, 합친 다음 날 운영 수집 기록에 `call_issues`가 남는지 확인했다.

## 5. 가끔 실패하는 화면 테스트
- **문제**: 테스트마다 같은 출처를 수집해 DB에서 부딪히고, 컴퓨터가 바쁘면 로그인 응답이 기다리는 시간을 넘긴다.
- **만든 것**: 가짜 정보를 처음 한 번만 넣는 `e2e/seed.setup.ts`, 같이 쓰는 `e2e/helpers.ts`, 동시에 2개·기다림 15초 설정, 아래 단계 테스트와 겹치는 E2E 정리. 실험 결과는 그 작업 폴더의 research 아래 새 주제 `e2e-test-scope`에 있다.
- **앱 버그도 하나 들어 있다**: 로그인 뒤 주소를 정리할 때 `router.replace`가 화면을 다시 받아, 느리면 알림이 안 보인 채 지나간다. 옛 수정은 `window.history.replaceState`로 바꾸는 것이다. 이 코드는 main에서 `src/components/login-flow.tsx`로 옮겨졌고 아직 `router.replace`를 쓴다. 지금도 재현되는지 먼저 보고, 재현되면 테스트 정리와 나눠 작은 PR로 먼저 고친다.
- **바뀐 파일**: 20개(`e2e/search-empty-focus.spec.ts` 삭제 포함). 충돌: `e2e/components.spec.ts`, `e2e/saved-sort.spec.ts`, `e2e/slice-1-feed.spec.ts`, `e2e/slice-8-save.spec.ts`, `src/components/saves-provider.tsx`, `src/lib/wiggle.test.ts`.
- **주의**: 기존 테스트와 `playwright.config.ts`는 사람만 고치는 파일이다. 테스트를 지우는 변경이 많으므로, 지우는 것마다 다른 어느 테스트가 같은 동작을 보는지 표로 만들어 사용자에게 먼저 보인다. main의 테스트가 많이 바뀌었으니 준비 단계(`seed.setup.ts`)와 설정을 먼저 옮기고, 테스트 정리는 따로 PR로 나눈다.
- **완료 기준**: 전체 E2E를 여러 번 돌려 고치기 전과 후의 실패 횟수를 비교했다.
