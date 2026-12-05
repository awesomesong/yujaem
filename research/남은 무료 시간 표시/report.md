# 남은 무료·사용 시간을 화면에 보여 주는 방식 (2026-12-04 조사)

질문: 무료 음성 30분(한 번만)과 월 분량을 쓰는 사용자에게 남은 시간을 어디에, 언제 보여 줄까. 출처는 notes/sources.md.

## 화면 동작이 확인된 7곳
| 서비스 | 위치 | 시점 | 문구·형식 |
|---|---|---|---|
| ChatGPT 음성(출시 당시) | 대화 중 | 3분 남았을 때 + 다 썼을 때 | 3분 경고 후 자동 종료(언론 보도) |
| ChatGPT 음성(현재) | 대화 중 | 다 썼을 때만 | "ChatGPT will notify you when you reach a limit" |
| Google NotebookLM | 채팅 아래 메시지, 설정 > Usage | 거의 다 썼을 때·다 썼을 때, 설정은 항상 | "You're almost at your AI usage limit. Limit resets at 3:00 PM." |
| Character.AI 음성 통화 | 통화 버튼 누를 때 | 다 썼을 때만 | "You've reached your daily limit." → 유료 안내 |
| Jumpspeak | 새 수업 시작할 때 | 다 썼을 때 | 1분 이상 남아야 시작, 다 쓰면 업그레이드 안내 |
| Zoom 무료 40분 | 회의 중 팝업 | 끝나기 직전(사용자 기억 10·5분 전) | "meeting will end soon" (사용자 글만 확인) |
| Descript | 설정 > Usage 탭 | 항상(찾아 들어가야 함) | 남은 미디어 분. 편집 화면엔 없음 |

## 공통 패턴 (7곳 기준)
- 다 썼을 때 알림 5곳, 바로 유료 안내로 이어지는 곳이 많음
- 끝나기 직전 경고 3곳(남은 양이나 초기화 시각을 함께 말함)
- 설정의 사용량 페이지 2곳
- 홈·목록 화면에 늘 보이는 카운터 0곳, 대화 화면 안의 상시 카운트다운 0곳
- 경고 없이 끊기면 불만이 큼(ChatGPT "cut you off", Zoom). ChatGPT·Descript 사용자들은 남은 시간 표시를 요청 중

## 한계
- 어학 앱 13곳(Praktika, Gliglish, Langua, Horangi, Speak, Loora, ELSA, TalkPal 등)은 한도 숫자만 공개돼 있고 화면 동작은 확인 못 함. 확인하려면 앱 설치나 App Store 스크린샷
- ChatGPT 3분 경고는 2025년 보도뿐, 지금 동작은 미확인. Zoom·Otter는 사용자·제3자 글뿐
