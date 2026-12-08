---
name: evidence-first
description: CLAUDE.md, docs/harness/(하네스), docs/tech/(스택·결제 설정), docs/design/workflow.md·guides/, .claude/(훅·권한·스킬·규칙·에이전트)를 만들거나 바꿀 때 쓴다. "훅 어떻게", "하네스 정리", "스킬 만들어", "규칙 추가", "설정해 줘", "이게 근거 있니", "공식 문서대로"라는 말이 나와도 쓴다. 작업 방식을 Anthropic 공식 문서와 GitHub 실사례에 근거해 쓰게 하는 스킬이다. 기억이나 예전 메모만으로 쓰고 싶어질 때가 바로 이 스킬을 쓸 때다.
paths:
  - CLAUDE.md
  - docs/harness/**
  - docs/tech/**
  - docs/design/workflow.md
  - docs/design/guides/**
  - .claude/**
---

# Evidence First: 근거를 먼저 열고 쓰기

## 왜 이 순서인가
작업 방식 문서와 설정은 다음 작업에서 에이전트가 그대로 따른다. 여기에 추론이 사실처럼 들어가면 틀린 방식이 반복된다. 실제로 이 저장소의 하네스 훅 설명은 예전 메모와 실무 관행을 섞어 쓰는 바람에 공식 동작과 반대인 줄이 들어갔다. 예를 들어 "훅이 고장 나면 막힘"이라고 썼지만, 공식 기본 동작은 그대로 진행되고 막으려면 `onFailure: "block"`이 필요하다. Claude Code는 버전마다 바뀌므로, 쓰는 그 시점에 원문을 열어 보는 것만이 확인이다.

기술 문서(`docs/tech/`, `docs/harness/`)의 목적은 에이전트가 읽고 바로 구현하는 것이다. 그래서 영역마다 이 프로젝트에서 정한 것과 구현할 때 열 공식 문서 링크를 쓴다. 기술을 고르는 기준은 많이 쓰는가가 아니라 이 제품의 요구(1인 운영, 한 턴 처리 경로, 메시지 수 세기)에 맞는가다.

## 절차
1. **질문을 한 줄로 적는다.** 예: "Stop 훅이 실패하면 어떻게 되나", "파일 보호는 무엇으로 하나"
2. **공식 문서를 먼저 연다.** 아래 1순위에서 해당 페이지를 직접 열어 관련 문장을 찾는다. 검색 결과 요약이나 기억으로 대신하지 않는다.
3. **GitHub 실사례를 찾는다.** 공식 문서가 "무엇이 가능한지"를 말한다면, 실사례는 "사람들이 실제로 어떻게 쓰는지"를 보여 준다. 별이 많거나 실제 제품인 저장소의 파일을 직접 연다.
4. **`research/<주제>/report.md`에 남긴다(주제 이름은 영어 소문자-하이픈).** 공식 문장 요약 + URL, 실사례 표(저장소·무엇·막는가), 서로 다른 점, 확인 못 한 것. 이미 있는 보고서면 거기에 더한다.
5. **문서에 쓴다.** 구현·판정에 필요한 줄만 쓰고, 에이전트가 열 공식 문서 URL을 그 줄에 둔다. 자세한 근거는 research 링크 한 줄로. 지시 파일(CLAUDE.md, 스킬, 규칙, 작업 방식 문서)이면 쓰기 전에 [references/writing-rules.md](references/writing-rules.md)의 "더하기 전에"부터 한다.
6. **추론이 남으면 알리고 묻는다.** 근거로 바로 뒷받침되지 않는 판단은 research 보고서의 "확인 못 한 것"에 적고 사용자에게 알린다. 사용자가 보거나 겪는 것이면 CLAUDE.md "질문 먼저"대로 쓰기 전에 묻는다.

## 출처 순위
| 순위 | 어디 |
|---|---|
| 1 | code.claude.com/docs (hooks, hooks-guide, permissions, skills, sub-agents, best-practices, memory), docs.claude.com, anthropic.com/engineering, github.com/anthropics (skills, claude-code 이슈). 기술 문서는 그 기술의 공식 문서(Next.js, Supabase, Vercel, Claude API, Paddle 등) |
| 2 | 실제 제품·대형 오픈소스 저장소의 `.claude/`, `CLAUDE.md`, 훅 스크립트. 많이 쓰는 스킬 모음(mattpocock/skills, obra/superpowers, addyosmani/agent-skills, EveryInc/compound-engineering-plugin 등, 목록은 `research/popular-skill-setups/notes/github_skills.md`). 이름 있는 실무자의 1차 글 |
| 3 | 블로그 요약, 튜토리얼, 집계 사이트: 근거로 쓰지 않고 실마리로만 |
- 공식과 관행이 다르면 공식을 따르고, 차이를 research에 적는다.
- 하나의 근거를 여러 문장으로 부풀리지 않는다. 근거가 말하는 범위까지만 쓴다.

## 도구 메모
- 공식 문서: 내장 브라우저로 열고 `document.body.innerText`에서 핵심 단어로 찾는다.
- GitHub 코드 검색: `gh api -X GET search/code -f q='"Stop" filename:settings.json path:.claude'`. 코드 검색은 분당 10회 제한이 있으니 검색 사이에 몇 초 쉰다. 파일 본문은 `gh api repos/<owner>/<repo>/contents/<path> --jq .content | base64 -d`
- 저장소의 별 수와 마지막 커밋 날짜도 함께 본다(오래된 예시 거르기).

## 끝났다는 기준
- 기술 문서라면 영역마다 이번에 실제로 연 공식 문서 링크가 있다.
- 근거 URL이 research 보고서에 있고, 이번에 실제로 연 페이지다.
- 근거 없이 판단한 것은 사용자에게 따로 알렸다.
- 지시 파일(CLAUDE.md·스킬·규칙)을 바꿨다면 writing-rules.md의 "끝내기 전"을 마쳤다.
