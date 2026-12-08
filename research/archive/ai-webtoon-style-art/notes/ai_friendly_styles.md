# AI가 잘 그리는 2D 화풍과 '사람 그림처럼' 보이게 하는 법 (조사 노트)

조사일 2026-12-05. 페이지를 열어 확인한 것만 적음. 강도: 강=공식·본인 공개 / 중=언론·튜토리얼 / 약=커뮤니티·업체 홍보 글. 번호는 맨 아래 출처.

## 0. 한 줄 요약
- 화풍별 손·얼굴 오류율을 독립적으로 비교한 벤치마크는 **미확인**. 아래 화풍 판단은 업체 테스트와 실무 글을 모은 방향성 근거.
- 공통 결론: **면이 단순하고 규칙이 고정된 화풍(플랫·셀 2톤·선화+단색)**이 여러 장 일관성에 유리하고, **물성 흉내(수채 번짐·유화 임파스토)**는 AI가 약하다.

## 1. 화풍별 AI 적합도

| 화풍 | 일관성 | 손·얼굴 오류 노출 | 근거 (강도) |
|---|---|---|---|
| 플랫 일러스트(면 위주, 선 없음) | 높음: 고정 팔레트·도형 규칙이라 흔들 여지가 적음 | 디테일이 적어 오류가 덜 보임 [추론] | 4개 도구 모두 '플랫 벡터처럼 보이는' 결과를 비슷한 품질로 냄 [9](약, 업체 후원 테스트). Recraft는 플랫·벡터 전용, SVG 출력 [10](강) |
| 셀 셰이딩 애니풍(2톤) | 중~높음: 톤 수를 '2톤'으로 못 박으면 유지 | 눈·머리·선 굵기부터 흔들림 [11](약) | 3톤 이상이면 사실풍으로 돌아간다는 주장 [12](약, 주장만). 애니 하위 장르별 결과 편차 큼(지브리풍 가장 안정, 메카 가장 불안정) [13](중, 1인 테스트) |
| 굵은 외곽선 카툰 | 중~높음 | 선 굵기 규칙(외곽 굵게·내부 가늘게)을 말로 지정 [12](약) | 독립 비교 미확인 |
| 수채·과슈 질감 | 낮음 | 번짐·물성이 '흉내'로 보임 | 4개 도구 모두 수채 번짐·임파스토가 실제 매체가 아닌 시뮬레이션처럼 보임 [9](약). 수채와 깨끗한 벡터를 한 프롬프트에 섞으면 충돌 [11](약) |
| 리소그래프·스크린프린트풍 | 미확인 | 미확인 | 프롬프트 요령(2~3잉크·망점·종이결·어긋난 인쇄)만 업체 갤러리에 있음 [14](약). 결과 품질 독립 검증 미확인 |
| 연필·잉크 손그림풍 | 낮음 | 균일한 선 굵기가 AI 티로 꼽힘 | 기본 AI 스케치는 압력이 일정해 '디지털'로 읽힘 [15](약) |
| 회화풍 사실 얼굴 | 낮음 | 얼굴 동일성 요구가 가장 높음 | 서양 회화풍은 애니·만화풍보다 얼굴 일관성 기대가 높았음(애니풍은 옷·머리로 식별) [16](약, 개발자 본인 글) |

- 화풍은 2~3개를 정해 바꾸지 말 것 [17](약). Duolingo도 '뜻을 전하는 데 필요한 최소 디테일'을 원칙으로 둠 [18](강).
- 편집형 모델의 한계: OpenAI·Google 공식 문서 모두 일관성용 방법(참조 이미지·외형 고정 문장 반복)을 제시하되 Google은 "편집 간 일관성은 달라질 수 있다"고 명시 [2](강) [3](강).

## 2. '사람이 그린 일러스트'처럼 보이게 하는 기법 (사람 손 없이)

