# API 경계 점검: 세 스킬 모음을 yujaem 백엔드에 적용한 결과

질문: agent-skills·superpowers·pstack의 API·검증 스킬을 yujaem 서버 코드에 적용하면 실제로 잡히는 것이 있는가. 다음 API 작업에서 같은 점검을 반복하려면 스킬과 훅 중 무엇을 두는가.

## 1. 읽은 원문 (2026-12-10에 연 고정 커밋)
| 스킬 | 가져온 것 |
|---|---|
| [agent-skills api-and-interface-design](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/api-and-interface-design/SKILL.md) | 바깥 입력이 들어오는 경계에서 검사하고, 내부 코드와 우리 DB 값은 다시 검사하지 않는다. 외부 서비스 응답은 믿지 않는 데이터 |
| [superpowers verification-before-completion](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md) | 회귀 테스트는 "고친 코드를 되돌리면 실패, 되살리면 통과"까지 봐야 증거 |
| [pstack tdd](https://github.com/cursor/plugins/blob/fed69df5f88e94d4915417e88d6f7c37759625b6/pstack/skills/tdd/SKILL.md) | 싼 테스트 길이 뚜렷할 때만 실패하는 테스트 먼저. 비싸면 가장 가까운 실행 점검으로 대신 |
| [pstack principle-prove-it-works](https://github.com/cursor/plugins/blob/fed69df5f88e94d4915417e88d6f7c37759625b6/pstack/skills/principle-prove-it-works/SKILL.md) | 대리 지표가 아니라 실제 결과로 확인하고, 할 수 있으면 다시 돌릴 수 있는 스크립트로 만든다 |
| [Claude Code hooks](https://code.claude.com/docs/en/hooks) | PostToolUse에서 exit 2는 막지 않고 stderr를 Claude에게 보여 준다(도구는 이미 실행됨). `if` 필드는 permission rule 문법으로 도구 인자를 거른다 |
| [Claude Code skills](https://code.claude.com/docs/en/skills) | `description`이 언제 쓸지를 정한다. `paths`가 있으면 맞는 파일을 열 때만 켜진다 |

## 2. 적용 결과
경계: `src/app/feed/more/route.ts`(커서·분야·지역), `src/app/api/cron/collect/[source]/route.ts`(비밀값·출처 id), `src/app/auth/callback/route.ts`(code·next), `src/app/saved/actions.ts`(항목 id), `src/app/items/[id]`(경로 id).

| 찾은 것 | 증거 | 처리 |
|---|---|---|
| `/feed/more`에 형식만 맞는 커서(`2026-99-99`, `2026-02-30`, 하이픈 36개 id)를 보내면 빈 본문 500. `decodeCursor`가 정규식 모양만 보고 DB까지 보냈다 | 띄운 앱(3100)에 curl: 500 세 건. 단위 테스트 121개는 그 상태로 모두 통과 | `decodeCursor`가 달력에 있는 날짜와 `isUuid`만 받게 고침. 새 테스트 `src/lib/feed-cursor.test.ts`: 고치기 전 3건 실패, 되돌림 3건 실패, 되살림 4건 통과. 고친 앱(3101)에서 200 |
| cron은 비밀값 없거나 틀리면 401, 로그인 콜백의 `//`·`/\` next는 같은 사이트로 돌아옴 | 점검 스크립트 통과 | 문제 없음 |
| cron route에서 출처 키 환경 변수가 없으면 `key()`가 `collect()` 밖에서 던져 실행 기록(`saveRun`) 없이 500이 날 것 | 코드로만 확인. 로컬에 키가 모두 있어 재현하지 않음 | 확인 못 한 것(4절) |

## 3. 스킬과 훅을 나눈 이유
- 반복할 절차(경계 표 → 실패 테스트 → 빨강·초록 → 띄운 앱 점검)는 스킬 `.claude/skills/api-boundary/`. 계획 단계부터 켜져야 해서 `paths`를 두지 않았다(`research/skill-trigger-test/report.md`)
- 띄운 앱 점검은 스크립트 `probe-api.mjs`로 만들었다. 고치기 전 앱에서 실패 3/14, 고친 앱에서 0/14
- API 파일을 고칠 때마다 스킬을 떠올리게 하는 것은 PostToolUse 훅 `.claude/hooks/api-boundary-reminder.sh`. 이미 고친 뒤라 막지 않고 알리기만 한다. 끝내기를 막는 일은 기존 Stop 훅이 한다
- 훅 등록(`.claude/settings.json`)은 사람만 고치는 파일이라 등록 줄만 제안한다

## 4. 확인 못 한 것
- 훅이 실제 Claude Code 세션에서 불리는지: settings.json 등록 전이라 스크립트에 입력 JSON을 직접 넣어 시험함(API 파일 4종 exit 2, 테스트·가짜·화면 파일 exit 0)
- cron의 환경 변수 없음 500(2절 표 셋째 줄)
- 로그인이 필요한 서버 액션(`saveItem` 등)은 점검 스크립트에 넣지 않았다. id 검사는 `isUuid`로 되어 있음을 코드로만 봤다
- `/items/<없는 id>`는 200으로 응답한다(없는 항목 화면). 상태 코드를 404로 할지는 정하지 않았다
