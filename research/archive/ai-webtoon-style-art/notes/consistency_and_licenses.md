# 같은 캐릭터 유지 방법과 상업 이용 약관 (조사일 2026-12-05)

강도: 강 = 공식 문서·약관 원문을 직접 열어 확인 / 중 = 언론·튜토리얼·약관 인용 사이트 / 약 = 커뮤니티·업체 홍보. [n]은 맨 아래 출처 번호.
[추론] 표시는 페이지에 없는 내 계산·해석.

## A. 같은 캐릭터를 여러 장에서 유지하는 방법

### A1. 편집형 모델에 "레퍼런스 + 표정만 바꿔" 요청 (현재 주류)
| 도구 | 확인된 기능 | 한계 (페이지에 적힌 것) | 강도 |
|---|---|---|---|
| Google Nano Banana 계열 (Gemini API) | 모델: Nano Banana 2.1(`gemini-nano-banana-2.1`), 2 Lite, Pro(`gemini-3-pro-image`). 레퍼런스 최대 14장, 캐릭터 레퍼런스 2.1은 4장·Pro는 5장. 1K/2K/4K. 대화형 수정 권장 [1] | 2 Lite는 "다중 레퍼런스·연속 편집에 최적화 안 됨". 투명 배경 출력은 문서에 없음 [1] | 강 |
| 〃 프롬프트 가이드 | 캐릭터마다 이름을 붙이고 깨끗한 레퍼런스를 올려라 [2]. 글로 "마스크"를 지정해 한 부분만 고치는 semantic masking, "그대로 둘 것을 명시하라" [3] | Pro 소개 페이지 스스로 "캐릭터 일관성이 늘 맞지는 않는다"고 적음 [4] | 강 |
| OpenAI GPT Image | 현재 Sunburst/Flare(2.5·2.6). 편집에 여러 입력 이미지, 마스크, 표시(markup) 편집. 투명 배경은 `background:"transparent"` + png/webp [5] | 마스크는 "전적으로 프롬프트 기반"이라 모양을 정확히 따르지 않을 수 있음. 공식 문서에 "반복 등장 캐릭터의 시각 일관성 유지에 가끔 어려움" [5]. gpt-image-2는 투명 배경 미지원(검색 요약, 원문 미확인) | 강 |
| 〃 high input fidelity | 얼굴·로고를 더 정확히 보존. 여러 장 중 첫 이미지만 더 풍부하게 보존 → 여러 얼굴은 한 장으로 합쳐 넣으라 권고. 토큰 비용 증가 [6] (보관 문서, gpt-image-1 기준) | gpt-image-2는 항상 high로 처리 [5] | 강 |
| BFL FLUX.2 | 레퍼런스 여러 장(API 8장, 플레이그라운드 10장)으로 얼굴·옷·비율·화풍 유지, 한 번에 한 가지씩 바꾸는 연속 편집 권장 [7][8] | 예시는 3회 연속 편집뿐, 긴 편집 사슬의 드리프트는 언급 없음 [7] | 강 |
| FLUX.1 Kontext [dev] | 파인튜닝 없이 캐릭터·스타일 레퍼런스, "연속 편집에도 드리프트 최소" [9] | 한계 항목 없음 | 강 |
| Qwen-Image-Edit-2511 | 2509 대비 캐릭터 일관성 "크게 향상", 여러 장 입력, 인기 LoRA 내장, Apache 2.0 [10] | 최대 입력 장수·한계 미기재 | 강 |
| Midjourney V8.2 Edit Model | 레퍼런스 최대 4장, Omni/Character Reference·Retexture를 대체 [11][12] | 공식 문서 403으로 직접 열지 못함(검색 요약·제3자 인용) | 중 |
| Midjourney V7 Omni Reference | `--oref` 이미지 1장, `--ow` 1~1000(기본 100), GPU 시간 2배, Fast/Draft/대화 모드·`--q 4` 불가, 인페인팅 불가 [12][13] | `--cref`는 V6 전용 [12] | 중 |

### A2. 표정 그리드 한 장으로 뽑고 자르기
- Scenario "Facial Expression Sheet – Kontext": Flux Kontext LoRA, 캐릭터 1장 → 3×3 아홉 표정(중립·기쁨·화남·놀람·슬픔·자신감·외침·당황·웃음) [14] (약: 업체 페이지, 한계 미기재).
- Scenario 도움말: Nano Banana Pro·Seedream 4.5가 더 적은 단계로 비슷하거나 나은 결과, 미묘한 감정은 얼굴 일부만 조금씩 바꾸라 [15] (약).
- LlamaGen 시험: 레퍼런스 1장 + 표정 6개 → 표정은 잘 읽히나 머리 윤곽이 흐트러짐, 정체성·표정을 따로 점검하라 [16] (약).
- 해상도 [추론]: 3×3 그리드를 2048px로 뽑으면 칸당 약 680px, 4K(4096)이면 약 1365px. 웹 전신 화면용이면 칸 해상도가 부족할 수 있어 업스케일이 필요.