| 기법 | 방법 | 근거 (강도) |
|---|---|---|
| 화풍을 '매체·기법·팔레트'로 정의 | 공식 가이드 예시: "hand-painted watercolor look, soft outlines, warm earthy colors"처럼 매체·선·색을 이름 붙임 | OpenAI [3](강), Google 공식 프롬프트 공식 [Subject+…+Style] [1](강) |
| 원하는 것을 긍정형으로 | "no cars" 대신 "empty street". FLUX.2는 네거티브 프롬프트 미지원 | Google [1](강), BFL [4](강) |
| 중요한 말을 앞에 | FLUX.2는 앞쪽 단어에 더 주의 | BFL [4](강) |
| 팔레트를 HEX로 고정 | 색마다 대상을 묶어 지정, JSON `color_palette` 가능 | BFL [4](강). 플랫은 제한 팔레트 명시 권장 [17](약) |
| 외형 고정 문장 재사용 | 얼굴·비율·팔레트를 한 번 정의 후 매번 반복, "Do not redesign the character" | OpenAI [3](강) |
| 한 장에 시트 먼저 | 표정·각도를 한 이미지에 다 그려 내부 일관성 확보 → 그 시트를 참조로 한 장씩 고해상도 재생성. 단일 이미지 반복 편집은 머리·색·선 굵기가 흔들림 | 개발자 본인 글 [19](약) |
| 스타일 참조 이미지 고정 | Midjourney `--sref`(이미지·코드), Recraft 참조 세트로 스타일 저장 | MJ 공식 [5](강), Recraft 공식 [10](강) |
| 그라데이션·광택 줄이기 | "flat color fills, no gradients", "two-tone shading", "matte finish" | [12](약) [20](약). OpenAI 공식 예시에도 "avoid … gradients, shadows" 문장 있음 [3](강) |
| 선 굵기 변화 | "thick outlines on silhouette, thin internal lines" | [12](약) [15](약) |
| 그레인·종이결 | 생성 후 별도 레이어로 15~25%가 자연스러운 시작점, 40~60%는 의도된 스타일, UI·아이콘엔 넣지 않음 | 업체 글 [21](약) |
| 의도적 불완전함 | "colour slightly outside the lines", 대칭 깨기, 배경 일부 미완성 | 업체 글, 검증 없음 [22](약) |
| 포스터라이즈 | 3~5색으로 줄이면 일러스트 느낌. 단 ComfyUI 포스터라이즈는 **이미지마다 팔레트를 새로 뽑아** 시리즈 색이 흔들림 → 공통 LUT/색 맞춤 필요 | [23](중) [24](약) |
| 벡터화 | 벡터 앱에서 면으로 다시 그리면 '사진이 아닌 일러스트'가 됨 | 커뮤니티 답변 [24](약). AI 이미지에 적용한 효과 검증은 미확인 |
| 다운스케일 | 미확인 | — |

### 피할 단어 (masterpiece, 8k, highly detailed)
- Google·OpenAI·BFL 공식 가이드 어디에도 이 단어 권장 없음. 셋 다 **자연어로 매체·조명·재질을 구체적으로 쓰라**고만 함 [1][3][4](강). 해상도는 단어가 아니라 출력 설정(1K/2K/4K)으로 정함 [1](강).
- `masterpiece`·`best quality`는 Danbooru 기반 애니 모델(NovelAI 등)의 학습 태그 [25](강). 이 태그가 '덜 흔한 결과'를 피하게 한다는 커뮤니티 설명 [26](약) → 평균화로 이어질 수 있음 [추론].
- 키워드 나열("beautiful, stunning, 8k, masterpiece")이 결과를 해친다는 주장 vs 해상도 단어가 디테일을 올린다는 주장이 엇갈림 [27](약). '광택 AI 느낌'을 직접 만든다는 검증은 미확인.
- 매끈한 광택·과한 디테일·완벽한 표면이 AI 티로 꼽힘 [20](약).

