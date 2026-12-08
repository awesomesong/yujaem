# 숙련 개발자의 AI 에이전트 1인 개발 루프 — 실무자 1차 기록 정리

조사일 2026-12-03. [1차]=본인 글·공식 문서, [2차]=다른 사람이 전한 내용. 인용은 영어 원문 25단어 이하.
번호 [n]은 맨 아래 출처 목록.

## 1. Anthropic 공식 Claude Code Best practices (문서, 2026 현행) [1차] [1]
- 단계: 모를 땐 "인터뷰 → SPEC.md 작성" → **새 세션**에서 SPEC.md로 구현 → 검사 실행 → 별도 리뷰어가 SPEC 대비 검토. 작은 변경은 바로 실행.
- 스펙 분량: 정해 두지 않음. Claude가 객관식 질문을 계속 던져 빈 곳을 메우는 방식. "Interview me until you could write the spec, then write it to SPEC.md."
- CLAUDE.md: 짧게. 코드에서 알 수 있는 것(구조·아키텍처)은 빼고 명령어·함정·레포 밖 결정·"두 번 고친 것"만. 메모리 가이드 권장 200줄 이하.
- 검증: 통과/실패가 나오는 검사(테스트, 빌드, 린트, 목업 옆 브라우저 스크린샷)를 주라. "Give Claude something it can run that comes back pass or fail." 완료 주장엔 증거(명령·출력·스크린샷) 요구.
- 강제: 예외 없는 규칙은 CLAUDE.md가 아니라 hook·deny 규칙(Stop hook으로 tsc 통과 전 종료 금지 예시).
- 리뷰: 대화를 안 본 새 서브에이전트로 diff를 SPEC에 대조, "skip style" 필수 — 리뷰어는 항상 뭔가 찾아내므로 다 고치면 과설계.
- 병렬: 작업마다 worktree(`claude -w`). 두 번째 세션 = 가장 싼 독립 리뷰어.
- "이제 그만해도 되는 것": 대문자 IMPORTANT, "think hard", 컨텍스트 강박, 아키텍처 설명을 CLAUDE.md에 쓰기.

## 2. Anthropic Engineering — 장시간 에이전트 하네스 (Justin Young, 2025-11-26) [1차] [2]
- 단계: 초기화 에이전트(기능 목록 JSON·진행 로그·init.sh·첫 커밋) → 코딩 에이전트가 세션마다 **기능 1개**.
- 스펙 형식: 기능마다 `description`, E2E `steps`, `passes:false`. JSON을 쓴 이유: 모델이 Markdown보다 덜 함부로 고침. 테스트 삭제·수정 금지.
- 검증: 단위 테스트·curl만으론 "완료" 오판 → Puppeteer로 사용자처럼 클릭·스크린샷하자 버그 발견이 크게 늘었음.
- 세션 시작 루틴: git log·진행 파일 읽기 → 앱 띄워 기본 E2E 확인 → 그다음 새 기능.
- 실패 패턴: 한 번에 다 하려 함, 너무 일찍 완료 선언.

## 3. Boris Cherny (Claude Code 책임자, X 스레드 2026-01) [2차: InfoQ 2026-01-10] [3]
- 단계: PR 단위로 plan mode에서 계획을 여러 번 다듬음 → auto-accept로 구현 → `/commit-push-pr`. "A good plan is really important!"
- 병렬: 터미널 5개 + 웹 5~10개, 각자 별도 checkout. 세션 10~20%는 버림.
- CLAUDE.md: 팀이 git으로 공유, 실수 날 때마다 규칙 추가, 당시 약 2.5k 토큰.
- 검증: 가장 중요한 팁이라고 함 — 피드백 루프(테스트·브라우저·시뮬레이터)가 결과를 2~3배 개선. Chrome 확장으로 모든 UI 변경 직접 확인.
- 기타: PostToolUse hook으로 포매터, 검증·단순화 서브에이전트를 슬래시 명령으로.

## 4. Harper Reed — "My LLM codegen workflow atm" (2025-02-16) [1차] [4]
- 단계(그린필드): 아이디어 다듬기 → 계획 → 실행 → 검증. 레거시는 작업 단위로만 계획.
- 스펙: 대화형 LLM이 "Ask me one question at a time…" 으로 인터뷰 → `spec.md`. 계획까지 "maybe 15 minutes".
- 계획: 추론 모델이 작은 단계별 프롬프트로 쪼갬(`prompt_plan.md`, `todo.md`), 고아 코드 없이 매 단계 연결. TDD 변형.
- 검증: 단계마다 테스트·앱 실행 후 다음으로.
- 느려지는 원인: 앞서 나가기("over my skis"), 병렬 봇 충돌·지옥 같은 머지.

