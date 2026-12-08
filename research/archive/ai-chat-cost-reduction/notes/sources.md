# 원자료: AI 대화 비용 줄이기

기준일 2026-12-04. 모두 그날 직접 연 페이지. 가격은 USD. MTok = 100만 토큰.
표시: [공식] 공급사·회사 자료, [관행] 제3자·실무자·사례, [추론] 내 해석.

## 1. LLM 가격 (공급사)

### Anthropic — https://platform.claude.com/docs/en/about-claude/pricing
- [공식] 입력/출력 per MTok: Haiku 5.5 $0.10/$0.50 (프롬프트 10만 토큰 이하, 초과 시 $0.50/$2.50). Haiku 4.5 $1/$5. Sonnet 5.5 $2/$10. Sonnet 4.6 $3/$15. Opus 5.5 $4/$20.
- [공식] 캐시 읽기: Haiku 5.5 $0.01, Sonnet 5.5 $0.10(0.05x), Opus 5.5 $0.20(0.05x). 나머지 모델 0.1x.
- [공식] 캐시 쓰기: 5분 1.25x, 1시간 2x. "5분은 읽기 1번, 1시간은 읽기 2번 뒤부터 이득".
- [공식] Batch: "50 percent discount on both input and output tokens". Haiku 5.5 배치 $0.05/$0.25, Sonnet 5.5 $1/$5.
- [공식] 배치와 캐시 할인은 겹쳐 적용된다("These multipliers stack ... Batch API discount").
- [공식] Claude 4.7 이후 토크나이저는 같은 글에 "approximately 30% more tokens".
- [공식] 같은 페이지의 비용 팁: 단순 작업은 Haiku, 캐싱, 급하지 않은 작업은 Batch.

### Anthropic 프롬프트 캐싱 — https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- [공식] 기본 수명 5분, 쓸 때마다 무료로 갱신. 1시간 옵션은 쓰기 2x.
- [공식] 최소 길이: 512 토큰(Haiku 5.5, Sonnet 5.5, Opus 5.5 등), 1,024(Sonnet 5, Sonnet 4.6 등), 4,096(Haiku 4.5 등). 짧으면 오류 없이 캐시 안 됨.
- [공식] 브레이크포인트 최대 4개.

### Anthropic Batch — https://platform.claude.com/docs/en/build-with-claude/batch-processing
- [공식] "most batches finishing in less than 1 hour". 24시간 안에 안 끝나면 만료(만료분은 과금 안 함).
- [공식] 배치 하나 최대 10만 요청 또는 256MB. 결과 29일 보관.

### OpenAI — https://developers.openai.com/api/docs/pricing
- [공식] 입력/캐시입력/출력 per MTok: gpt-5-nano $0.05/$0.005/$0.40, gpt-5-mini $0.25/$0.025/$2.00, gpt-5.4-nano $0.20/$0.02/$1.25, gpt-5.4-mini $0.75/$0.075/$4.50, gpt-5.6-luna $0.20/$0.02/$1.20, gpt-5.6-terra $2/$0.20/$12, gpt-5.5 $5/$0.50/$30.
- [공식] Batch(=Flex) 예: gpt-5-mini $0.125/$0.0125/$1.00, gpt-5-nano $0.025/$0.0025/$0.20.
- [공식] Realtime per MTok: gpt-realtime 오디오 입력 $32, 캐시 $0.40, 오디오 출력 $64(텍스트 $4/$16). gpt-realtime-mini 오디오 $10/캐시 $0.30/출력 $20.
- [공식] 받아쓰기: gpt-4o-transcribe $0.006/분, gpt-4o-mini-transcribe $0.003/분, gpt-transcribe $0.0045/분, Whisper $0.006/분.
- [공식] TTS: gpt-4o-mini-tts 텍스트 입력 $0.60, 오디오 출력 $12 per MTok. tts-1 $15/100만 자.

### OpenAI 프롬프트 캐싱 — https://developers.openai.com/api/docs/guides/prompt-caching
- [공식] "enabled by default". 최소 1,024 토큰(GPT-5.6 이후).
- [공식] 할인 "up to 95%". 메모리 보관은 비활성 5~10분, 최대 1시간. 24h 옵션은 보통 30분, 최대 24시간.

### OpenAI Batch — https://developers.openai.com/api/docs/guides/batch
- [공식] "50% cost discount", 24시간 안에 완료. 배치당 5만 요청, 파일 200MB. 일반 rate limit과 별도.

