# 수집 깨진 글자 슬랙 알림

질문: 수집에서 풀리지 않은 HTML 문자(`&amp;#39;` 등)가 남은 항목을 어떻게 운영자에게 알리나. 사용자 결정(2026-12-13): 항목은 그대로 보여 주고 슬랙으로 알린다.

## 공식 문서 (2026-12-13에 열어 확인)
- Incoming Webhooks: https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/
  - 웹훅 주소에 `POST`, `Content-type: application/json`, 본문 `{"text": "..."}`
  - 성공은 대개 HTTP 200 + 본문 `ok`. 실패는 400·403·404 등과 `invalid_payload`·`no_text`·`channel_not_found` 같은 글. `invalid_payload`는 JSON이나 글 바꾸기가 틀린 것이라 그대로 다시 보내지 않는다
  - 채널·이름·아이콘은 앱 설정에서 정해지고 메시지로 바꿀 수 없다
- 글 바꾸기: https://docs.slack.dev/messaging/formatting-message-text/
  - `&` → `&amp;`, `<` → `&lt;`, `>` → `&gt;` 세 글자만 바꾼다. 글 전체를 바꾸지 않는다
- 웹훅 보내기 한도는 두 페이지에 숫자가 없다

## 실사례
| 저장소 | 무엇 | 막는 것 |
|---|---|---|
| [openforis/collect-earth `collect-earth-cloud/src/alertWebhook.ts`](https://github.com/openforis/collect-earth/blob/404b9be67741f7eb51e9a023aa70554edf4f975b/collect-earth-cloud/src/alertWebhook.ts) (FAO, ★51, 2026-12-12 커밋) | 운영자 알림을 슬랙 웹훅으로. `fetch`를 인자로 받아 테스트에서 바꿈, `POST` + `{text}`, 5초 제한, `redirect: 'error'` | 실패해도 throw하지 않고 `{sent:false, status}`를 돌려줌. 주소 호스트가 `hooks.slack.com`인지 확인 |

## 이 저장소에서 정한 것
- `src/lib/collect/alert.ts`: `fetch` 주입, POST JSON, 10초 제한, `redirect: "error"`, 세 글자 바꾸기. 실패는 throw하고 수집 쪽(`run.ts`)이 잡아 로그만 남긴다
- 호스트 확인은 하지 않는다: 주소는 사람이 넣는 환경 변수(`SLACK_WEBHOOK_URL`)라 바깥 입력이 아니다

## 확인 못 한 것
- 웹훅 보내기 한도. 수집은 출처마다 하루 한 번이고 알림도 실행당 한 번이라 닿지 않는다고 판단했다(추론)