## 5. Addy Osmani — "My LLM coding workflow going into 2026" (2026-01-04), "How to write a good spec for AI agents" (2026-01-13) [1차] [5][6]
- 단계: AI와 스펙 브레인스토밍(질문 반복) → spec.md(요구·아키텍처·데이터모델·테스트 전략) → 추론 모델로 단계 계획 → 작은 단계 구현·테스트 → 태스크마다 커밋. 계획 단계를 "waterfall in 15 minutes"라 부름.
- 스펙: 6영역(명령·테스트·구조·스타일·git·경계). 경계는 Always / Ask first / Never 3단. 지시가 많을수록 각각 덜 지킴("curse of instructions") → 작업에 필요한 스펙 조각만 넣기, 기능 바꿀 때 새 세션.
- UI 검증: Chrome DevTools MCP로 에이전트에게 DOM·콘솔·네트워크를 보여 줌.
- 병렬: 주 에이전트 1 + 리뷰용 1. 3~4개 병렬은 효과 있지만 정신적으로 지침. 처음엔 2~3개까지.
- 느려지는 원인: 계획 없이 한 번에 크게 요청, 테스트 부재, 병렬 스레드 감시.

## 6. Kieran Klaassen / Every — Compound Engineering (가이드, 업데이트 2026-05-29) [1차] [7][8]
- 단계: 원래 Plan → Work → Review → Compound. 2026-05엔 Ideate → Brainstorm → Plan → Work → Review → **Polish** → Compound.
- 시간 배분: 계획+리뷰 80%, 구현+축적 20%.
- 계획: 병렬 리서치 에이전트(레포 패턴·프레임워크 문서·모범 사례) + 사용자 흐름 분석 → 파일·단계 목록 계획.
- 리뷰: 14개 이상 전문 리뷰 에이전트 병렬, P1/P2/P3 분류 후 사람이 triage.
- Compound: 해결한 문제를 `docs/solutions/`와 CLAUDE.md에 남겨 다음 기능을 쉽게.
- UI: 버리는 "baby app"에서 프로토타입, 스크린샷 보며 고치는 design-iterator, Figma 대조 리뷰어, 취향을 스킬 파일로 명문화.
- Polish 추가 이유: "Sometimes everything technically works, but the product is still not good." 사람이 디자인·카피·느낌을 확인.

## 7. Geoffrey Huntley — Ralph (2025-07-14) [1차] [9]
- 구조: `while :; do cat PROMPT.md | claude-code ; done`. 매 반복 새 컨텍스트, **반복당 1개 항목**.
- 스펙: 프로젝트 초반 에이전트와 긴 대화 → `specs/` 폴더에 주제별 1파일. `fix_plan.md`(우선순위 목록, 자주 버리고 재생성), `AGENT.md`(빌드·실행법).
- 검증("back pressure"): 코드 생성은 싸고 검증이 어렵다. 타입체커·해당 단위 테스트·정적 분석.
- 궤도 유지: 같은 실수 반복 시 프롬프트에 "표지판" 추가. 잘못 만들면 스펙을 의심.
- 한계: 그린필드 90%까지용, 기존 코드베이스엔 안 씀. 플레이스홀더 구현 경향, 아침에 빌드 깨져 있을 수 있음. 시니어 판단이 필수.

## 8. Mitchell Hashimoto — "My AI Adoption Journey" (2026-02-05) [1차] [10]
- 단계: 챗봇 버리고 에이전트 → 자기 커밋을 에이전트로 재현해 감 잡기 → 하루 끝 30분 백그라운드 에이전트 → 확실한 작업만 위임 → 하네스 엔지니어링 → 늘 에이전트 1개 돌리기.
- 교훈 3: 작업을 명확히 쪼갤 것, 모호한 요청은 계획 세션과 실행 세션 분리, 검증 수단 제공.
- 하네스: 실수마다 AGENTS.md 한 줄 추가 또는 스크린샷·필터 테스트 스크립트 제작.
- 병렬 안 함: 한 번에 1개, 알림 끔(컨텍스트 전환 비용). 실패할 작업 위임이 가장 큰 낭비.

## 9. Peter Steinberger — "Just Talk To It" (2025-10) [1차] [11]
- 단계: 거의 없음. 대화로 옵션 논의("let's discuss", "give me options") → 승인 → 구현 → 같은 컨텍스트에서 테스트 작성 요청.
- 스펙: 큰 계획 파일 거의 안 씀. 큰 스펙 쓰고 몇 시간 돌리는 건 "the old way of thinking about building software."
- UI: 프롬프트 절반 이상에 스크린샷 + 1~2문장. 디자인을 미리 다 정하지 않고 브라우저에서 반복하며 모양을 잡음.
- 궤도 유지: 같은 폴더에서 3~8개 병렬(worktree 해 보고 돌아옴), 에이전트가 자기 파일만 원자적 커밋. AGENTS.md 약 800줄("organizational scar tissue").
- 비판 대상: 서브에이전트·MCP·페르소나 프롬프트 = "charade".