### A3. 캐릭터 LoRA 학습
- 이미지 수: 커뮤니티 경험치 10~50장, 애니풍 캐릭터 20~30장이 흔한 출발점. 화풍을 한 가지로 통일해야 평균화되지 않음, 옷·배경은 다양하게 [17][18] (약~중, 서로 수치가 다름).
- 실무 흐름 [추론]: 편집형 모델로 같은 캐릭터 20~30장 확보 → LoRA 학습 → 자체 호스팅 모델에서 대량 생성. 이때 자체 호스팅 모델의 라이선스(B1 표)가 걸림.
- FLUX 3 Image Klein(5.6B, 2026-10): 매출 500만 달러 미만 무료 상업 이용, 파인튜닝용 base 체크포인트·여러 장 레퍼런스·편집 지원 [19] (중).

### A4. IP-Adapter / ControlNet (SDXL 애니 모델 계열)
- 흔한 조합: 애니 SDXL 모델 + ControlNet OpenPose + IP-Adapter FaceID-Plus [20] (약).
- 순서 예: FaceID(가중치 ~0.75) → 캐릭터 LoRA(~0.8) → ControlNet(OpenPose/Depth) [21] (약).
- 주의: 레퍼런스의 표정이 모든 결과로 새어 나옴 → 무표정 레퍼런스 사용, 프롬프트에 목표 표정, IP-Adapter 가중치 낮추기 [21] (약). IP-Adapter 가중치가 높으면 흐려짐 [22] (중).

### A5. 얼굴만 인페인팅 (몸·옷 고정)
- 미연시 표정 시트 관행: 포즈 시트를 먼저 만든 뒤 인페인팅 모델로 얼굴 영역만 마스크해 감정별로 다시 그림 [23] (약).
- 반대 방향(얼굴 고정, 몸만 인페인팅으로 옷 갈아입히기)도 같은 원리 [24] (약).
- 한계: LoRA만으로는 작은 마스크 안의 정체성 신호가 약하고, SDXL 인페인팅은 마스크 밖도 건드려 얼굴 드리프트·경계 번짐 → ID 어댑터 + 포즈 제어 + 마지막에 얼굴 디테일러 [20] (약).
- OpenAI 공식 팁: 일부가 픽셀 단위로 같아야 하면 편집 결과를 원본 위에 합성하라 [5] (강). [추론] 얼굴 영역만 잘라 원본 전신에 덧붙이면 머리·옷이 100% 같아짐.
- ComfyUI VNCCS(MIT): 미연시 스프라이트용, 포즈·감정(Emotion Studio)·옷 변형·배경 제거 노드. Illustrious/Anima/Qwen Image 2.1 기반. 한계: 감정 결과가 캐릭터·모델마다 다르고 Anima는 세부를 바꿀 수 있음, 전신 원본이 필요 [25] (중).
- 미연시 개발자 경험담: 일관성은 시행착오와 포토샵 수작업이 많이 필요 [26] (약).

### A6. 꾸미기 부품처럼 겹치는 그림 (투명 배경·레이어)
| 방법 | 확인된 내용 | 강도 |
|---|---|---|
| 투명 배경 직접 출력 | OpenAI `background:"transparent"`(png/webp) [5]. Gemini 문서에는 투명 출력 언급 없음 [1] | 강 |
| LayerDiffuse | 잠재공간에 알파 채널 추가, 투명 이미지·여러 투명 레이어 생성(SIGGRAPH 2024), SDXL·Forge 확장. Flux 지원은 미확인 [27] | 강(논문) |
| Qwen-Image-Layered | 한 장을 RGBA 레이어 여러 개로 분해(3·8장 등 가변, 재귀 분해), 권장 640px, Apache 2.0. 글→레이어 생성은 약함 [28] | 강 |
| 같은 기준 몸 위에 부품 생성 | [추론] 기준 몸(같은 캔버스·같은 얼굴 위치)을 고정 입력으로 두고 옷/머리만 인페인팅 → 차분 추출 또는 레이어 분해. 머리카락이 옷·피부와 겹치는 반투명 경계는 분리 품질 시험 필요 [28] | 추론 |

