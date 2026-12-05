# 시니어 일러스트레이터·컨셉 아티스트·아트 디렉터의 AI 작업 방식

조사일 2026-12-05. 페이지를 직접 열어 확인한 내용만 적었다. 강도: 강=공식 문서·본인 공개 / 중=언론·튜토리얼·업체 블로그 / 약=커뮤니티.
열리지 않은 페이지(403): Midjourney 공식 문서, nijijourney.com 블로그, Adobe helpx, ArtStation 작업 글. 이들에 기댄 내용은 2차 출처로 표시했다.

## 1. 공개된 작업 과정 사례

| 사람·역할 | 공개한 과정 | 사람이 직접 한 것 | 강도 | 출처 |
|---|---|---|---|---|
| 浦野周平(일러스트레이터, 1999년 데뷔, 25년 이상) | 포즈 앱 이미지+스톡 사진을 Photoshop 생성형 채우기로 합성해 "자료" 생성(Firefly·Nano Banana) → Illustrator에서 직접 아타리·밑그림 → 디테일·채색 → 생성 재배색으로 배색안만 참고 | 생성 이미지를 트레이스하지 않음. 선·디테일·채색·최종 구도 모두 손으로. AI는 구조 점검·자료용 | 강 | [1] |
| Yun Kohiya(일본 일러스트레이터, 2025-11) | 자기 그림 약 35장으로 화풍 LoRA, 캐릭터별 LoRA 따로 → Krita AI Diffusion에서 거친 선 스케치 + 레퍼런스(강도 0.7, 0~0.7 구간) → 두 번째 인물은 색 실루엣으로 위치 잡고 올가미 선택+Refine → 업스케일(화풍 LoRA만) → 30~50% 강도로 부분 Refine 반복 | 러프 스케치, 실루엣 배치, 색은 직접 칠한 뒤 30% Refine. "몇 번 돌리면" 수준의 반복 | 강 | [2] |
| Miguel Nogueira(시니어 컨셉 아티스트, 2025-08) | 클라이언트의 AI 캐릭터 이미지 위에 페인트오버 | 장식 제거, 직업에 맞게 벨트·주머니 재설계, 실루엣 수정, 색(파랑→회색) 변경, 실제 레퍼런스 제시. "AI의 한계는 대부분 의도·디자인·비전" | 중(기사 속 본인 글) | [3] |
| Peter Franco(SciPlay 시니어 아트 디렉터, 2026-02) | 자체 모델 학습(격주 학습 세션), Layer AI. 컨셉 탐색·로고·개별 에셋·단계별 상태 그림 | AI 결과물이 최종 에셋이 되지 않음. 포토배싱·구도·색 보정·최적화는 아티스트. "구도와 색을 이해하고 엮을 좋은 아티스트가 필요" | 중 | [4] |
| Rootport(만화 각본가, 2023) | 108쪽 만화에 약 9,000장 생성(쪽당 약 80장, 컷당 16~26장). txt2img → Clip Studio에서 색 보정·배경 제거 → img2img 확대 → Tiled Diffusion 확대+선화 추가 | 색 보정·배경 제거. 출간작은 인간 만화가가 필요하다고 본인이 씀 | 강 | [5] |
| 최진규(옥토끼스튜디오, 2026-03) | 자체 제작 도구 '바나나 툰 스튜디오'로 학습만화 130쪽 100% AI 보조. 컷당 2시간→10분, 6.6배(본인 수치) | 단계별 분담은 기사에 없음(미확인) | 중 | [6] |
| 이현세(만화가)+재담·라이언로켓 | 기존 작품 이미지 입력 → AI가 그린 캐릭터를 작가가 수정 → 다시 학습하는 반복 | 수정·보완은 작가. 연재작은 지금도 연필·붓 스케치 후 디지털 | 중 | [7] |

