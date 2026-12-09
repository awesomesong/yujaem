---
name: api-boundary
description: route.ts·서버 액션(actions.ts)·수집 출처(src/lib/collect/sources)·주소 쿼리를 읽는 코드를 만들거나 고칠 때, 계획 단계부터 쓴다. "API 만들어", "route 추가", "쿼리 파라미터", "서버 액션", "출처 추가", "500 나", "API 검증"이라는 말이 나와도 쓴다. 바깥 입력이 들어오는 곳을 실패하는 테스트와 띄운 앱 점검으로 증명한다.
---

# API 경계: 바깥 입력을 테스트와 띄운 앱으로 증명하기

이 스킬이 생긴 이유: `/feed/more`의 커서는 형식 검사만 해서, 달력에 없는 날짜(`2026-02-30`)나 uuid가 아닌 id가 DB까지 가 빈 본문 500이 났다. 단위 테스트 121개가 모두 통과한 상태였다(`research/api-boundary-check/report.md`).

근거 원문(고정 커밋): agent-skills [api-and-interface-design](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/api-and-interface-design/SKILL.md) "Validate at Boundaries", superpowers [verification-before-completion](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md), pstack [tdd](https://github.com/cursor/plugins/blob/fed69df5f88e94d4915417e88d6f7c37759625b6/pstack/skills/tdd/SKILL.md)·[principle-prove-it-works](https://github.com/cursor/plugins/blob/fed69df5f88e94d4915417e88d6f7c37759625b6/pstack/skills/principle-prove-it-works/SKILL.md)

## 1. 바깥 입력이 들어오는 곳 적기
바꿀 코드에서 사용자·주소창·외부 서비스가 값을 넣는 곳을 표로 적는다: 쿼리·경로 값, 요청 본문, 서버 액션 인자, 쿠키, 수집 출처 응답, 환경 변수.
- 검사는 이 경계에서 한 번 한다. 검사를 통과한 뒤의 내부 함수와 우리 DB에서 읽은 값은 다시 검사하지 않는다
- 값마다 "DB나 외부 서비스가 받는 값인가"까지 본다. 모양만 맞는 값(정규식 통과)이 DB에서 오류가 되는 것이 이 스킬이 생긴 이유다
- 수집 출처 응답은 믿지 않는 데이터다. 모양을 확인한 뒤 쓴다
- 끝났다는 조건: 경계 표가 있고, 값마다 잘못됐을 때의 응답(무시하고 기본값, 401, 404, 오류 표시)이 정해졌다. 정해진 응답이 사용자에게 보이는 것이면 CLAUDE.md "질문 먼저"대로 묻는다

## 2. 실패하는 테스트 먼저
잘못된 값을 넣는 테스트를 새 파일(`src/**/<이름>.test.ts`)로 쓰고 구현 전에 돌린다. 있는 테스트 파일은 사람만 고친다(`docs/harness/harness.md` 0절).
```bash
pnpm -s vitest run <새 테스트 파일>
```
- 의도한 이유로 실패하는지 본다. 다른 이유로 실패하거나 통과하면 테스트를 먼저 고친다
- 검사 로직을 순수 함수(예: `decodeCursor`)로 빼 두면 DB 없이 테스트할 수 있다. 테스트 길이 비싸면(로그인·실제 출처가 필요) 새 테스트 대신 3단계 점검에 경우를 더한다
- 끝났다는 조건: 실패 출력(실패 수, 기대값과 받은 값)을 보여 줬다

## 3. 구현하고 빨강→초록 확인
최소로 고친 뒤 같은 테스트를 다시 돌린다. 버그 수정이면 고친 코드를 잠시 되돌려 다시 실패하는지 보고 되살린다(superpowers verification-before-completion "Regression tests").
- 끝났다는 조건: 되돌렸을 때 실패, 되살렸을 때 통과한 출력이 둘 다 있다

## 4. 띄운 앱에 잘못된 입력 보내기
```bash
node .claude/skills/api-boundary/scripts/probe-api.mjs http://localhost:3100
```
- 앱 띄우기는 `verify` 스킬 2단계와 같다. 데이터가 필요한 경우는 로컬 Supabase가 켜져 있어야 한다
- 스크립트는 5xx, 다른 사이트로 보내는 리다이렉트, 비밀값 없이 통과하는 cron을 잡고 `test-results/api-probe/<시각>/report.md`를 남긴다. 실패가 있으면 exit 1
- 새 route나 쿼리를 만들었으면 스크립트의 `CASES`에 그 경계의 잘못된 입력을 더한 뒤 돌린다
- 고치기 전 코드가 떠 있으면(다른 worktree·포트) 같은 스크립트를 양쪽에 돌려 전·후를 비교한다
- 끝났다는 조건: 이번에 만든 `report.md`의 실패 0건

## 5. 보여 주기
- 테스트 실패→통과 출력, `report.md` 경로와 표, `pnpm check`·`pnpm test` 결과를 보여 준다
- 재지 못한 것(로그인이 필요한 서버 액션, 실제 출처 응답)은 따로 적는다

## 흔한 착각 → 바로잡기
| 흔한 착각 | 바로잡기 |
|---|---|
| "정규식으로 모양을 검사했으니 됐다" | `2026-02-30`은 모양이 맞아도 DB가 거절한다. DB가 받는 값인지까지 검사한다 |
| "단위 테스트가 모두 통과한다" | 121개가 통과한 채로 500이 났다. 띄운 앱에 잘못된 입력을 보낸 결과가 근거다 |
| "클라이언트가 만든 커서만 오니 괜찮다" | 주소는 누구나 바꿔 보낸다. 경계 값은 모두 바깥 입력이다 |
| "테스트를 쓴 뒤 한 번 통과했다" | 고친 코드를 되돌려 실패하는 것까지 봐야 테스트가 버그를 잡는다는 증거다 |

## 완료 기준
- 1단계 경계 표, 2·3단계 실패→통과 출력, 4단계 `report.md` 실패 0건을 보여 줬다
- `pnpm check`, `pnpm test` 통과
- 재지 못한 것을 적었다