## B. 상업 이용 약관·워터마크
| 도구 | 산출물 권리·상업 이용 | 유료 필요 여부 | 워터마크 | 강도 |
|---|---|---|---|---|
| Midjourney | "만든 Asset을 법이 허락하는 한 소유". 연매출 100만 달러 초과 회사는 Pro/Mega 구독해야 소유. Midjourney에 영구·전세계·비독점 라이선스 부여, 공개 콘텐츠는 타인이 리믹스 가능 (약관 2026-05-27판) [29] | 무료 플랜 없음(미확인), 소기업은 아무 플랜 | 미확인 | 중(원문 403) |
| OpenAI | 사용자가 Output 소유, OpenAI 권리 양도. 다른 사용자에게 비슷한 결과가 나올 수 있음 (2026-01-01 시행) [30] | 약관상 플랜 구분 없음 | ChatGPT·API 이미지에 C2PA + SynthID. 단 gpt-image-1·1.5 등 곧 종료될 모델은 예외 [31] | 강 |
| Google Gemini API | "Google은 소유권 주장 안 함", 같은·비슷한 결과를 남에게도 생성할 수 있음. 무료 사용분은 입력·출력을 제품 개선에 쓰고 사람이 검토할 수 있음. EEA·영국·스위스 사용자 대상 앱은 유료 서비스만 (2026-03-23 시행) [32] | 상업 이용 자체는 무료도 가능, 데이터 보호는 유료 | 모든 생성 이미지에 SynthID [1] | 강 |
| Gemini 앱 | — | 가시 워터마크 끄기 설정: 한국·인도·베트남은 AI Ultra 구독자만, 그 외는 누구나 [33] | 끄더라도 SynthID·C2PA는 남음 [33] | 강 |
| BFL FLUX [dev] (FLUX.1 dev, Kontext dev, FLUX.2 dev) | Non-Commercial License v2.0(2025-11-25): 출력물은 "상업 목적 포함 어떤 목적으로도" 사용 가능, 단 FLUX dev와 경쟁하는 모델 학습 금지. 모델 자체·파생물(LoRA 등)의 상업적 사용은 별도 라이선스 [34] | 상업 서비스에서 모델을 돌리면 유료(FLUX.2 dev는 영업 문의 등급) [35] | 미확인 | 강 |
| BFL API (pro/flex/Kontext pro) | API 사용은 "별도 라이선스 없이 완전한 상업 권리" [35] | API 종량제 | 미확인 | 강 |
| Stability AI (Community License) | 출력물 소유. 연매출 100만 달러 미만 무료, 상업 이용 시 등록 필요 (2024-07-05) [36] | 100만 달러 이상 기업 라이선스 | 미확인 | 강 |
| Adobe Firefly | 베타 표시 없는 기능의 Firefly 출력물은 상업 이용 가능, 라이선스 콘텐츠로 학습 [37]. IP 면책은 Adobe 모델만, 파트너(타사) 모델은 제외(일부 Google·OpenAI 모델은 별도 계약 시 보완) [38] | 미확인 | Firefly 생성물 포함 시 Content Credentials 부착(검색 요약, 원문 403) | 중 |
| Leonardo.ai | 무료: 상업 사용 가능하나 생성물 공개, 공개 이미지는 Leonardo가 영구 권리 보유. 유료+비공개 모드: 소유권·저작권 완전 보유 (2026-08-25 글) [39] | 독점 소유엔 유료 | 미확인 | 강 |
| Ideogram | 소유권 주장 안 함, 권리 양도, 상업 이용 제한 없음(면책은 없음). 공개 게시물은 타 사용자가 사용·수정 가능 (2024-08-14판) [40] | 약관상 구분 없음, 무료는 공개 생성 [41] | 미확인 | 강 |
| Qwen-Image-Edit / Layered | Apache 2.0 [10][28] | 무료 | 없음(자체 호스팅) | 강 |

## C. 저작권 (사람이 손댄 부분)
- 미 저작권청 Part 2 보고서(2025-01-29): 프롬프트만으로는 보호 안 됨. 사람이 만든 작품이 출력에 드러나는 경우, 사람이 출력을 창작적으로 배열·수정한 경우는 그 부분 보호 가능 [42] (강).
- 한국 「생성형 AI 저작권 안내서」(2023-12, 108쪽): 법원 판단 전 참고 자료. 인간 창작성이 충분히 개입 안 된 AI 그림은 저작물 인정 어려움(국장 발언) [43] (중).
- 한국 「생성형 AI 활용 저작물의 저작권 등록 안내서」·「분쟁 예방 안내서」(문체부·저작권위, 2025-06 검토 발표 [44]): AI가 기계적으로 만든 산출물은 저작물 아님. 사람 기여 부분만 등록, 신청서에 기여 부분을 밝혀야 함. 통제가능성·예측가능성, 직접 그린 초안 입력·위치 조정·인페인팅 사례. 순수 AI 산출물 등록은 허위등록 처벌 가능(저작권법 136조). 제작 과정 기록 권고 [45] (중).
- 2026-11 보도: 문체부가 등록 신청 시 AI 활용 여부·범위 명시를 시행령 개정으로 추진, 등록 안내서 개정판 연내~내년 초 [46] (중).
- AI 기본법(2026-01-22 시행): 생성형 AI 결과물 표시 의무는 AI 제품·서비스 제공 사업자 대상, 이용자 아님. 딥페이크 아닌 애니·웹툰류는 비가시 워터마크 허용, 과태료 최대 3천만 원, 1년 이상 계도 [47] (중). AI로 만든 고정 그림을 자기 앱에 쓰는 경우 해당 여부는 미확인.