## 2. 사람이 꼭 잡는 단계 (위 사례의 공통점)
- 구도·포즈: 러프 스케치, 색 실루엣, 포즈 앱 이미지로 사람이 먼저 정한다 [1][2]. Krita 공식 문서도 "손으로 그린" 스케치를 선화·스크리블 컨트롤로 받는다고 쓴다 [9].
- 디자인 의도: 옷·소품이 직업·세계관에 맞는지, 의미 없는 장식이 있는지는 사람이 판단해 지운다 [3].
- 색: 색 보정은 거의 모든 사례에서 손으로 한다 [1][2][4][5]. 업스케일 뒤 채도가 빠져 HSV로 다시 올린 사례도 있다 [2].
- 부분 수정: 전체 재생성 대신 선택 영역만 낮은 강도(30~50%)로 다시 생성 [2].
- 최종 판정: "자연스럽다고 느낄 때"(Kohiya), "AI 결과물은 최종 에셋이 아님"(Franco) [2][4].
- 저작권: 한국저작권위원회 연구원은 프롬프트만으로는 창작성 인정이 어렵고 직접 드로잉·수정·편집이 필요하며, 프롬프트 로그·수정 이력을 남기라고 권했다 [6].

## 3. 자기 화풍 학습(LoRA) 수치

| 출처 | 장수 | 고르는 법 | 캡션 | 강도 |
|---|---|---|---|---|
| Yun Kohiya | 화풍 약 35장(10장이 출발점), 캐릭터는 그 캐릭터만, 턴테이블 영상에서 일정 간격 프레임 | 자기 그림만 | 미기재 | 강 [2] |
| Alvdansen Labs(파인튜너) | 화풍 20~30장, 캐릭터 10~20장 | 데이터·캡션 품질이 파라미터보다 중요 | 1/3 서술문, 1/3 긴 속성 나열, 1/3 단어. 고유 토큰 | 중 [10] |
| Krea 공식 문서 | 최소 5장, 권장 10~30장, 50장+는 수익 감소 | 화풍은 같게, 주제는 다양하게. 1024px 이상, 워터마크·글자 제외 | 미기재. 고유 트리거 단어 | 강 [11] |
| Scenario 공식 문서 | 시작 10~15장, 일관되고 다양하면 20장 이하 | 같은 미감+다른 주제·구도·거리. 다른 화풍 섞으면 "데이터 오염". 한 주제 반복 금지 | 화풍이 아니라 내용을 적는다. 화풍 단어 넣지 않기. 마지막 에폭보다 이른 에폭이 나은 경우 많음 | 강 [12] |
| 라이언로켓·오노마AI(국내) | 작가 그림 5~10장으로 화풍 학습 | 컷마다 얼굴이 달라지는 문제는 아직 과제 | 미기재 | 중 [13] |
| Comfy 공식 블로그(2026-03) | 수치 없음 | 데이터 품질이 "성패를 가른다", 여러 번 학습 각오 | 편집형 LoRA는 전/후 짝 데이터 | 강 [14] |

과적합 판별: 학습을 줄여 다시 돌려 화풍이 흐려지면 과소, 정리되면 과적합 [10]. 결과가 학습 그림과 같거나 프롬프트를 무시하면 과적합 [11][12].

## 4. 프롬프트보다 레퍼런스·시트 먼저
- Google 공식: 올린 이미지마다 역할을 정하라(포즈용·화풍용·배경용) [15]. "Image 1의 얼굴을 그대로 유지" 식으로 고정할 것을 문장으로 쓴다. 참조 최대 14장(고충실 6장) [16].
- BFL(FLUX.2) 공식: 캐릭터 일관성은 다중 레퍼런스 편집으로. 이미지에 번호를 붙이고 유지할 것을 먼저 적는다("Keep the woman's pose unchanged") [17].
- Niji 8(2026-11-24): cref 대신 편집 기능. 같은 문장을 반복해도 같은 캐릭터가 나오지 않고 다양하게 나온다는 공식 설명이 2차 출처에 인용됨. 정면·측면·후면 캐릭터 시트를 흰 배경에 먼저 만들고 편집에 넣으라는 것은 사용자 경험담 [18][19](약~중).
- 아트 바이블: 형용사 대신 팔레트·형태 언어·재질·조명·카메라·디테일 밀도를 사양으로 적는다는 글은 업체 블로그뿐(중, 시니어 본인 공개 사례는 미확인) [20].

## 5. 도구별 현황 (2026-12 기준)

