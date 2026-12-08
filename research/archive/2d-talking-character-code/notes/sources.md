# 출처 (2026-12-05 열어 확인)

1. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme — 비즘 ID 22개, 오디오 오프셋, SVG 출력은 en-US만, 2D는 비즘별 SVG를 직접 그리라고 안내
2. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts#visemes — ko-KR은 "Viseme ID"만(블렌드셰이프·SVG 없음). 각주 3 음성은 비즘 미지원
3. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-ssml-phonetic-sets — ko-KR 모음·자음 IPA→비즘 ID 표(예: a=2, o=8, u=7)
4. https://learn.microsoft.com/en-us/azure/ai-services/speech-service/high-definition-voices — DragonHD·HD Omni는 `mstts:viseme` 요소 No
5. https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps — 글자 단위 시작·끝 시각만, 음소·비즘 언급 없음
6. https://github.com/DanielSWolf/rhubarb-lip-sync (README.adoc) — 명령줄 도구, A–F 기본+G·H·X, PocketSphinx는 영어만, phonetic은 언어 무관·정밀도 낮음, Preston Blair 이름 옵션
7. https://api.github.com/repos/DanielSWolf/rhubarb-lip-sync/releases/latest — v1.14.0(2025-04-03), LICENSE.md는 MIT
8. https://github.com/wass08/wawa-lipsync — Web Audio AnalyserNode로 실시간 비즘 추정, MIT, 별 216, 마지막 push 2025-11
9. https://blog.duolingo.com/world-character-visemes — 2022-11-10, Rive, 캐릭터 10명, 입 20개 이상, TTS 타이밍 없어 자체 음성인식으로 음소 시각 추출
10. https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life — 2025-03-20, 릴리 영상통화, 상태 머신이 입·표정 제어, 64개 이상 대기 동작 조합, 1MB 미만, 시니어 애니메이터 주도+엔지니어·크리에이티브 테크놀로지스트
11. https://rive.app/pricing — Free $0(내보내기 시 스플래시), Cadet $9, Voyager $32, 런타임 MIT·로열티 없음
12. https://rive.app/blog/scripting-is-live-in-rive — 2026-01-13, Luau 스크립팅(에디터 안), Node 프로토콜로 절차적 그리기, 에디터 내장 AI 에이전트
13. https://rive.app/agents — Rive CLI: Claude Code 등 코딩 에이전트가 텍스트(.rml)로 Rive 파일 작성, 계정 없이 시작, 헤드리스 렌더·검사
14. https://rive.app/docs/editor/ai/agent-vs-cli.md — CLI는 에디터 없이, 비용은 코딩 에이전트 요금제, .rml→.riv/.rev 빌드
15. https://rive.app/docs/runtimes/advanced-topic/rml — XML 기반 RML: Shape·Fill, LinearAnimation·키프레임, StateMachine·전이, ViewModel. 베타 표기 없음, 임의 패스 데이터 설명은 없음
16. https://rive.app/docs/cli/overview — rive create/preview/push/pull, 컴파일 확인·프레임 렌더·입력 시뮬레이션
17. https://rive.app/docs/editor/ai/mcp — 데스크톱 에디터 MCP: 셰이프·본·상태 머신·뷰모델·Luau 생성
18. https://lottie.github.io/lottie-spec/latest/ — Lottie Animation Community 명세, 작업 중, JSON Schema 제공
19. https://github.com/airbnb/lottie-web — After Effects 애니메이션 웹 렌더러, MIT, 마지막 push 2025-09
20. https://docs.lottiefiles.com/en/format/dotlottie/interactivity/state-machines/specification — dotLottie 상태 머신(입력·전이·가드)
21. https://arxiv.org/abs/2603.02138 — OmniLottie(CVPR 2026): 원시 Lottie JSON은 구조 메타데이터가 많아 생성이 어렵다
22. https://openaccess.thecvf.com/content/CVPR2026/supplemental/Yang_OmniLottie_Generating_Vector_CVPR_2026_supplemental.pdf — 범용 모델 성공률: Qwen2.5-VL 0%(스키마 환각), GPT-5 12.7–68.67%, 전용 모델 92%
23. https://arxiv.org/abs/2604.11792 — LottieGPT(CVPR 2026): 영상 모델은 벡터 애니메이션을 못 만든다, 전용 토크나이저 제안
24. https://www.live2d.com/en/sdk/license/ — 개인·소규모 사업자 면제(기준액 미기재), 공개 시점에 라이선스, Cubism Editor로 모델 제작
25. https://help.live2d.com/en/?p=2172 — 에디터 라이선스: 직전 회계연도 매출 1천만 엔 이상이면 business, 미만이면 indie
26. https://docs.live2d.com/en/cubism-editor-manual/psd-import/ — PSD 레이어가 ArtMesh로 변환, 선·채색 레이어 미리 합치기
27. https://github.com/Inochi2D/inochi2d — BSD-2, 레이어 그림의 메시 변형, 웹은 WebAssembly(패치된 druntime·나이틀리), 마지막 릴리스 v0.8.7(2024-10)
28. https://esotericsoftware.com/spine-purchase — Essential $69, Professional $379, 연매출 $50만 초과 시 Enterprise, 런타임은 에디터 라이선스 필요
29. https://esotericsoftware.com/spine-json-format — JSON 형식 공개, 이미지는 이름으로 아틀라스 참조
30. https://gsap.com/pricing/ , https://gsap.com/community/standard-license/ — GSAP 전체(MorphSVG 포함) 무료, 금지는 Webflow와 경쟁하는 노코드 애니메이션 도구뿐
31. https://simonwillison.net/2025/Nov/13/training-for-pelicans-riding-bicycles/ — 최고 모델도 펠리컨이 "laughably awful", OpenAI는 SVG 아트 최적화 부인
32. https://simonwillison.net/tags/pelican-riding-a-bicycle/ — 2026-11 최신 글: GLM-5.4 "not great", GPT-6.2 Astra "Good bicycle, good pelican"
33. https://arxiv.org/abs/2506.03139 — SVGenius(2025-06): 상용 모델 우위, 복잡도 오를수록 모든 모델 성능 하락
34. https://scuti.asia/?p=23283 — 2026-10-03, Claude Code가 HTML/SVG 용 캐릭터+음량 기반 입 맞추기 작성, 마스코트엔 충분·사람 얼굴엔 부족
35. https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf — 2025-01-29, 프롬프트만으로는 저작자 아님, 사람이 표현 요소를 정한 부분·수정·배열은 보호 가능
36. https://www.copyright.or.kr/information-materials/publication/research-report/view.do?brdctsno=54253 — 「생성형 인공지능 활용 저작물의 저작권 등록 안내서」(2025-06-30 등록)
37. https://www.lawtimes.co.kr/news/articleView.html?idxno=209882 — 2025-07-18 법률신문 해설: AI 산출물 자체는 저작물 아님, 인간 기여 부분만 등록, 통제·예측 가능성 기준
38. https://www.copyright.or.kr/information-materials/publication/research-report/view.do?brdctsno=54852 — 「생성형 인공지능 결과물에 의한 저작권 분쟁 예방 안내서」(2025-06-30)
