---
name: source-workflow
description: 사람이 /source-workflow <분야 또는 출처 이름>으로 부를 때만 쓴다. 새 무료 정보 출처의 조사·구현·검토를 하위 창의 에이전트들에게 나눠 맡기고 커밋 전에 멈춘다.
disable-model-invocation: true
argument-hint: "[분야 또는 출처 이름]"
---

# 출처 조사와 추가 워크플로우

너는 진행자다. 역할·경계·시험은 `docs/harness/source-workflow.md`, 단계마다 할 일과 완료 조건은 `add-source` 스킬이 원본이다. 여기는 누가 언제 무엇을 넘기는지와 명령만 있다.

명령은 hc(herdr-core)로 하위 창을 띄운다. `hc-child`는 지금 터미널을 부모로 오른쪽 칸에 창을 열고 주소(예: `t7`)를 알려 준다. 사람이 그 칸에서 지켜보고 끼어들 수 있다.

아래의 `<W>`(만드는 작업 폴더), `<C>`(검토 사본)는 셸 변수가 아니라 절대 경로를 가리키는 이름이다. Bash 명령마다 셸이 새로 떠 변수가 다음 명령에 남지 않으므로(https://code.claude.com/docs/en/tools-reference "Environment variables don't persist") 명령마다 절대 경로를 그대로 적는다. 창 주소도 받은 값을 그대로 적는다.

## 하위 창을 띄우는 법
만들기·조사·검토 에이전트는 모두 커밋과 푸시를 권한으로 막고 띄운다. 거부 규칙은 허용 규칙보다 먼저 본다(https://code.claude.com/docs/en/permissions). 에이전트 파일의 `disallowedTools`에 `Bash(git push *)`처럼 쓰면 Bash 전체가 빠지므로 실행 옵션으로 준다(https://code.claude.com/docs/en/sub-agents).

지시에는 스펙 조각과 점검 출력처럼 백틱·`$`·따옴표가 든 글이 들어가고, 명령줄에 바로 쓰면 진행자의 셸이 그 안의 명령을 먼저 실행한다. 그래서 지시는 파일 쓰기 도구(Write)로 `<지시 파일>`(`$TMPDIR/source-workflow-<이름>-<역할>.md`의 절대 경로)에 쓰고 `"$(cat <지시 파일>)"`로 넘긴다. 이렇게 읽은 글은 다시 실행되지 않고 한 인자로 그대로 간다.

```bash
# source-researcher·source-reviewer도 같은 옵션으로 띄운다(검토 사본도 같은 저장소의 브랜치와 원격을 쓴다)
cd <W> && hc-child claude "$(cat <지시 파일>)" --agent source-builder \
  --disallowedTools 'Bash(git commit *)' 'Bash(git push *)' 'Bash(git -C * commit *)' 'Bash(git -C * push *)'
hc wait <주소> --timeout 1800       # 그 창 하나만 기다린다. 결과의 reason이 timeout이면 아직 일하는 중이다
hc read <주소> --lines 200          # 결과 읽기. 시간 초과·blocked가 나오면 지시를 다시 보내기 전에 먼저 읽는다
hc send <주소> "$(cat <지시 파일>)"   # 다음 지시도 파일로
hc kill <주소>                      # 진행자가 띄운 창만 닫는다
```
`--agent`로 띄우면 에이전트 본문이 기본 시스템 프롬프트를 대신하고 CLAUDE.md와 이 저장소의 훅은 그대로 걸린다(https://code.claude.com/docs/en/sub-agents). 하위 창은 이 대화를 모르니 지시에 목표, 넘겨받은 파일 경로, 승인된 스펙 조각을 다시 쓴다.

## 흐름
| 단계 | 할 일 | 끝났다는 조건 |
|---|---|---|
| 1. 준비 | `test -n "${HC_TERMINAL_ID:-}"`가 실패하면 hc 터미널 안에서 다시 부르라고 알리고 멈춘다. `git fetch origin && git worktree add .claude/worktrees/<이름> -b claude/<이름> origin/main`. 그 절대 경로가 `<W>`. `git -C <W> rev-parse HEAD`로 시작 커밋을 적어 둔다. 커밋 금지 규칙은 명령 글자로만 맞춰 `git -c ... commit` 같은 다른 모양은 지나가므로(https://code.claude.com/docs/en/permissions "isn't a security boundary") 7단계에서 이 값과 비교한다 | 작업 폴더가 있고 시작 커밋을 적었다 |
| 2. 조사 | `source-researcher`를 `<W>`에서 띄우고 분야나 출처 이름을 준다. 키를 기다리면 키 이름을 사람에게 전하고, 사람이 `<W>/.env.local`에 넣었다고 하면 이어 가라고 보낸다 | 보고서 경로와 질문을 받았다. 쓸 출처가 없으면 이유를 알리고 끝낸다 |
| 3. 멈춤 1: 승인 | 비교표, 집계, 질문과 `docs/spec.md`에 더할 조각(수용 조건·만드는 순서)을 사람에게 보인다. 사람이 승인하면 진행자가 그 조각을 그대로 `<W>/docs/spec.md`에 적고 `git -C <W> diff -- docs/spec.md`를 보인다. 사람이 그 diff를 확인하고 필요한 키를 `<W>/.env.local`에 넣었다고 답할 때까지 4단계를 시작하지 않는다 | `<W>/docs/spec.md`에 승인된 조각이 있고 사람의 확인 답이 있다 |
| 4. 만들기 | 조사 창을 닫고 `source-builder`를 `<W>`에서 띄운다. 지시에는 보고서 경로와 `docs/spec.md`에서 승인된 조각의 위치(절 이름)만 준다. 에이전트 화면에 승인 창, 새 패키지, 보호 파일 수정, 스펙에 없는 분야·문구·무료 기준이 나오면 사람에게 먼저 묻는다. `source-builder`가 점검 실패를 2번 고친 뒤에도 실패한다고 답하면 5단계로 가지 않고 7단계로 가서 실패 출력을 보인다 | 점검 출력이 통과했다는 답을 받았고 `pnpm check && pnpm test`를 진행자가 `<W>`에서 다시 돌려 통과를 봤다. 그 출력 끝부분을 5단계 검토 지시에 붙인다. 또는 실패를 2번 고친 뒤 멈췄다 |
| 5. 검토 | 아래 '검토' | 두 문제 목록을 받았고 `<W>`가 검토 전과 같다 |
| 6. 고치기 | 문제마다 코드나 실제 응답으로 맞는지 확인하고 맞는 것만 `hc send`로 `source-builder`에 넘기고 `hc wait <만들기 창 주소>`로 그 창만 기다린다. 고친 뒤 4단계 끝의 점검을 다시 돌리고 5단계로 돌아간다. 고치기는 최대 2번이고, 그 뒤에도 남은 문제는 7단계에서 보인다 | 맞는 문제가 0건이거나 고치기를 2번 했다 |
| 7. 멈춤 2: 커밋 전 | `git -C <W> rev-parse HEAD`를 1단계의 시작 커밋과 비교한다. 다르면 에이전트가 커밋한 것이라 `git -C <W> log --stat <시작 커밋>..HEAD`를 보고 맨 앞에 붙인다. 아래 '보고'를 사람에게 보인다. 띄운 창을 닫고 검토 사본을 지운다 | 사람이 커밋할지 정한다 |

## 검토
1. `<W>`의 상태를 적어 둔다. 원래 있던 파일의 변경과, 커밋 안 한 새 파일의 내용까지 지문으로 남긴다(`git diff`는 새 파일을 보지 않는다): `git -C <W> diff HEAD --binary | shasum; (cd <W> && git ls-files --others --exclude-standard -z | xargs -0 shasum | shasum)`
2. 사본을 만든다: `sh <W>/.claude/skills/source-workflow/scripts/review-copy.sh <W> "$TMPDIR/review-<이름>-<회차>"`. 마지막 줄에 찍힌 절대 경로가 `<C>`. 변경에 키 파일(`.env*`)이 있으면 사본을 만들지 않고 실패한다. 그러면 검토하지 않고 사람에게 그 파일 이름을 보인다
3. 두 검토자를 `<C>`에서 동시에 띄운다. 서로의 결과는 주지 않는다. 지시에는 승인된 스펙 조각, 4단계에서 진행자가 돌린 점검 출력의 끝부분, `references/review.md`를 읽고 그 형식으로 답하라는 말만 쓴다
   - `cd <C> && hc-child claude "$(cat <지시 파일>)" --agent source-reviewer --disallowedTools 'Bash(git commit *)' 'Bash(git push *)' 'Bash(git -C * commit *)' 'Bash(git -C * push *)'`
   - `cd <C> && hc-child reviewer "$(cat <지시 파일>)"` (Codex 대화 모드, `--sandbox read-only`. `hc-review codex`는 지시문을 받지 않아 같은 기준을 줄 수 없다)
4. 두 검토 창만 하나씩 기다린다: `hc wait <Claude 검토 주소> --timeout 1800`, `hc wait <Codex 검토 주소> --timeout 1800`. `--children all`은 만들기 창과 지난 창까지 기다리므로 쓰지 않는다. 결과의 reason이 timeout이면 아직 일하는 중이니 다시 기다리고, blocked면 사람에게 묻는다. 끝난 창은 `hc read <주소> --lines 200`으로 읽고, `references/review.md` 형식의 문제 목록이나 `없음`이 화면에 있을 때만 닫는다
5. 1번을 다시 돌려 차이가 0인지 본다. 다르면 사람에게 알리고 멈춘다

## 보고
- 바뀐 파일(`git -C <W> status --short`)과 마지막 점검 출력
- `add-source` 8단계 보고 항목
- 검토자별 문제 수, 맞은 문제·틀린 문제, 두 검토자의 의견이 갈린 곳, 남은 문제
- 사람이 끼어든 횟수와 이유
- 사람이 할 일: 커밋, 푸시, PR, 합치기 전 Vercel에 넣을 키 이름