## 10. Simon Willison — "Vibe engineering" (2025-10-07), Agentic Engineering Patterns (2026-02~) [1차] [12][13][14]
- 에이전트가 잘 되는 조건: 견고한 테스트, 사전 계획, 문서, git 습관, CI·포매터·프리뷰 배포, 빠른 코드 리뷰 문화, 수동 QA, 무엇을 맡길지 판단.
- 테스트: 세션 시작에 "First run the tests", "Use red/green TDD".
- 에이전트 수동 테스트: "Never assume that code generated by an LLM works until that code has been executed." 브라우저 자동화(Playwright, Rodney)로 스크린샷 보고 배치 확인, Showboat로 실제 실행 결과 기록.

## 11. Armin Ronacher — Agentic coding recommendations (2025-06-12), A year of vibes (2025-12-22) [1차] [15][16]
- 단순·안정 스택, MCP 대신 Makefile/스크립트, 로그를 한 곳에 모아 에이전트가 최근 N줄 읽게, 에러 메시지 명확히.
- "The better the feedback loop to the machine, the better the results." 리뷰는 여전히 꼼꼼히.

## 12. Anthropic 내부 팀 / 디자이너 [1차] [17][18]
- 제품 디자인팀(2025-07-24): Figma 파일을 Claude Code에 넣고 코드 작성→테스트→반복 자율 루프. 설계 단계에서 오류 상태·로직 흐름을 뽑아 엣지케이스 발견.
- Nate Parrott(2026-07-24): 와이어프레임 먼저, 변형 10개 요청 후 섞기, 브랜드를 디자인 시스템으로 고정, 완성 시안은 Claude Code가 이어받음. 폰트·색·무드보드 지정 안 하면 기본 미감.

## 반대 근거
- **METR RCT(2025-07)** [1차] [19]: 숙련 OSS 개발자 16명, AI 허용 시 작업 시간 19% 증가(본인들은 20% 빨라졌다고 믿음).
- **METR 업데이트(2026-02-24)** [1차] [20]: 57명 재실험, 추정치는 빨라지는 방향이나 신뢰구간이 넓어 0 포함. AI 없이는 일 안 하겠다는 참가 거부 때문에 METR 스스로 이 측정을 신뢰하지 않음.
- **Birgitta Böckeler, martinfowler.com (2025-10-15)** [1차] [21]: Kiro·spec-kit은 작은 버그에 "sledgehammer to crack a nut". "I'd rather review code than all these markdown files." 긴 스펙 파일이 있어도 에이전트가 무시하거나 과적용.
- **DORA 2025** [2차 요약 경유] [22]: AI는 증폭기 — 빠른 피드백 루프가 있는 팀은 처리량↑, 없으면 불안정성↑.
- Steinberger(9번)의 스펙 회의론, Hashimoto의 "병렬은 감시만 늘린다"도 반대 측 근거.

## 출처
1. https://code.claude.com/docs/en/best-practices
2. https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
3. https://www.infoq.com/news/2026/01/claude-code-creator-workflow (원문 https://x.com/bcherny/status/2007179832300581177)
4. https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/
5. https://addyosmani.com/blog/ai-coding-workflow/
6. https://addyosmani.com/blog/good-spec/
7. https://every.to/guides/compound-engineering
8. https://every.to/source-code/compound-engineering-gets-an-upgrade
9. https://ghuntley.com/ralph/
10. https://mitchellh.com/writing/my-ai-adoption-journey
11. https://steipete.me/posts/just-talk-to-it
12. https://simonwillison.net/2025/Oct/7/vibe-engineering/
13. https://simonwillison.net/guides/agentic-engineering-patterns
14. https://simonwillison.net/guides/agentic-engineering-patterns/agentic-manual-testing/
15. https://lucumr.pocoo.org/2025/6/12/agentic-coding/
16. https://lucumr.pocoo.org/2025/12/22/a-year-of-vibes/
17. https://claude.com/blog/how-anthropic-teams-use-claude-code
18. https://claude.com/blog/how-the-product-designer-who-built-claude-design-uses-it-to-explore-ideas-before-building-them
19. https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
20. https://metr.org/blog/2026-02-24-uplift-update/
21. https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
22. https://dora.dev/dora-report-2025/ (요약: https://www.infoq.com/news/2025/09/dora-state-of-ai-in-dev-2025)
