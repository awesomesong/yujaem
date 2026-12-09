# 커밋 메시지·PR 규칙 근거

질문: 이 저장소의 커밋 메시지와 PR을 어떤 형식으로 쓰고, 무엇으로 지키게 하나.
결정: 영어 type + 한국어 설명의 Conventional Commits, PR 본문 5칸 템플릿, PR 제목 CI 검사, 합치기는 merge 커밋 유지(사용자 선택).

## 왜 지금까지 형식이 없었나
- 저장소에 커밋·PR 규칙이 없었다(CLAUDE.md, `docs/harness/`, `.github/`에 템플릿·commitlint 없음).
- Claude Code에는 내장 커밋·PR 지시가 있고 `includeGitInstructions`로 끌 수 있다(https://code.claude.com/docs/en/settings-reference). 저장소 규칙이 없으면 이전 커밋 말투를 따라가 한국어 한 문장이 이어졌다.
- https://code.claude.com/docs/en/common-workflows "Create pull requests"와 https://code.claude.com/docs/en/best-practices에는 커밋·PR 형식 규칙이 없다. 형식은 저장소가 정해야 한다.

## 공식 문서
| 주제 | 문서 | 내용 |
|---|---|---|
| 형식 | https://www.conventionalcommits.org/en/v1.0.0/ | `<type>[optional scope]: <description>`. `feat`·`fix`만 정해져 있고 다른 type은 써도 된다. 큰 변경은 `!`. 설명 언어는 정하지 않는다 |
| PR 템플릿 | https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository | 루트, `docs/`, `.github/`의 `pull_request_template.md`. 기본 브랜치에 합쳐져야 적용된다 |
| gh로 PR 열기 | https://cli.github.com/manual/gh_pr_create | `--body`는 본문 그대로, 템플릿은 `--template`으로 지정. 그래서 Claude가 칸을 직접 채우게 CLAUDE.md에 적었다 |
| squash 메시지 | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/configuring-commit-squashing-for-pull-requests | 기본값은 커밋 1개면 그 커밋, 2개 이상이면 PR 제목 + 커밋 목록. "PR 제목" 등으로 바꿀 수 있다 |
| PR 제목 검사 | https://github.com/amannn/action-semantic-pull-request | PR 제목이 Conventional Commits인지 검사. `pull_request` 이벤트 권장, 권한 `pull-requests: read`. type 기본 목록은 commitizen. 최신 v6.1.4 |

## 실사례 (2026-12-09 확인)
| 저장소 | 별 | 커밋·PR 제목 | PR 템플릿 |
|---|---|---|---|
| supabase/supabase | 116k | `docs(auth): …`, `chore(docs): …` | Problem / Solution / (Preview links) |
| shadcn-ui/ui | 130k | `fix(ui-sdk): …` | — |
| toss/es-toolkit | 11k | `fix(compat/rest): …`, `docs: …` | — |
| toss/frontend-fundamentals | 2k | `fix(a11y): …`와 한국어 문장 섞임 | — |
| vercel/next.js | 144k | 형식 없는 문장 + `(#번호)` | 기여 종류별 체크리스트 |
| vitejs/vite | 85k | Conventional Commits | `semantic-pull-request.yml`: 같은 액션을 커밋 SHA로 고정 |
| backnotprop/pstack | — | `opening-a-pr.md`: `type(scope): subject` | Why / What changed / Scope / Tradeoffs / Blast Radius / Verification |

스킬 모음: obra/superpowers `finishing-a-development-branch`는 "저장소 PR 템플릿과 관례를 따른다"고만 한다. addyosmani/agent-skills `git-workflow-and-versioning`은 `<type>: <설명>`과 "무엇보다 왜"를 쓰라고 한다. 셋 다 저장소 규칙을 강제하지는 않아, 규칙을 저장소 안(CLAUDE.md·템플릿·CI)에 두었다.

## 이 저장소에서 정한 것
- type은 영어, 설명은 한국어: 명세가 설명 언어를 정하지 않고, 검사 액션은 type만 본다.
- PR 본문 칸: 지금까지 쓴 이유 / 바뀐 것 / 확인 / 하지 않은 것에 pstack의 Blast Radius를 따라 "영향 범위"를 더했다.
- merge 커밋 유지: main에는 `Merge pull request #N` 커밋과 브랜치 커밋이 함께 남는다. 그래서 브랜치 커밋도 형식을 지켜야 한다.

## 확인 못 한 것·하지 않은 것
- 검사는 `scripts/check_commit_msg.py` 하나로 세 곳에서 한다: Claude Code PreToolUse(Bash) 훅(`git commit -m`, `gh pr create|edit --title`), git `commit-msg` 훅(`.githooks/`), PR CI(`commit-msg.yml`, merge 아닌 커밋 첫 줄).
- git 훅을 더한 이유: PR #41은 `ai-agent-skill-study` 폴더에서 시작한 세션이 `cd ~/coding/yujaem && git commit … && gh pr create …`로 만들어 Claude Code 훅이 돌지 않았다. 공식 문서: "Claude Code reads the shared `.claude/settings.json` from the session's primary working directory"(https://code.claude.com/docs/en/settings). git `commit-msg`는 "invoked by git-commit and git-merge … Exiting with a non-zero status causes the command to abort"(https://git-scm.com/docs/githooks). 훅 폴더는 `core.hooksPath`로 저장소 안에 둔다(husky도 같은 방식: https://github.com/typicode/husky). commitlint는 Node 설정 파일이 더 늘어 쓰지 않았다. `-F` 파일이나 편집기로 쓴 커밋 메시지는 훅이 읽지 못해 CI에서 잡힌다.
- 내장 커밋·PR 지시의 정확한 문구는 공개 문서에 없어, CLAUDE.md 규칙과 겹치는지 확인하지 못했다.
- 한국어 설명이 액션의 기본 검사를 통과하는지는 첫 PR에서 확인한다(기본 `subjectPattern` 없음).
