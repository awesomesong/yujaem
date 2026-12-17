# 0001. 기획 문서 폴더를 docs/로, 경로 이름을 영어로

상태: 승인 · 날짜: 2026-12-09 · 결정한 사람: awesomesong

## 상황
- 저장소를 처음 연 사람은 README보다 폴더 목록을 먼저 본다. 명세·결정·하네스 문서가 `venture/`(idea-to-revenue 스킬의 폴더 이름) 안에 있어서 아무도 열어 보지 않는다
- 조사 폴더 102개가 한글과 띄어쓰기 이름이다. 셸 명령에서 따옴표를 빠뜨리면 실패하고, 링크가 그대로 쓴 것과 `%20` 모양으로 섞여 있다
- 참고한 세 저장소(superpowers, agent-skills, pstack)는 모두 `docs/`와 영어 소문자-하이픈 이름을 쓴다

## 결정
- `venture/` → `docs/`, `venture/docs/tech/` → `docs/tech/`, `venture/docs/anti-patterns.md` → `docs/anti-patterns.md`
- 하네스 설명서만 따로 뺀다: `venture/docs/tech/harness.md` → `docs/harness/harness.md`. pstack처럼 폴더 목록만 봐도 하네스가 보이게 한다. 실제 장치(`.claude/`, `.github/`, `scripts/`, 테스트 파일)는 그 자리에 둔다
- `research/<한글 주제>/` → `research/<영어-소문자-하이픈>/`. 지난 기획(한국어 학습 앱) 주제 62개는 `research/archive/<영어 이름>/`로 모은다. 조사 내용은 고치지 않고 링크와 경로 문자열만 고친다
- 옛 주소로 가는 안내나 연결은 남기지 않는다
- idea-to-revenue 스킬을 저장소 안(`.claude/skills/`)으로 옮기고 전역 복사본은 지운다
- 한글 경로가 다시 생기지 않게 `scripts/check_docs.py`가 막는다. CI에서도 돈다

## 비교한 선택지
| 선택지 | 장점 | 단점 | 판단 |
|---|---|---|---|
| 이름 유지 + README 지도 | 바꿀 곳이 없다 | 폴더 목록만 보는 사람에게는 여전히 안 보인다 | 제외 |
| 루트 HARNESS.md + venture/README.md | 변경이 작다 | venture/는 여전히 아무도 안 연다 | 제외 |
| product/로 바꾸기 | 뜻이 분명하다 | docs/만큼 익숙하지 않다 | 제외 |
| docs/로 바꾸기 | 누구나 여는 이름이고 세 저장소와 같다 | 바꿀 경로가 많고 스킬도 고쳐야 한다 | 선택 |

## 감수한 것
- 한 번에 많은 파일이 바뀐다. 문서·코드·빌드·DB 초기화·hook 점검으로 확인한다
- idea-to-revenue가 yujaem 전용이 되어 새 프로젝트에서는 자동으로 불리지 않는다
- 보호 파일의 경로 문자열과 check_docs.py 예외는 사람의 허락을 받아 고쳤다. "사람만 고친다" 규칙은 그대로 둔다
- 이미 적용된 마이그레이션 5개의 주석을 고친다. `supabase db reset`으로 확인한다

## 다시 볼 때
- 새 사업 아이디어 프로젝트를 시작할 때: idea-to-revenue를 따로 스킬 저장소로 뺄지