| 도구 | 확인된 기능 | 강점 | 강도·출처 |
|---|---|---|---|
| Krita AI Diffusion | 스크리블·선화·소프트엣지·뎁스·포즈·레퍼런스·스타일·구도·얼굴 컨트롤 층, 강도·적용 구간, 선택 영역 생성, 라이브 페인팅, 지역별 프롬프트. Flux 2·Z-Image·SD1.5·XL·Illustrious | 손 스케치를 구조로 고정, 부분 수정. README: "텍스트만으로 전체를 만들면 예측 불가" | 강 [9][21] |
| ComfyUI | 화풍 LoRA(Flux·Z-Image), 편집 LoRA(Qwen Image Edit·Flux Klein 9B), 스타일 레퍼런스 편집(Nano Banana Pro 등은 "들쭉날쭉") | 학습·조합 자유 | 강 [14] |
| Midjourney V8.1/8.2 | sref·무드보드·개인화(--p) 지원. 옴니 레퍼런스·cref는 V8에서 미지원, 편집 모델(참조 최대 4장, 인페인트)로 대체 | 화풍 탐색, 화풍 코드 재사용 | 중(공식 문서를 인용한 가이드) [22] |
| Niji 8 | 애니 특화, 편집으로 캐릭터 유지, 짧은 프롬프트=다양, 긴 프롬프트=고정 | 애니·만화풍 | 약~중 [18][19] |
| Nano Banana Pro (Gemini 3 Pro Image, 2025-11) | 최대 14장 합성, 최대 5명 닮음 유지, 부분 편집, 2K·4K | 대화형 편집, 여러 캐릭터 | 강 [15][23] / 한계: "편집 간 일관성은 달라질 수 있음", 작은 얼굴·세부 약함 [15] |
| Nano Banana 2 (Gemini 3.1 Flash Image, 2026-02) | 5명·물체 14개 유지, 512px~4K, 빠른 반복 | 속도. 고충실은 Pro 권장 | 강 [24] |
| OpenAI GPT-Image-2.6 (2026-11) | Flare(속도), Sunburst(세부·편집 간 일관성), 마크업 편집, 복잡도 조절. 마스크는 프롬프트 기반이라 모양을 정확히 따르지 않을 수 있음 | 표시한 곳만 고치기 | 강 [25][26] |
| FLUX.2 / Kontext | 다중 레퍼런스(API 8장, 플레이그라운드 10장). Kontext는 장면 원근에 맞춘 추가 | 캐릭터 유지 편집 | 강 [17] |
| Photoshop 생성형 채우기 | Firefly + Gemini·FLUX Kontext Pro 파트너 모델. 파트너 모델 참조 이미지는 2026-04 베타, Gemini 3은 최대 8장 | 손 그림 위 부분 수정 | 강 [27][28] |
| Clip Studio Paint | 생성형 기능은 2022-12 철회. 선화 자동 채색(힌트 레이어 1장)만 "기술 미리보기"로 있음, 서버 업로드 | 손 마감용 | 강 [29][30] |
| 네이버 웹툰AI페인터 | 연재작 약 1,500편에서 뽑은 30만 장 학습, 색 고르고 영역 터치로 채색, PSD 저장 | 웹툰 채색 | 중 [13] |

## 6. "AI 티"와 고치는 체크리스트
| 지점 | 근거 | 고치는 방법 | 강도 |
|---|---|---|---|
| 의미 없는 장식·주머니, 쓸모없는 구조 | Nogueira 페인트오버 [3] | 직업·세계관 기준으로 지우고 다시 설계 | 중 |
| 모든 곳이 같은 밀도, 초점 없음 | OpenArt 블로그 [31] | 단순한 배경, 초점 하나, 여백 | 중 |
| 플라스틱 같은 매끈한 피부·질감 | OpenArt [31], 확산 모델이 미세 질감을 노이즈로 지운다는 분석 [32] | 질감을 손으로 더함 | 중/약 |
| 늘 골든아워 역광, 이유 없는 배경 흐림 | OpenArt [31] | 장면에 맞는 광원 지정, 심도 의도적으로 | 중 |
| 정중앙 대칭 구도, 개성 없는 미인 얼굴 | OpenArt [31] | 비대칭·나이·특징 지정, 구도는 사람이 스케치 | 중 |
| 작은 얼굴·세부·글자 | Google 공식 한계 [15] | 얼굴을 크게 확대해 부분 재생성 | 강 |
| 업스케일 후 색 빠짐, 이음매 | Kohiya [2] | HSV 보정, 타일 겹침 약 80px | 강 |
| 손, 선 굵기 불균일, 눈 반사, 그림자 방향 | 시니어 본인 공개 근거 미확인 | — | 미확인 |