### Google Gemini — https://aistudio.google.com/docs/pricing (ai.google.dev에서 이동됨)
- [공식] 입력/출력 per MTok(유료): Gemini 3.8 Flash $0.75/$3.75 (2026-12-31까지, 2027-01-01부터 $1.50/$7.50). 3.1 Flash-Lite $0.25/$1.50(오디오 입력 $0.50). 2.5 Flash-Lite $0.10/$0.40. 3.5 Flash-Lite $0.30/$2.50.
- [공식] 캐시: 3.8 Flash $0.075 + 저장 $0.50/시간(2027부터 두 배). Batch: 3.8 Flash $0.375/$1.875.
- [공식] Live API(3.8 Live): 오디오 입력 $3.00/MTok 또는 $0.005/분, 오디오 출력 $12 또는 $0.018/분.
- [공식] TTS: Gemini 3.8 Flash TTS 오디오 출력 $9/MTok(약 $0.00225/10초, 2026년까지).
- [공식] 무료 등급 있음(Flash, Flash-Lite, Live, TTS). 무료 등급 데이터는 제품 개선에 쓰임.

### Gemini 캐싱 — https://aistudio.google.com/docs/caching
- [공식] 암묵 캐싱 기본 켜짐(2.5 이후). Gemini 3·2.5는 최대 90%, Gemini 4는 95% 할인.
- [공식] 최소 입력: Gemini 3·4는 4,096 토큰, 2.5는 2,048 토큰.

## 2. 음성 가격

