# 사람처럼 보이는 말하는 캐릭터 만드는 방식

기준일 2026-12-03. 원문 인용과 URL: [notes/sources.md](notes/sources.md).
조건: 웹(모바일 우선), 턴제, LLM이 실시간으로 답함, 한국어 음성, API 월 $150 상한.
500분 비용은 캐릭터가 말하는 시간만 넣었다. 스트리밍 방식은 듣는 시간(연결 시간)도 과금하므로 실제 비용은 더 크다(Azure는 말하지 않을 때도 과금한다고 명시).

## 비교
| 방식 | 외형 | 구동 | 500분/월 | 법·약관 위험 | 언캐니 |
|---|---|---|---|---|---|
| A. Character Creator 5 반실사 3D + three.js | 스타일화된 사람 | 브라우저 3D | TTS 약 $3 + CC5 $299 1회 | 낮음. 웹 배포가 Standard 범위인지 서면 확인 필요 | 낮음 |
| B. CC5 실사 3D | 준실사 | 브라우저 3D(glTF 변환 비공식) | A와 같음 | A와 같음 | 높음(웹 피부·머리 렌더 약함) |
| C. MetaHuman → 웹 | 실사 | 웹 공식 경로 못 찾음, 매우 무거움 | TTS만 | 낮음(UE 5.6부터 다른 엔진 허용) | 가장 높음 |
| D. Azure TTS 아바타 | 실사 영상 | 서버 WebRTC | $250~350 | 스톡 배우 계약 종료 시 회수, 연애 챗봇 금지, 워터마크 또는 사전 검토 | 중간 |
| E. HeyGen LiveAvatar LITE | 실사 영상 | 서버 스트림 | $99(1,100분) | 커스텀은 본인 동의, 배우 삭제 요청 가능 | 중간 |
| F. Simli | 실사 영상(사진 1장) | 서버 스트림 | $10(1,000분) | 얼굴 주인 사전 동의, AI 고지 제거 금지 | 중간(표정 제어 제한) |
| G. Synthesia Interactive API | 실사 영상 | 서버 스트림 | $50 + 플랜 | 교육용 롤플레이 명시 허용, 스톡 배우 | 낮음~중간 |
| H. Anam | 실사 영상 | 서버 스트림 | 약 $84 | 약관 미확인 | 중간 |
| I. Tavus | 실사 영상 | 서버 스트림 | 약 $173 | AI 고지, 미성년 외모 금지 | 낮음~중간 |
| J. D-ID | 실사 영상 | 서버 스트림 | 상한 근처(2차 자료) | 미확인 | 중간 |
| K. 실제 배우 촬영 클립 | 진짜 사람 | 영상 재생 | 촬영비 1회 | 초상·음성 계약 | 없음. LLM 새 답은 못 보여 줌 |

## 없어졌거나 맞지 않음
- Ready Player Me: Netflix 인수(2025-12-19), 서비스·API 종료(2026-01-31)
- Avaturn·Avatar SDK: 셀카 기반이라 실존 인물 얼굴이 됨
- Praktika: 제작 방식 비공개("ultra-realistic AI Avatars"), 음성은 ElevenLabs

## 공통 법·약관
- AI 고지: Microsoft·Tavus·Simli 약관과 한국 AI 기본법(2026-01-22 시행)이 요구. 실제와 구분이 어려울수록 표시 부담이 큼(과태료 최대 3천만 원, 계도기간 1년 이상)
- 연애: Microsoft만 명시 금지. 나머지는 성적 콘텐츠만 금지. Yujaem은 연애를 이미 하지 않음
- 스톡 실사 얼굴은 대부분 실제 배우라 다른 앱에도 나오고, 계약이 끝나면 사라질 수 있음 → '오리지널 캐릭터'로 내세우기 어려움
- 실제 배우를 쓰면 서면 계약: 촬영·초상·음성 이용, 전 세계·기간, AI 립싱크 재생성 동의, 철회 조건, 보수
- 퍼블리시티권(부정경쟁방지법 타목)은 '널리 인식된' 사람만 보호. 무명 배우는 초상권과 계약으로 보호
- 반실사 3D는 실존 인물 초상 문제가 없고, 남는 것은 도구 라이선스 문구 하나

## 추천
1. **A. 반실사 오리지널 3D(Character Creator 5) + three.js**: 법 위험이 가장 낮고, 분당 비용은 TTS뿐이며, 표정을 직접 제어한다. 지금 구조(브라우저 3D + TTS 입 모양)를 거의 그대로 쓴다. 착수 전 Reallusion에 웹 배포 범위를 서면으로 묻는다(25주년 페이지와 기존 FAQ가 다름).
2. **F. Simli(또는 E) + 직접 섭외한 성인 모델 사진 + 서면 계약**: 예산 안에서 가장 진짜 사람 같다. 계약·AI 표시·업체 종료 위험·표정 제어 한계를 감수한다. AI가 영상을 그리므로 'AI 생성 최종 그림' 규칙에 걸리는지 먼저 정해야 한다.
3. **G. Synthesia(예비)**: 교육 롤플레이 명시 허용. 최소 플랜·한국어 품질 확인 필요.
- 제외: D(상한 초과·워터마크), I(약 $173), C(웹 변환·용량), K 단독(LLM 답과 영상이 안 맞음)

