# GitHub 실사례: 여러 코딩 에이전트를 역할로 나눠 쓰기

조사일 2026-12-17. 하위 에이전트가 `gh api`로 파일을 직접 열어 모았다. ✔ 표시는 메인 세션이 `gh api`로 별 수와 인용을 다시 확인한 것.

## 사례
1. **openai/codex-plugin-cc** ✔ 35,990★, 2026-07-08 — Codex 공식 Claude Code 플러그인
   - Claude가 메인. `/codex:review`, `/codex:adversarial-review`는 읽기 전용("It does not fix code"). `/codex:rescue`는 일을 Codex에 넘긴다(기본 쓰기 허용).
   - ✔ `skills/codex-result-handling/SKILL.md`: "After presenting review findings, STOP. … ask the user which issues, if any, they want fixed … Auto-applying fixes from a review is strictly forbidden"
   - ✔ Codex가 실패하면 Claude가 대신 구현하지 말고 실패를 보고하고 멈춘다.
   - 선택: Stop 훅 검토 관문. README 경고 "can create a long-running Claude/Codex loop and may drain usage limits quickly"
2. **ecomvessel/claude-codex-crosscheck** ✔ 14★, 2026-12-06 — 작지만 설명이 자세함
   - 코드 쓰기 전에 서로의 *계획*을 검토. Claude → `codex exec --sandbox read-only`, Codex → `claude -p --tools Read,Grep,Glob --permission-mode plan`.
   - ✔ 프롬프트 규칙이라 "best-effort"; 꼭 막아야 하면 CI나 git 훅으로.
   - ✔ "about 400 reviews used up a week's Codex allowance in 2 days." 모든 diff·커밋에 쓰지 말 것.
3. **nicobailon/pi-subagents** ✔ 4,367★, 2026-12-17 — pi 확장
   - pi가 부모, scout·worker·reviewer·oracle이 자식. Codex·Claude Code도 자식으로 띄움. `codex-exec`는 읽기 전용, `codex-exec-writer`만 쓰기.
   - ✔ 권장 순서 "`clarify → scout → worker → fresh reviewers → worker`"
   - ✔ "Installing the extension does not start an automatic reviewer" — 검토는 지시해야 돈다.
   - pi 본체(earendil-works/pi, 127k★)는 하위 에이전트를 일부러 빼고 확장으로 맡긴다.
4. **BeehiveInnovations/pal-mcp-server** ✔ 11,925★, 2026-11-23 — `clink`로 다른 CLI를 `planner`·`codereviewer` 역할로 띄우고 최종 보고만 받는다. 기본 플래그가 권한을 푼 상태(Codex `--dangerously-bypass-approvals-and-sandbox`)라 읽기 전용으로 쓰려면 빼야 한다.
5. **skills-directory/skill-codex** 1,493★ — Claude가 `codex exec … --sandbox read-only`로 분석을 맡기고 stdout만 받는다(stderr는 버려 문맥을 아낌).
6. **smtg-ai/claude-squad** ✔ 8,988★ — Claude Code·Codex·Gemini·Aider를 tmux 세션과 worktree마다 띄움. 역할 고정 없음. 사람이 diff를 보고 커밋.
7. **BloopAI/vibe-kanban** 29.0k★ — 이슈마다 작업 공간. 사람이 diff에 의견을 달고 PR을 머지.
8. **kbwo/ccmanager** 1,291★ — worktree별 세션 관리, 상태 표시와 상태 변화 훅. 역할 고정 없음.
9. **Jedward23/Tmux-Orchestrator** 1,823★, 마지막 갱신 2025-07(오래됨) — Claude만, 3단(오케스트레이터 → PM → 엔지니어). 함정 표: 흐린 지시 → 표류, 일 과다 → 문맥 넘침, 커밋 안 함 → 작업 유실.

## 글
- Zack Proser — https://zackproser.com/blog/codex-reviews-claudes-diffs : Claude는 커밋 없이 고치고, Stop 훅이 diff와 과제(대화 기록 제외)를 Codex에 보냄. approve/comment/block, block이면 Claude가 고침. 인증·결제·마이그레이션은 항상 검토. "The cross-model loop protects the code. It can't protect the decision."
- ClaudeFolio — https://claudefolio.com/blog/why-i-use-codex-to-review-claude-code-and-vice-versa : 서로 검토, 사람이 어떤 지적이 맞는지 고름. "both models can share a blind spot", 시간과 토큰이 든다.

## 확인 못 함
codex-plugin-cc의 `hooks.json`, crosscheck 템플릿 본문, 다른 블로그 글(dev.to 등)은 열지 않았다.
