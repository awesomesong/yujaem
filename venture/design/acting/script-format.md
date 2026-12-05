# 장면 대본 형식 (사람이 쓰는 대본 = AI가 만드는 대사)

기준 대본(`../../docs/content/<id>.md`, route.md)과 대사 생성 모델의 출력이 **같은 칸**을 갖는다. 그래서 대본 검수, 대사 생성, 화면 그리기, 하네스 점검이 한 형식으로 맞물린다. 게임 대사 도구 Ink의 "줄마다 태그" 방식을 따랐다.

## 사람이 쓰는 형식 (기준 대본)
```
@hana {smile} #haeyo #beat:understood
아이스 아메리카노 하나요? 사이즈는요?
~ aiseu amerikano hanayo? saijeuneunyo?
= One iced americano? What size?
> target: 주세요 | 하나요
? 큰 거 주세요. / Large, please.
? 작은 거 주세요. / Small, please.
```
| 기호 | 뜻 | 값 |
|---|---|---|
| `@이름` | 말하는 사람. `@me`는 내 캐릭터, `@narr`는 서술 | character.md 인물 |
| `{ }` | 표정 | vocabulary.md 1절 |
| `#말투` | banmal / haeyo / seyo | DESIGN.md speech 색 |
| `#beat:` | 학습 순간 | beats.md |
| `~` / `=` | 로마자 / 번역 | 번역은 말풍선의 번역 버튼, 로마자는 [읽는 법]을 누를 때만(learning.md 3절) |
| `> target:` | 이 장면에서 노리는 표현 | route.md 대화 목표 표현 |
| `?` | [도움]의 쉬운 답(한국어 / 번역), 항상 2개 | reply.md |

## 대사 생성 출력 (JSON, 한 대사)
```json
{"speaker":"hana","expression":"smile",
 "speech_level":"haeyo","beat":"understood",
 "ko":"아이스 아메리카노 하나요? 사이즈는요?",
 "romanization":"aiseu amerikano hanayo? saijeuneunyo?",
 "en":"One iced americano? What size?",
 "targets":["주세요"],
 "choices":[{"ko":"큰 거 주세요.","en":"Large, please."},{"ko":"작은 거 주세요.","en":"Small, please."}]}
```
- 모든 값은 어휘 표에 있는 이름만. 없으면 `neutral`·`null`로 바꿔 보여 주고 로그에 남김
- `{name}`은 화면에서 내 캐릭터 이름으로 바꾸고, 받침에 맞춰 조사를 고친다(character.md)
- 화면은 이 JSON만 보고 그린다. 대사 문장 안에서 표정을 추측하지 않는다

## 하네스 점검 (docs/tech/harness.md에 연결)
1. 형식: 필수 칸(speaker, expression, speech_level, beat, ko) 누락 0건
2. 어휘: 표에 없는 표정·beat 0건
3. 일치: `speech_level`이 사용자가 고른 말투와 맞음(learning.md 3절)
4. 연기 규칙: safety일 때 연기 칸 비어 있음
