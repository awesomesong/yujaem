# 출처 추가 워크플로우: 근거

2026-12-17. `docs/harness/source-workflow.md`를 무엇에 근거해 썼는지.

## 사용자 결정
첫 작업은 수집 출처 조사와 추가, 자동 진행은 커밋 전까지, 검토는 Claude와 Codex 둘 다, 쓰는 곳은 유잼만.

## 공식 문서에서 확인한 것
| 확인한 것 | 출처 |
|---|---|
| herdr `agent start`는 이미 있는 셸 칸이 필요하고 칸을 만들지 않는다. `--` 뒤 인자는 그대로 넘어간다 | [herdr 0.9.5 자동화 문서](https://raw.githubusercontent.com/herdrdev/herdr/v0.9.5/docs/next/website/src/content/docs/agent-automation.mdx) |
| `idle`·`done`은 입력을 받을 수 있다는 뜻이다. 시간 초과나 `agent_prompt_stalled`는 지시가 안 들어갔다는 증거가 아니다 | 같은 문서 |
| 이미 `blocked`인 에이전트에 지시를 보내면 입력 없이 `agent_blocked`가 온다 | 같은 문서 |
| `claude --agent <이름>`은 세션 전체에 그 에이전트의 도구 제한과 모델을 쓴다. 본문이 기본 시스템 프롬프트를 대신하고 CLAUDE.md는 읽는다 | [Claude Code 에이전트](https://code.claude.com/docs/en/sub-agents) |
| `disallowedTools`에 `Bash(git push *)`처럼 쓰면 Bash 전체가 빠진다. 커밋만 막는 데는 쓸 수 없다 | 같은 문서 |
| 실행 옵션 `--disallowedTools`의 `Bash(git push *)`처럼 범위가 있는 규칙은 도구를 남기고 맞는 명령만 거부한다. 규칙은 거부 → 확인 → 허용 순으로 보고 먼저 맞는 것이 정한다. `git -C . push`처럼 다르게 쓴 명령은 맞지 않는다 | [CLI 옵션](https://code.claude.com/docs/en/cli-reference), [권한](https://code.claude.com/docs/en/permissions) |
| 스킬의 `disable-model-invocation: true`는 사람이 `/이름`으로 부를 때만 실행한다 | [스킬](https://code.claude.com/docs/en/skills) |
| Codex는 작업 전에 `AGENTS.md`를 읽는다 | [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |

## 실사례
| 저장소 | 무엇 |
|---|---|
| [anthropics/claude-code-action](https://github.com/anthropics/claude-code-action/blob/main/docs/security.md) (1만★, 2026-12-16 갱신) | 에이전트의 푸시를 막으려면 `--disallowedTools "Bash(git push:*)"`를 준다 |
| [sierraxdev/XDev.Outbox](https://github.com/sierraxdev/XDev.Outbox) (0★) | `disable-model-invocation: true` 스킬이 `claude --agent orchestrator`로 띄운 진행자에게 단계를 맡긴다. 별이 없어 모양만 참고 |

## 이 맥에서 확인한 것
herdr 0.9.5, Claude Code 2.1.351, Codex 0.178.0(ChatGPT 로그인됨). Claude 세션은 herdr 칸이 아니라 hc(herdr-core) 터미널에서 돈다. `HERDR_ENV`·`HERDR_PANE_ID`가 없고 `HC_TERMINAL_ID`가 있어, 하위 창은 `hc-child`(`herdr-core run --bg`)로 띄운다. `hc wait`·`hc read`·`hc send`·`hc kill`이 herdr `agent wait`·`read`·`prompt`와 같은 일을 한다(`hc --help`). 개인 설정 `.claude/settings.local.json`은 커밋과 푸시 명령을 묻지 않고 허용한다. 그래서 말로 된 지시 외에 권한으로도 막아야 한다.

## 추론해서 정한 것
고치기 최대 2번, 검토 사본 따로 만들기, 일부러 넣을 문제 3개는 공식 문서가 아니라 이 저장소의 사정에 맞춰 정했다.

## 확인 못 한 것
- Codex `read-only`가 작업 폴더 밖 파일과 `.env` 읽기, 네트워크를 막는지. 명령 실행에 승인이 필요한지도 문서 요약끼리 달랐다. 그래서 사본에 키 파일을 두지 않지만, 같은 맥의 다른 폴더에 있는 키 파일까지 막는다고는 말할 수 없다
- 커밋과 푸시만 막는 실행 옵션이 실제로 개인 설정의 허용보다 앞서는지. 공식 문서는 거부가 먼저라고 하지만 이 맥에서 돌려 보지 않았다. `sh -c "git commit"`처럼 감싼 명령은 규칙에 맞지 않는다
- Codex `reviewer` 템플릿이 긴 지시를 받고 `references/review.md` 형식대로 답하는지
- 조사·구현·검토를 에이전트로 나누는 실사례는 별이 많은 저장소에서 찾지 못했다