## 7. 여러 장을 한 화풍으로 묶기
- 캐릭터 LoRA와 화풍 LoRA를 나누고, 업스케일 같은 전체 단계에서는 화풍 LoRA만 쓴다(캐릭터 LoRA를 쓰면 모든 인물이 그 얼굴이 됨) [2].
- 화풍 고정 수단: Midjourney는 sref·무드보드·개인화 프로필, 승인된 화풍 코드를 재사용 [22]. Scenario·Krea·SciPlay는 자체 학습 모델 [4][11][12].
- 큐레이션 비율: 공개 수치는 Rootport의 약 9,000장/108쪽(쪽당 약 80장)뿐 [5]. Kohiya는 "몇 번 돌려서" [2]. 시니어 아트 디렉터가 공개한 "몇 장 뽑아 몇 장 쓰는가" 비율은 미확인.
- 팔레트 고정·같은 시드 운용을 시니어가 공개한 자료는 미확인. 색은 사례 모두에서 사람이 최종 보정 [1][2][4][5].

## 8. 미확인
- 손·눈 반사·선 굵기·그림자 방향을 다룬 시니어 본인의 체크리스트(ArtStation 글은 403).
- 국내 웹툰 작가의 단계별(선화·채색·배경) AI 분담 공개 사례. 주동근 작가 기사에는 단계 없음 [8].
- Midjourney --sw 범위 등 공식 문서 원문(403). 업계 큐레이션 비율.

## 출처
1. https://blog.adobe.com/jp/publish/2026/04/28/cc-design-ai-creative03
2. https://note.com/yun_kohiya/n/n2ce8b49e999e
3. https://80.lv/articles/should-you-hire-an-ai-artist-or-a-concept-artist
4. https://www.deconstructoroffun.com/blog/2026/2/9/designing-games-in-the-age-of-ai
5. https://rootport.hateblo.jp/entry/2023/09/08/141446
6. https://v.daum.net/v/20260316150406361 , https://v.daum.net/v/QoQGHcyOCk
7. https://www.mt.co.kr/future/2024/02/11/2024021018433394374 (검색 요약으로만 확인, 원문 미열람)
8. https://www.ddaily.co.kr/page/view/2026042411421306919
9. https://docs.interstice.cloud/control-layers/
10. https://huggingface.co/blog/alvdansen/thoughts-on-lora-training-1
11. https://www.krea.ai/docs/developers/tutorials/train-image-style
12. https://help.scenario.com/en/articles/train-a-style-model/
13. https://byline.network/2025/01/14-422
14. https://blog.comfy.org/p/the-complete-style-transfer-handbook
15. https://blog.google/products/gemini/prompting-tips-nano-banana-pro/
16. https://dev.to/googleai/nano-banana-pro-prompting-guide-strategies-1h9n
17. https://docs.bfl.ai/guides/usecases_editing_character_consistency , https://help.bfl.ai/articles/6546682167-what-is-multi-reference-editing (검색 요약)
18. https://www.blakecrosley.com/guides/midjourney
19. https://nijijourney.com/blog/niji-8 (403, 검색 요약만), https://x.com/nemopi/status/2125436708087005429
20. https://atlas.design/workflows/consistent-ai-art-style (검색 요약만)
21. https://github.com/Acly/krita-ai-diffusion
22. https://www.blakecrosley.com/guides/midjourney
23. https://blog.google/technology/ai/nano-banana-pro
24. https://blog.google/innovation-and-ai/technology/ai/nano-banana-2/
25. https://openai.com/index/introducing-images-2-6/
26. https://developers.openai.com/api/docs/guides/image-generation
27. https://blog.adobe.com/en/publish/2025/09/25/photoshop-beta-expands-generative-fillmore-ai-models-more-possibilities
28. https://community.adobe.com/announcements-698/3rd-party-generative-fill-reference-image-support-now-available-in-beta-1556597
29. https://clipstudio.net/en/news/202212/02_01 (검색 요약만)
30. https://help.clip-studio.com/en-us/manual_en/390_filters/AI_Tools.htm
31. https://openart.ai/blog/visual-cliches-that-scream-made-by-ai/
32. https://samgoree.github.io/2025/07/11/Why_does_ai_art_look_like_that.html
