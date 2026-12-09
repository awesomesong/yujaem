# 브랜치·PR 흐름 근거

질문: 브랜치를 만들고 PR을 여는 과정이 왜 꼬였고, 무엇으로 막나.
결정: 새 작업은 `origin/main`에서 새 브랜치, 다른 세션이 쓰는 폴더면 워크트리, PR은 항상 `--base main`, 합친 브랜치에 다시 커밋하지 않음. 검사는 `scripts/check_branch.py`를 Claude Code 훅과 git `pre-commit` 훅이 같이 쓴다.

## 꼬인 일 (2026-12-10 저장소 확인)
| 일 | 무엇이 | 결과 |
|---|---|---|
| main이 아닌 기준 | PR #48 기준이 `claude/verify-before-after`. 예전 #32도 같음 | 합쳐도 main에 안 들어가 #49를 다시 만듦 |
| 합친 브랜치 재사용 | `claude/verify-before-after`(#46 → #49), `claude/api-boundary-check`(#47 → #54) | 이미 합친 브랜치에 새 커밋이 쌓임 |
| 같은 일 두 번 | #54가 이미 합친 #53과 같은 변경 | 워크트리와 원래 폴더에서 따로 만듦 |
| 한 폴더 공유 | 원래 폴더가 합쳐진 `claude/verify-a11y-layout`에 머물고 다른 세션 변경 16개가 커밋 안 됨. 로컬 main은 원격보다 16커밋 뒤 | 새 브랜치를 오래된 main이나 남의 브랜치에서 갈라냄 |
| 저장소 설정 | `delete_branch_on_merge=false` | 합친 브랜치가 원격에 남음 |

## 공식 문서
| 주제 | 문서 | 내용 |
|---|---|---|
| PR 기준 | https://cli.github.com/manual/gh_pr_create | 기준은 `--base` → `gh-merge-base` 설정 → 기본 브랜치 순서로 정한다 |
| 기본 브랜치 | https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-branches | 따로 정하지 않으면 기본 브랜치가 새 PR의 기준이다. 새 브랜치는 보통 기본 브랜치에서 만든다 |
| 합친 브랜치 지우기 | https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches | "Automatically delete head branches"를 켜면 합친 PR의 head 브랜치를 지운다(설정 > General > Pull Requests) |
| 병렬 세션 | https://code.claude.com/docs/en/common-workflows | 동시에 고친 내용이 부딪히지 않게 워크트리로 병렬 세션을 돌린다. 워크트리마다 따로 체크아웃·브랜치 |
| git 훅 | https://git-scm.com/docs/githooks | `pre-commit`은 `git commit`이 부르고 0이 아니면 커밋을 멈춘다. `--no-verify`로 건너뛴다 |

## 스킬 모음
- obra/superpowers `using-git-worktrees`: 작업마다 떨어진 워크트리를 쓰고, 플랫폼 기본 도구를 먼저 쓴다.
- obra/superpowers `finishing-a-development-branch`: 기준 브랜치를 "당연히 main"이라 넘기지 말고 확인하라고 한다. GitHub에서 합친 뒤 브랜치 정리는 다루지 않는다.
- 이 저장소는 PR 기준을 항상 main으로 정했다. 쌓아 올린 PR(#48처럼 다른 PR 브랜치를 기준으로)은 합쳐도 main에 안 들어가는 일이 실제로 있었다.

## 확인 못 한 것
- 기준 브랜치가 지워질 때 열린 PR이 기본 브랜치로 자동으로 바뀌는지는 공식 문서에서 찾지 못했다.
- 합친 브랜치 검사는 `gh pr list`로 GitHub에 묻는다. 오프라인이거나 gh가 없으면 통과시킨다.
- squash 합치기를 쓰지 않으므로 합친 브랜치 끝 커밋은 main에 그대로 있다. 검사는 이 방식에 기대지 않고 PR 기록을 본다.