## 출처
1. https://aistudio.google.com/docs/image-generation
2. https://deepmind.google/models/gemini-image/prompt-guide/
3. https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana
4. https://deepmind.google/models/gemini-image/pro/
5. https://developers.openai.com/api/docs/guides/image-generation
6. https://developers.openai.com/cookbook/examples/generate_images_with_high_input_fidelity
7. https://docs.bfl.ai/guides/usecases_editing_character_consistency
8. https://bfl.ai/blog/flux-2
9. https://huggingface.co/black-forest-labs/FLUX.1-Kontext-dev
10. https://huggingface.co/Qwen/Qwen-Image-Edit-2511
11. https://docs.midjourney.com/hc/en-us/articles/48495453462797 (403, 검색 요약만)
12. https://blakecrosley.com/en/guides/midjourney
13. https://docs.midjourney.com/hc/en-us/articles/36285124473997 (403, 검색 요약만)
14. https://www.scenario.com/models/facial-expression-sheet-kontext
15. https://help.scenario.com/en/articles/generate-facial-expressions-and-animated-portraits
16. https://llamagen.ai/blogs/same-oc-six-expressions-dialogue
17. https://rentry.co/lora-dataset-creation
18. https://artificial-intelligence-wiki.com/best-ai-tools/ai-image-and-video-generators/character-lora-training/
19. https://venturebeat.com/technology/black-forest-labs-opens-flux-3-image-klein-weights-with-free-commercial-use-limited-to-smaller-businesses
20. https://huggingface.co/datasets/John6666/forum2/commit/246e85c5638043ea6bd637ca85898136a5e869b0
21. https://apatero.com/blog/comfyui-character-consistency-advanced-workflows-2026
22. https://stable-diffusion-art.com/consistent-character-video
23. https://rentry.co/mikugg-emotions-tutorial
24. https://fieraryan.itch.io/amber-character-sprite-pack/devlog/548225/guide-generating-new-images-with-amber-a-brief-overview
25. https://github.com/AHEKOT/ComfyUI_VNCCS
26. https://jm-bueno.itch.io/the-life-and-death-of-louis-ff-de-bastin/devlog/651347/ai-art-and-you-i
27. https://arxiv.org/abs/2402.17113 , https://github.com/lllyasviel/LayerDiffuse_DiffusersCLI
28. https://huggingface.co/Qwen/Qwen-Image-Layered
29. https://conductatlas.com/platform/midjourney/midjourney-terms-of-service/ (원문 https://docs.midjourney.com/docs/terms-of-service 는 403)
30. https://openai.com/policies/row-terms-of-use/
31. https://help.openai.com/en/articles/8912793
32. https://aistudio.google.com/docs/terms
33. https://support.google.com/gemini/answer/17405358?hl=en
34. https://bfl.ai/legal/non-commercial-license-terms
35. https://help.bfl.ai/articles/9272590838-self-serve-dev-license-overview-pricing
36. https://stability.ai/community-license-agreement
37. https://helpx.adobe.com/firefly/faq.html (검색 요약)
38. https://helpx.adobe.com/legal/product-descriptions/adobe-firefly.html (403, 검색 요약)
39. https://intercom.help/leonardo-ai/en/articles/8044018-commercial-usage
40. https://ideogram.ai/legal/tos
41. https://docs.ideogram.ai/using-ideogram/frequently-asked-questions (검색 요약)
42. https://copyright.gov/newsnet/2025/1060.html
43. https://www.copyright.or.kr/gov/nuri/view.do?brdctsno=52591 , https://www.newsis.com/view/NISX20231227_0002572112
44. https://www.mcst.go.kr/kor/s_notice/press/pressView.jsp?pSeq=21868
45. https://www.lawtimes.co.kr/news/articleView.html?idxno=209882
46. https://zdnet.co.kr/view/?no=20261112160345
47. https://www.newsis.com/view/NISX20260121_0003484769