## AI 영상 금지 후 남는 저비용 경로 (2026-12-03 추가 확인)
창업자가 'AI가 만든 영상'(동의한 실제 인물 립싱크 포함)을 막기로 해서 D~J는 빠진다. 남는 것은 사람이 만든 3D 모델을 브라우저에서 그리는 방식뿐이고, 이 경우 매달 드는 돈은 TTS(약 $3)뿐이다. 차이는 처음 한 번 드는 도구값과 품질이다.
| 경로 | 처음 비용 | 맥 | 라이선스 | 입·표정 | 품질 |
|---|---|---|---|---|---|
| MakeHuman + MPFB2(Blender 플러그인) | 0원 | 됨 | 내보낸 모델 CC0, 상업·비공개 게임 사용 가능. 플러그인 코드는 GPLv3(결과물엔 무관). 옷·머리 커뮤니티 에셋은 하나씩 확인 | visemes02 팩: 입 모양 15개 shape key, faceunits01: ARKit식 표정 키 | 반실사. 피부·머리카락은 CC5보다 단순 |
| Character Creator 5 | $299(30일 무료 체험, 체험판 결과물 상업 사용은 미확인) | **안 됨(Windows 전용)** | 웹 배포 범위 서면 확인 필요 | 비셈·표정 풍부 | 높음 |
| Daz Studio(Genesis 9) | 앱 무료, 실시간 사용엔 Interactive License 품목당 약 $50(2025 포럼) | 됨 | 판매자가 Interactive License를 안 열어 둔 품목은 못 씀 | 풍부 | 높음 |
- 가장 싼 길은 MPFB2: 0원, 맥에서 Blender로 만들고 glTF로 내보내 three.js에서 shape key로 입·표정을 움직인다. 내보낸 뒤 shape key가 살아 있는지는 작은 시험 내보내기로 확인(공식 문서에 glTF 언급 없음, Blender 4.1+에서 shape key 애니메이션 지원).
- 출처: makehumancommunity.org/about/license.html, static.makehumancommunity.org/oldsite/faq/can_i_sell_models_created_with_makehuman.html, static.makehumancommunity.org/mpfb/docs/lipsync.html, static.makehumancommunity.org/mpfb/releases/release_2015.html, reallusion.com/character-creator/download.html, reallusion.com/plan-and-pricing/individual/perpetual?product=cc, daz3d.com/interactive-license-info

## MPFB2 경로의 법·구형 기기 성능 (2026-12-03 추가 확인)
법
- 기본(system) 에셋과 피부 대부분은 CC0. 일부 팩(눈 재질 03, 수염 Bodyparts 06 등)은 CC-BY라 출처 표기 필요 → 쓰는 에셋마다 라이선스를 목록으로 남긴다
- 얼굴은 오리지널로 만들고 실존 인물을 닮게 다듬지 않는다(character.md 기준). three.js는 MIT, MPFB2 코드의 GPLv3는 결과물에 미치지 않음
- 사람이 만든 비실사 3D라 딥페이크성 표시 부담은 작고, 대화·음성이 AI라는 고지는 스펙 5번(AI 표시)으로 이미 함. 출시 전 변호사 검토는 별도
성능 (공식 수치 없음, 포럼·버그 보고 기반 → 실기기 시험 필수)
- WebGL2는 2024-03부터 주요 브라우저 기본 지원(Baseline), iOS 약 97.9%가 사용 가능(web3dsurvey, 방법 미공개)
- 알려진 문제: iOS Safari는 큰 텍스처(4096 여러 장)에서 메모리로 탭이 강제 재시작됨, 일부 구형 안드로이드 GPU는 morph target(입·표정 키)이 깨짐, morph가 많으면 셰이더 컴파일이 길어짐
- 대응: 캐릭터 1명·낮은 폴리곤(MPFB2 프록시 메시), 텍스처 2048 이하(저사양 1024)·KTX2 압축, meshopt로 내려받기 용량 줄이기, 입 15개 + 표정 몇 개만 남기기, 배경은 2D 그림, 30fps 제한, 장면 전환 때 자원 해제
- 저사양 대체: WebGL2가 없거나 프레임이 낮으면, 같은 3D 모델로 미리 렌더한 그림(표정 × 입 모양)을 바꿔 끼우는 방식으로 전환. 사람이 만든 모델의 렌더라 규칙에도 맞고 거의 모든 브라우저에서 돈다
- 출처: static.makehumancommunity.org/assets/assetpacks/index.html, web-platform-dx.github.io/web-features-explorer/features/webgl2, web3dsurvey.com/webgl2, bugs.webkit.org/show_bug.cgi?id=261685, discourse.threejs.org/t/textures-in-gltf-sometimes-display-black-but-only-on-ios/30520, discourse.threejs.org/t/ios-webview-crash-when-45mb-glb-loaded/61515, forum.babylonjs.com/t/morph-targets-on-samsung-s9-exynos-9810-is-broken/32701, discourse.threejs.org/t/overcoming-morph-target-limitations/14937

## 지금 계획에 걸리는 것
Azure 문서끼리 다르다: TTS 개요는 비셈을 "en-US만", 언어 표는 ko-KR "Viseme ID"만(블렌드셰이프 없음). VRoid 계획과 A안 모두 이 신호에 기대므로 실제 호출로 먼저 확인한다. 안 되면 음량 기반 입 움직임으로 대체.

## 확인 못 한 것
D-ID 공식 가격, Anam·D-ID 약관, LiveAvatar 지원 언어, Simli 상업 이용 FAQ 본문, MetaHuman FAQ 원문, Reallusion 웹 배포 해석
