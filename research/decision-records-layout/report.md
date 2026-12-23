# 결정·승인 기록과 문서 폴더 양식

질문: 결정과 승인을 어떻게 기록하나, 그리고 이 저장소의 문서 폴더·파일 이름이 업계 표준과 맞나. 확인한 날 2026-12-18. 원자료: [승인·진행 기록](notes/approval-and-progress.md), [폴더·파일 이름](notes/folder-and-file-names.md).

## 결론
- 결정 기록 폴더 `docs/decisions/`와 이름 `NNNN-영어-소문자-하이픈.md`는 MADR 표준과 같다(https://adr.github.io/madr/)
- 큰 프로젝트는 승인한 사람을 이름으로 남긴다: MADR `decision-makers`, Kubernetes KEP `approvers`, Python PEP `PEP-Delegate`·`Resolution`
- 바뀐 결정은 새 번호로 쓰고 옛 기록은 `superseded`로 둔다(https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
- MADR 저장소는 첫 기록을 0000 "ADR을 쓰기로 함"으로 둔다
- `01-`·`04-` 같은 문서 번호는 표준이 아니라 idea-to-revenue 스킬의 단계 번호다
- 저장소 첫 화면 파일 `README.md`는 GitHub가 루트·`docs/`·`.github/`에서 찾아 보인다(https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)

## 반영
[결정 0000](../../docs/decisions/0000-record-decisions-as-adr.md)

## 아직 반영하지 않은 것
- 스펙의 "만드는 순서" 표에 조각별 상태 칸(승인한 사람·날짜, 구현 중, 완료 PR 번호)을 두는 것(notes/approval-and-progress.md 4절)