### 작가 이름 없이 화풍 정하기
- 살아 있는 작가 이름 대신 매체·형태·팔레트·구도로 묘사하고, 결정 사항에 우선순위를 매김 [28](약).
- 참조 그림을 `/describe`로 분석한 뒤 작가 이름을 지우고 나머지 용어만 쓰는 방법 [29](약).
- 사조·시대 이름(예: 목판화, 1980년대 컬러 필름)은 공식 가이드도 예시로 씀 [1][4](강).
- 스타일 참조 이미지·스타일 코드(`--sref`)로 말 대신 그림으로 고정 [5](강).

## 3. 구도로 약점 피하기 (대화 화면 관행)

| 관행 | 내용 | 근거 (강도) |
|---|---|---|
| 웨이스트업·바스트업 | 얼굴과 배경(장소·상황)을 함께 보여 줄 때 권장되는 숏 | Clip Studio TIPS [6](중) |
| 허벅지 위 크롭 | Ren'Py 튜토리얼이 전신 스프라이트를 '허벅지까지'로 잘라 씀. 판매 에셋도 thigh-up 많음 | [30](중) |
| 기본 몸 1 + 표정 레이어 | 몸은 고정, 얼굴(눈·입) 그룹만 교체. 손·팔 위치를 바꾸면 뻣뻣해 보였다는 상용 VN 사례 | [30](중), Failbetter [7](강) |
| 손 감추기 | 손이 이야기에 필요 없으면 화면 밖·물건 뒤·포즈로 감춤. 문제 부분만 국소 편집 | Kittl 가이드 [31](중) |
| 손 동작 요구 피하기 | '무언가 하는 손'은 특히 어려움. 눈 오류는 화풍을 바꿔도 남음 | Kapwing [32](중) |
| 얼굴을 크게 | 화면 속 작은 얼굴은 픽셀이 모자라 망가짐 → 얼굴을 크게 생성 후 축소 | VN 개발자 본인 글 [16](약) |
| 표정 수 | 상용 VN은 기본 몸 1 + 표정 약 8~30개 | 검색 요약만, 원문 미확인 |

- 화면 속 말풍선·대사창과 스프라이트 높이 관계를 다룬 공식 지침은 **미확인**.

## 4. 레퍼런스 사례

| 사례 | 화풍 | 볼 점 (강도) |
|---|---|---|
| Duolingo (학습 앱) | 최소 도형 플랫 벡터, 캐리커처식 과장 | 작은 팀이 연 수백 장 생산·작은 화면 가독성 때문에 선택 [18](강). Video Call의 Lily는 2D 캐릭터, 머리·몸 8개씩 조합해 64+ 반응 [33](강) |
| Headspace (명상 앱) | 단순·선명한 플랫, 감정 범위 있는 얼굴 | '유치하다'는 피드백 뒤 단순화·확장성 위해 개편 [34](중) |
| Florence (Mountains, 연애 서사 게임) | 단순한 손그림·적은 팔레트 | 단순할수록 요소 하나하나가 이야기를 함 [35](약, 검색 요약) |
| Mask of the Rose (Failbetter, VN) | 회화풍, 선·플랫 아님 | 포즈 수를 줄이고 머리 하나에 눈·눈썹·입 조합으로 표정 [7](강) |
| Jouzu (일본어 학습, LLM 대화 캐릭터) | 애니풍 | 캐릭터 점수 3.39/5, 초보자 평가 낮음 [36](중, 논문) |

