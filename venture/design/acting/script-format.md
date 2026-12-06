# 대화 대본 형식 (사람이 쓰는 대본 = AI가 만드는 메시지)

기준 대본(`../../docs/content/<방 id>/<화>.md`, route.md)과 메시지 생성 모델의 출력이 **같은 칸**을 갖는다. 그래서 대본 검수, 메시지 생성, 채팅방 그리기, 하네스 점검이 한 형식으로 맞물린다. 게임 대사 도구 Ink의 "줄마다 태그" 방식을 따랐다.

## 사람이 쓰는 형식 (기준 대본)
형식만 보이는 예다. 실제 대사는 대본을 쓸 때 정한다.
```
! 상태: 토요일 2시=예약 다 참(그 시간만), 3시=가능
@stylist {smile} #haeyo #beat:understood
네, 예약 도와드릴게요. 원하시는 날짜 있으세요?
~ ne, yeyak dowadeurilgeyo. wonhasineun naljja isseuseyo?
= Sure, I can help with your booking. Do you have a day in mind?
> target: 토요일 오후 2시요.
? 토요일 2시요. / Saturday at 2.
? 토요일 오후 2시요. / Saturday, 2 pm.
```
| 기호 | 뜻 | 값 |
|---|---|---|
| `! 상태:` | 이 에피소드에서 정해진 사실. 대사 생성에 함께 넘기고, 어긋나는 문구가 나오면 다시 생성 | 대본마다 |
| `@이름` | 보내는 사람. `@me`는 내 캐릭터, `@narr`는 채팅방 안내 줄 | character.md 대화 상대 |
| `{ }` | 표정 이모티콘. 이 메시지와 함께 보내지 않으면 쓰지 않음 | vocabulary.md 1절 |
| `#말투` | hae(해체, 화면 이름 '반말') / haeyo(해요체) / hasipsio(하십시오체). 국립국어원 상대 높임법 이름을 따른다. 메시지에 -습니다·-ㅂ니다가 있으면 hasipsio, -요로만 끝나면 haeyo(-세요 포함) | DESIGN.md speech 색 |
| `#beat:` | 학습 순간 | beats.md |
| `~` / `=` | 로마자 / 번역 | 번역은 말풍선의 [번역], 로마자는 [읽는 법]을 누를 때만(learning.md 3절) |
| `> target:` | 이 메시지에서 노리는 표현 | route.md 대화 목표 표현 |
| `?` | [도움]의 쉬운 답(한국어 / 번역), 항상 2개 | reply.md |

## 메시지 생성 출력 (JSON, 메시지 하나)
```json
{"speaker":"stylist","expression":"smile",
 "speech_level":"haeyo","beat":"understood",
 "ko":"네, 예약 도와드릴게요. 원하시는 날짜 있으세요?",
 "romanization":"ne, yeyak dowadeurilgeyo. wonhasineun naljja isseuseyo?",
 "en":"Sure, I can help with your booking. Do you have a day in mind?",
 "targets":["토요일 오후 2시요."],
 "choices":[{"ko":"토요일 2시요.","en":"Saturday at 2."},{"ko":"토요일 오후 2시요.","en":"Saturday, 2 pm."}]}
```
- 모든 값은 어휘 표에 있는 이름만. `expression`이 `null`이면 이모티콘 없이 메시지만 보낸다. 표에 없는 이름은 `null`로 바꿔 보여 주고 로그에 남김
- `{name}`은 화면에서 내 캐릭터 이름으로 바꾸고, 받침에 맞춰 조사를 고친다(character.md)
- 화면은 이 JSON만 보고 그린다. 메시지 문장 안에서 표정을 추측하지 않는다

## 하네스 점검 (docs/tech/harness.md에 연결)
1. 형식: 필수 칸(speaker, speech_level, beat, ko) 누락 0건
2. 어휘: 표에 없는 표정·beat 0건
3. 일치: `speech_level`이 사용자가 고른 말투와 맞음(learning.md 3절)
4. 연기 규칙: safety일 때 `expression`이 `null`