### Azure Speech
- 공식 가격 페이지 https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/ 는 금액이 "$-"로 가려져 보였다.
- [공식] 같은 페이지 무료 F0: STT 월 5시간, 신경 TTS 월 50만 자.
- [공식] Azure Retail Prices API(https://prices.azure.com/api/retail/prices, eastus, USD, 2026-12-04 조회):
  - S1 Speech To Text $1.0/시간, S1 Speech to Text Batch $0.18/시간, Fast Transcription $0.36/시간
  - S1 Speech to Text Enhanced Feature Audio $0.30/시간
  - S1 Neural TTS $15/100만 자, Neural HD TTS $22/100만 자
  - 약정 예: STT 2K시간 $1,600/월(초과 $0.80/시간), TTS 80M자 $960/월
- [추론] "Enhanced Feature Audio $0.30/시간"이 발음평가 운율(prosody) 추가 요금과 같은 항목인지는 API 이름만으로 확정 못 함.

### Azure 발음평가 — https://learn.microsoft.com/en-us/azure/ai-services/speech-service/pronunciation-assessment-tool
- [공식] 기본 요금은 표준 STT와 같다("costs the same as speech to text").
- [공식] 정확도·유창성·완전성·miscue는 기본 요금에 포함. 운율(prosody)만 추가 요금.
- [공식] 운율·내용 평가는 en-US만.
- [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment : 30초 넘으면 연속 모드. 비대본(unscripted) 평가는 Azure STT와 다른 모델을 쓰고, 정확한 글자가 필요하면 STT로 먼저 받고 대본(scripted) 평가를 하라고 권장.
- [공식] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=pronunciation-assessment : 발음평가 33개 로캘에 Korean `ko-KR` 포함.

### 대안
- [공식] Deepgram https://deepgram.com/pricing : Nova-3 녹음 다국어 $0.0052/분, 스트리밍 다국어 $0.0058/분(프로모션). Aura-2 TTS $0.030/1천 자. Voice Agent $0.075/분. 무료 크레딧 $200.
- [공식] ElevenLabs https://elevenlabs.io/pricing/api : TTS Flash/Turbo $0.04/1천 자, Multilingual v2·v3 $0.08/1천 자. STT Scribe $0.20/시간(배치), $0.22/시간(실시간). 플랜 Starter $6~Business $990.

### 브라우저 안 음성 인식
- [공식] MDN https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API : 브라우저가 인식 위치를 정한다. 서버로 보낼 수도 있다. `processLocally = true`면 기기 안에서 처리, 언어팩 1회 다운로드 필요, 없으면 `service-not-allowed` 오류.
- [관행] https://github.com/xenova/whisper-web : Transformers.js로 브라우저에서 Whisper 실행.

### 실시간(음성→음성) 비용 구조 — https://developers.openai.com/api/docs/guides/realtime-costs
- [공식] "The entire conversation is sent to the model for each Response." 뒤 턴일수록 비싸다.
- [공식] 사용자 오디오 100ms당 1토큰, 어시스턴트 오디오 50ms당 1토큰.
- [공식] 줄이는 법: 기록을 고정해 캐시율 올리기, 오래된 메시지 지우기, mini 모델(지시 따르기 약할 수 있음).
- [공식] https://developers.openai.com/api/docs/guides/voice-agents : 연결형(STT→에이전트→TTS)은 "each stage ... visible or replaceable". 비용 비교 문장은 없음.

## 3. 구조 레버 (논문·실무)
- [관행] FrugalGPT https://arxiv.org/abs/2305.05176 : 프롬프트 줄이기·근사·캐스케이드. GPT-4 성능을 "up to 98% cost reduction"으로 맞춤.
- [관행] RouteLLM https://arxiv.org/abs/2406.18665 : 강/약 모델 라우터, 일부 경우 비용 2배 이상 절감. LMSYS 블로그 https://lmsys.org/blog/2024-07-01-routellm/ : MT Bench 85% 이상, MMLU 45%, GSM8K 35% 절감하며 GPT-4 성능 95%.
- [관행] GPTCache https://github.com/zilliztech/GPTCache : 임베딩 유사도로 비슷한 질문 응답 재사용. "10x" 주장(벤치 결과는 README에 없음). 오탐(false positive) 가능 명시.
- [관행] Rasa CALM https://rasa.com/docs/learn/concepts/calm/ : LLM은 이해만, 업무 흐름은 정해진 단계로 실행. 기본 응답은 템플릿 문장. 작은 모델(Llama 8B 등)로 비용·지연 감소 주장.

## 4. 회사 사례
- [공식] Character.AI 2024-06-20 https://blog.character.ai/optimizing-ai-inference-at-character-ai/ : 초당 약 2만 쿼리. 2022 출시 이후 서빙 비용 "at least 33X" 감소. 상용 API로 만든 경쟁자보다 13.5배 싸다. 방법: attention KV 캐시 구조, 턴 사이 캐싱.
- [공식] Duolingo Q3 2025 주주서한(SEC 8-K) https://www.sec.gov/Archives/edgar/data/1562088/000162828025049514/q3fy25duolingo9-30x25share.htm : 매출총이익률 72.5%, 전년 대비 약 40bp 하락, 원인 "generative AI and hosting costs". 연간 가이던스 20bp 개선은 "lower-than-expected AI costs".
- [관행·회사 발언] Duolingo Q2 2026 실적 통화 녹취(Motley Fool) https://www.fool.com/earnings/call-transcripts/2026/08/12/duolingo-duol-q2-2026-earnings-call-transcript/ : CEO "it's going to cost like $0.30 per call" → "now under $0.01 per video call", 주된 이유 "a move towards open source models". Super는 제한된 영상통화, Max는 무제한.
- [관행] MarketBeat 요약(Yahoo 게재) https://finance.yahoo.com/news/duolingo-q4-earnings-call-highlights-041400802.html : 추론 비용이 높을 때 Video Call을 Max에 두었고, 비용이 내려가 Super에 넣는 시험. 하루 횟수 제한 등 사용량 계량 가능.
- [공식] Duolingo 블로그 2023-06-22 https://blog.duolingo.com/large-language-model-duolingo-lessons/ : AI가 연습문제 10개를 만들고 학습 디자이너가 골라 고친 뒤 앱에 넣음.
- [공식] Speak 2024-06-10 https://www.speak.com/blog/asr-levelup : 학습자 억양 데이터로 자체 STT를 학습, Apple·Azure보다 낫다고 주장. 비용 언급 없음.
- [공식] Speak 2024-10-01 https://speak.com/blog/live-roleplays : Live Roleplays는 Realtime API(음성→음성). 이전 STT→LLM→TTS는 "slow and unnatural". 비용 언급 없음.
- [공식] OpenAI 고객 사례 Praktika 2026-01-22 https://openai.com/index/praktika : 대화는 GPT-5.2, 배경 진도 추적은 GPT-5 mini. 기사 안 모델 표기가 서로 다름. 비용 언급 없음.
- [관행] TechCrunch 2023-06-27 https://techcrunch.com/2023/06/27/loora-a-generative-ai-app-that-uses-an-audio-interface-to-help-users-learn-english-raises-9-25m : Loora는 STT 후 텍스트로 피드백, 음성으로 발음·운율 평가. 작업마다 다른 제3자 모델.

## 5. 가격·한도
- [관행] Kyle Poyar, Growth Unhinged 2025-09-03 https://www.growthunhinged.com/p/ai-credit-pricing : "70-80% of token consumption comes from just 10% of users"(저자 경험). 크레딧 풀로 무료 플랜에 일부 AI 포함. 나머지는 유료 벽.
- [관행] Duolingo: 등급별 영상통화 한도(위 녹취).
