# Gemini 이미지 API (움직이는 표지 생성용)

확인일: 2026-12-12. 연 페이지: https://ai.google.dev/gemini-api/docs/image-generation (https://aistudio.google.com/docs/image-generation 로 넘어감), https://ai.google.dev/gemini-api/docs/pricing

## 공식 문서에서 확인한 것
- 모델: Nano Banana 3 = `gemini-nano-banana-3` ("The latest high-efficiency image generation and editing model"). 같은 계열에 Nano Banana 2.1, `gemini-3.1-flash-image`, 고품질용 `gemini-3-pro-image`
- REST: `POST https://generativelanguage.googleapis.com/v1beta/interactions`, 헤더 `x-goog-api-key`, `Content-Type: application/json`, `Api-Revision: 2026-05-20`. 본문 `{"model", "input": [{"type": "text", "text"}], "response_format": {"type": "image", "mime_type", "aspect_ratio", "image_size"}}`
- 이미지 편집: `input`에 `{"type": "image", "mime_type": "image/jpeg", "data": "<base64>"}`를 글과 함께 넣는다. 참조 이미지는 최대 14장
- 응답: SDK의 `interaction.output_image`가 마지막 이미지 블록(base64 `data`). REST 응답 JSON의 필드 이름은 문서 예시에 없어, 스크립트는 응답 안에서 `mime_type`이 `image/*`이고 `data`가 있는 블록을 찾는다(첫 호출에서 이 방식으로 이미지를 받음)
- 2:3 비율 지원: 1K 832×1248, 2K 1664×2496, 4K 3328×4992. 1:4·4:1·1:8·8:1도 추가됨(8:3은 목록에 없음)
- 가격: `gemini-nano-banana-3`은 무료 등급에서 쓸 수 없다("Not available", 실제 호출도 429 `limit: 0`). 유료는 이미지 출력 100만 토큰당 $30, 2K 한 장 1,680토큰 = $0.0504(Batch는 절반). 입력은 100만 토큰당 $1.50, 텍스트·생각 출력은 $7.50. Google AI Pro(Gemini 앱 구독)는 API 등급과 별개다

## 해 보고 안 것 (2026-12-12)
- 2×2 격자는 칸 크기를 정확히 지켰지만, 네 칸의 시점 차이가 고르지 않아(1~3번은 거의 같고 4번만 다름) 위글그램 흔들림이 툭 튀었다
- 첫 사진 한 장을 참조로 넣고 "다른 건 그대로, 이것만 바꿔"로 편집하면 배경·소품이 프레임마다 거의 같게 남았다. 편집은 앞 편집이 아니라 늘 첫 사진에서 시작한다
- 편집이 요청한 순서(높이 등)를 늘 지키지는 않는다. 검수할 때 GIF로 순서를 본다

## 이 프로젝트에서 정한 것
- `gemini-nano-banana-3`, `aspect_ratio: "2:3"`, `image_size: "2K"`. 동작이 있는 분야는 첫 사진 + 편집, 없는 분야는 2×2 격자(`scripts/gen_wiggle.py`, docs/decisions/0002)

## 확인 못 한 것
- REST 응답 JSON의 정확한 모양(필드 이름)