## 출처
1. Google Cloud, Ultimate Nano Banana prompting guide (2026-03) https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana
2. Google, 7 tips for Nano Banana Pro (2025-11-20) https://blog.google/products/gemini/prompting-tips-nano-banana-pro/
3. OpenAI, GPT Image 2.6 prompting guide https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6 / cookbook https://developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide
4. BFL, FLUX.2 prompting guide https://docs.bfl.ai/guides/prompting_guide_flux2
5. Midjourney, Style Reference https://docs.midjourney.com/docs/style-reference
6. Clip Studio TIPS, 3-step composition https://tips.clip-studio.com/en-us/articles/8486
7. Failbetter, The Art of Mask of the Rose (2021) https://www.failbettergames.com/news/the-art-of-mask-of-the-rose-bring-the-characters-to-life
8. (결번)
9. Lovart, AI Illustration Tools Review 2026 https://www.lovart.ai/blog/ai-illustration-tools-review
10. Recraft, styles API·V4 styles https://www.recraft.ai/docs/api-reference/styles
11. 검색 요약(애니 일관성 가이드), 원문 미확인 — 근거 약
12. PicassoIA, cel shading (2026-09) https://blog.picassoia.com/how-cell-shading-makes-ai-art-feel-hand-drawn
13. SpacePrompts, 8 anime styles tested (2026-06) https://www.spaceprompts.com/blog/anime-art-style-prompts-for-ai-image-generators
14. [검색 요약만, 원문 미열람] 리소 프롬프트 예: https://huggingface.co/strkyyy/risograph-print , https://morphic.com/resources/images/risograph-illustration-image
15. Lovart, line weight https://www.lovart.ai/ko/blog/line-weight-how-bold-lines-vs-thin-lines-affect-the-ai-output
16. jm-bueno, AI Art and you (VN devlog) https://jm-bueno.itch.io/the-life-and-death-of-louis-ff-de-bastin/devlog/651347/ai-art-and-you-i
17. AI Magicx, styles masterclass (2026-03) https://www.aimagicx.com/blog/ai-image-styles-brand-aesthetics-masterclass-2026
18. Duolingo, Shape language (2020) https://blog.duolingo.com/shape-language-duolingos-art-style/
19. quolu, anime model sheets https://dev.to/quolu/how-i-made-an-ai-that-cant-draw-the-same-character-create-anime-model-sheets-19cn
20. 검색 요약(Creative Bloq 2026-08, 본문 미열람) https://creativebloq.com/art/digital-art/ai-art-is-making-digital-artists-embrace-imperfections-heres-how
21. Lovart, 그레인 3방법 https://www.lovart.ai/ko/blog/perfect-imperfection-add-grain-noise-natural-ai
22. Imagera, hand-made look (2026) https://imagera.ai/blog/make-ai-art-look-hand-made-2026
23. ComfyUI MX_Posterize https://comfy.icu/node/MX_Posterize
24. UniquePhoto Q&A https://www.uniquephoto.com/community/qa/how-can-i-turn-a-photo-into-a-flat-color-posterized-vector-style-image
25. NovelAI docs, tags https://docs.novelai.net/en/image/tags
26. [검색 요약만, 원문 미열람] NovelAI 커뮤니티 안내 https://aituts.com/?p=3215
27. [검색 요약만, 원문 유료 잠금] Midjourney 커뮤니티 글 https://levelup.gitconnected.com/tired-of-the-over-the-top-midjourney-look-use-these-5-prompting-tricks-to-tone-it-down-b1bd2034e828
28. [검색 요약만, 원문 미열람] Getly, style references https://www.getly.store/blog/midjourney-style-references
29. [검색 요약만, 원문 미열람] Midlibrary, mimetic style emulation https://midlibrary.io/midguide/mimetic-style-emulation-in-midjourney
30. Two and a Half Studios, VN tips #2 https://www.twoandahalfstudios.com/2020/11/visual-novel-tips-and-tricks-with-gabmag-2
31. Kittl, AI art fails (2026-08) https://www.kittl.com/blogs/ai-art-fails-dsi/
32. Kapwing (2023) https://www.kapwing.com/resources/ai-generated-images-explained/
33. Rive, Duolingo Video Call Lily (2025-03) https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life
34. Blush, Headspace https://blush.design/blog/post/headspace-mindfulness-app
35. [검색 요약만, 원문 미열람] Florence 인터뷰 https://www.fzine.com/culture/ken-wong-mountains-interview-florence-creative-director
36. Jouzu 논문 (2025-07) https://arxiv.org/html/2507.06483v1
