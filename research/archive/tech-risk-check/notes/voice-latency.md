# 음성 턴 지연·녹음 형식·iOS 제약 확인 노트

조사일 2026-12-05. 원가는 `research/archive/voice-chat-unit-cost/report.md`에 있으므로 여기서 다루지 않는다.
표시: [공식] 직접 연 공식 문서·소스, [관행] 실제 프로젝트·이슈(이름 명시), [추론] 판단(무엇을 합쳤는지 적음).

---

## 질문 1. 녹음 형식과 Azure 입력 형식

### 브라우저가 만드는 형식
- Chrome(안드로이드 포함): `audio/webm`, `audio/webm;codecs=opus`, `audio/webm;codecs=pcm`은 true, `audio/ogg`는 false로 테스트에 박혀 있다 [공식: Chromium 소스 `third_party/blink/web_tests/fast/mediarecorder/MediaRecorder-isTypeSupported.html`, https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/web_tests/fast/mediarecorder/MediaRecorder-isTypeSupported.html]
- Safari 14.3~18.3: MediaRecorder는 MP4(H.264/AAC)만 [공식: WebKit 블로그 https://webkit.org/blog/11353/mediarecorder-api/]
- Safari 18.4(iOS 18.4): "Added WebM support to MediaRecorder", 같은 버전에 Ogg Opus/Vorbis 지원 추가(재생) [공식: Safari 18.4 릴리스 노트 JSON, https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes]. WebKit 블로그는 WebM+Opus 녹음, fragmented MP4, 무손실 ALAC/PCM 오디오 트랙을 설명 [공식: https://webkit.org/blog/16574/webkit-features-in-safari-18-4/]
- Safari 26: "Added support for ALAC and PCM audio in MediaRecorder" [공식: Safari 26 릴리스 노트]. 어떤 컨테이너(mp4? wav?)로 나오는지는 확인 못 함
- Safari 18.4에서도 MediaRecorder로 Ogg/Opus 녹음은 실패한다는 개발자 보고 [관행: frequal.com "OggOpusStillNotWorkingInSafari18_4"]
- MediaRecorder `mimeType` 기본값은 빈 문자열 → 브라우저가 고른다. `isTypeSupported()`로 먼저 확인 [공식: MDN MediaRecorder()]
- 정리: 안드로이드 Chrome은 WebM/Opus, iOS 18.4+는 WebM/Opus 또는 MP4/AAC, iOS 18.3 이하는 MP4/AAC만. **어느 쪽도 Ogg/Opus나 WAV를 기본으로 주지 않는다** [추론: 위 세 출처 결합]

### Azure가 받는 형식
- 짧은 오디오 REST(STT·발음 평가): `audio/wav; codecs=audio/pcm; samplerate=16000`과 `audio/ogg; codecs=opus` 두 가지만. 60초 이하, 발음 평가는 30초 이하, 최종 결과만(부분 결과 없음). chunked 전송을 "강력히 권장"(지연을 크게 줄임) [공식: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short]
- REST 문서도 "Speech SDK를 쓸 수 없을 때만" REST를 쓰라고 한다 [공식: 같은 문서]
- Speech SDK 압축 입력(MP3, OGG/OPUS, FLAC, MP4 'ANY')은 GStreamer가 필요하고, **JavaScript SDK는 압축 오디오를 지원하지 않는다**(WAV/PCM 16k로 바꿔 넣어야 함) [공식: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-use-codec-compressed-audio-input-streams]
- JS SDK push stream은 헤더 없는 raw PCM을 가정 [공식: how-to-recognize-speech JS 피벗]
- Fast transcription API는 WebM·OGG/Opus·AAC 등을 받는다. 문서 기능 표(앞 10만 자)에 발음 평가는 없다 [공식: fast-transcription-create]. 지원 안 한다는 MS Q&A 답변은 검색 요약으로만 봄(원문 미확인)
- 결론: **WebM/Opus·MP4/AAC를 그대로 REST에 보낼 수 없다. 변환이 필요하다** [공식 결합]

### 발음 평가 세부(ko-KR)
- ko-KR 발음 평가 지원, 음절 단위 결과는 en-US 전용 → ko-KR은 단어·음소 단위 [공식: how-to-pronunciation-assessment, language-support]
- 참조문 없는(unscripted) 평가는 "Azure STT와 다른 STT 모델"을 쓴다. 정확한 인식 문장이 필요하면 먼저 STT로 문장을 얻고 그 문장으로 scripted 평가를 하라고 권한다 [공식: how-to-pronunciation-assessment]. → stack.md의 "자유 답장 = 발음 평가 한 번 호출" 안은 인식 정확도 위험이 공식 문서에 적혀 있음
- 30초 초과는 continuous 모드 [공식: 같은 문서]

### 실제 프로젝트는 어떻게 하나
- Azure 공식 발음 평가 브라우저 샘플: `AudioContext({sampleRate:16000})` + Recorder.js로 녹음 → `exportWAV` → Flask 서버 → REST(`audio/wav; codecs=audio/pcm; samplerate=16000`)에 WAV 헤더를 붙여 chunked 업로드 [관행: Azure-Samples/Cognitive-Speech-TTS `PronunciationAssessment/BrowserJS/static/index.js`, `application.py`]
- Azure 공식 React 샘플: 서버가 키를 토큰으로 바꿔 주고(쿠키 540초, 토큰 10분), 브라우저에서 `SpeechConfig.fromAuthorizationToken` + `AudioConfig.fromDefaultMicrophoneInput()` + `recognizeOnceAsync` [관행: Azure-Samples/AzureSpeechReactSample]
- STS 토큰 10분 유효, 9분 재사용 권장 [공식: rest-speech-to-text-short 인증 절]
- 선택지 비교 [추론: 위 공식·관행 결합]
  - A. 브라우저 Speech JS SDK + 토큰: SDK가 마이크를 직접 잡아 PCM 16k로 말하는 동안 스트리밍 → 말 끝나고 결과가 가장 빨리 옴. 형식 변환 불필요. 대신 iOS 마이크·재생 문제를 SDK 안에서 겪음(질문 3)
  - B. 브라우저에서 PCM을 직접 잡아(AudioWorklet 또는 decodeAudioData 후 16k 리샘플) WAV로 만들어 서버로 → 서버가 REST chunked: Azure 샘플과 같은 방식, 기기 차이 적음. 업로드가 말 끝난 뒤 시작(5초 16k WAV ≈ 160KB)
  - C. MediaRecorder WebM/MP4 → 서버에서 ffmpeg 변환: Vercel 함수에 ffmpeg 바이너리를 넣어야 하고 변환 시간이 추가됨. 셋 중 가장 느리고 무거움

## 질문 2. 한 턴 지연

### 사람 대화 기준과 업계 목표
- 대화 차례 사이 간격은 평균 약 200ms, Stivers 외(2009) 10개 언어 최빈값 0~200ms [공식(학술): Levinson & Torreira 2015, https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00731/full]
- 700ms 이상 간격은 거절·곤란한 응답과 연관(Kendrick & Torreira 2015, 같은 논문 인용) [공식(학술)]
- 음성 에이전트 목표: 첫 소리까지 P50 800ms 미만, P95 1.5초 미만 [관행: ElevenLabs 블로그 https://elevenlabs.io/blog/voice-agent-latency-optimization]. 단계 예시 P50: 끝점 판정 120, STT 확정 60, 네트워크 60, LLM 첫 토큰 250, TTS 첫 소리 110, 재생 버퍼 80 = 약 680ms
- Twilio 2025-11 기준 목표/상한: 입에서 귀까지 1,115/1,400ms, STT 350/500, LLM 첫 토큰 375/750, TTS 첫 바이트 100/250 [관행: https://www.twilio.com/en-us/blog/developers/best-practices/guide-core-latency-ai-voice-agents]
- 이 앱은 탭으로 녹음을 끝내므로 끝점 판정(VAD) 시간이 없다. 대신 실시간 통화가 아니라 학습용 턴제라 사용자가 처리 시간을 어느 정도 예상한다 [추론]

### 단계별 근거
- **Azure STT/발음 평가 처리**: 공식 수치 없음. 사용자 보고 Wi-Fi 300~500ms, 모바일 데이터 5~6초(엔드포인트·길이 불명) [관행: MS Q&A 713991]. REST는 chunked 업로드 시 전송 중 처리 시작 [공식]
- **Claude Haiku 5.5**: 공식 "Fastest", 기본 effort medium, thinking 기본 켜짐, `thinking: {"type":"disabled"}`는 low/medium/high에서 가능 [공식: models overview, prompting-claude-haiku-5-5]. 지연 줄이기: 작은 모델·짧은 출력·스트리밍 [공식: reduce-latency]
- Artificial Analysis 측정 첫 답 토큰까지(생각 시간 포함): Haiku 5.5 low 6.93초, medium 9.85초; 출력 속도 약 208~243 tok/s. Haiku 4.5 non-reasoning은 1.05초. Haiku 5.5 thinking 끔 수치는 없음 [관행: https://artificialanalysis.ai/models/claude-haiku-5-5, /providers/anthropic]
  → **thinking을 켜 두면 한 턴에 7~10초가 더해진다. 대사·채점 호출은 thinking을 꺼야 한다** [추론: AA 수치 + 공식 thinking 설명]
- **Azure TTS**: 첫 바이트 지연은 문장 길이와 무관, 마침 지연은 길이에 비례. 스트리밍·미리 연결·synthesizer 재사용(WebSocket 핸드셰이크 제거)·가까운 리전 권장 [공식: how-to-lower-speech-synthesis-latency]. 공식 ms 수치는 없음 [공식: Azure-Samples TTS 위키 "What is the latency of calling Azure TTS"도 수치 없음]
- LLM 토큰을 Azure TTS에 흘려 넣는 "text streaming"은 **C#·C++·Python SDK만**, WebSocket v2 엔드포인트, SSML 불가 [공식: 같은 문서]. JS(Node) SDK는 해당 없음 → Node에서는 문장 단위로 끊어 `speakTextAsync`를 여러 번 호출해야 함 [추론]
- 벤더 벤치마크: LLM 출력을 다 받은 뒤 합성 시작하면 Azure 첫 토큰→소리 1,580ms [관행: Picovoice TTS 벤치마크(경쟁사 자료) https://picovoice.ai/docs/benchmark/tts/]

### 입 모양(viseme)
- viseme은 Speech SDK `VisemeReceived` 이벤트로 받는다(JS 예시 포함). ko-KR은 Viseme ID만(블렌드셰이프 없음) [공식: how-to-speech-synthesis-viseme, language-support Visemes 표]
- TTS REST 문서: 이벤트가 필요하면 SDK를 쓰라고 함. REST 응답은 오디오 파일뿐 [공식: rest-text-to-speech]
- Batch synthesis는 단어·문장 경계만 있고 viseme 속성 없음, 지연 P50 10~20초 [공식: batch-synthesis-properties]
- → **viseme은 SDK(WebSocket)로만. 미리 합성하는 대본 대사도 SDK로 만들어 viseme JSON을 오디오와 함께 저장해야 한다** [추론: 위 공식 결합]
- Next.js API 라우트에서 Node용 JS SDK로 합성하며 `visemeReceived`로 [오프셋ms, id]를 모아 오디오와 함께 응답 헤더로 돌려주는 실제 예 [관행: wass08/r3f-ai-language-teacher `src/app/api/tts/route.js`(전체 합성 뒤 응답, 스트리밍 아님)]
- 3D 아바타 라이브러리는 Azure viseme을 `speakAudio`(오디오+visemes+시간)로 받고, viseme 없으면 오디오에서 입 모양을 추정하는 AudioWorklet(HeadAudio)도 제공 [관행: met4citizen/TalkingHead README]

### 문장 단위 스트리밍
- Anthropic 스트리밍으로 토큰을 받는 대로 처리 가능 [공식: reduce-latency]
- 대사가 평균 25자(원가 보고서 가정)면 한두 문장이라 문장 분할 이득이 작다. 이득이 큰 쪽은 thinking 끄기, 채점기와 대사 생성 병렬화, TTS 미리 연결 [추론: 원가 보고서 가정 + 위 수치]
- learning.md 그림은 채점기(①)와 대사 생성(③)이 사용자 답에서 따로 갈라진다 → 병렬 실행 가능. 직렬로 두면 LLM 왕복 1회(0.5~1.5초)가 더해진다 [추론]

### 지연 추정 (자유 답장, 말 끝 탭 → 캐릭터 첫 소리) [추론: 위 수치 결합, 실측 아님]
| 단계 | 권장 구성 P50 | 나쁜 경우 |
|---|---|---|
| 남은 오디오 업로드 | 0~0.3s (브라우저 SDK 스트리밍이면 0) | 1s+ (모바일 상향) |
| STT 확정 | 0.3~0.6s | 1~5s |
| LLM 첫 문장(thinking 끔) | 0.5~1.0s | 2s, thinking 켜면 +7~10s |
| TTS 첫 바이트(미리 연결) | 0.1~0.3s | 0.5s+ (새 연결) |
| 서버→기기·디코드·재생 시작 | 0.1~0.3s | 0.5s |
| **합계** | **약 1.2~2.5s** | **4s 이상** |
- 따라 말하기(참조문 발음 평가 + 캐시된 대본 반응)는 LLM·TTS가 빠져 약 0.5~1.2s [추론]
- 목표 제안: P50 ≤1.5s, P95 ≤3s. 그 사이는 캐릭터의 듣는 표정·고개 끄덕임, 캐시된 짧은 맞장구("음~")로 채운다 [추론: 700ms 연구 + 업계 목표 + 이 앱이 턴제라는 점]

## 질문 3. iOS Safari 제약

### 자동 재생
- iOS는 `<audio>`/`<video>` 소리 재생에 사용자 제스처가 필요, click·touchend 핸들러에서 직접 호출한 play()만 인정, 아니면 play() Promise 거부 [공식: WebKit "New video policies for iOS" https://webkit.org/blog/6784/new-video-policies-for-ios/]
- Web Audio도 사용자 입력 밖에서 start()하면 autoplay 규칙 적용 [공식: MDN Autoplay guide]
- TTS는 탭 후 1~3초 뒤 도착하므로 제스처 안에서 play()할 수 없다. JS SDK 기본 재생(SpeakerAudioDestination)이 iOS Chrome에서 두 번째 play()부터 NotAllowedError [관행: speech-sdk-js #436, MS 직원 답변]. 사용자는 첫 탭에서 AudioContext를 열어 두고 이후 재생을 모두 그 AudioContext로 해 해결 [관행: 같은 이슈]
- iOS Safari는 MSE가 없어 SDK 기본 스트리밍 재생이 실패, `PullAudioOutputStream` + `decodeAudioData` + `AudioBufferSourceNode`로 우회 [관행: speech-sdk-js #767, #297]
- → 재생은 전부 Web Audio 하나로, 마이크 탭 핸들러 안에서 매번 `audioContext.resume()` [추론]

### 마이크 켜진 동안 소리 작아짐·수화부 출력
- getUserMedia는 오디오 세션을 "play-and-record"(통화 음량)로 바꾼다. 마이크를 계속 잡고 있으면 audioSession.type을 playback으로 바꿔도 안 된다. "iOS는 기본으로 캡처하지 않아도 1분간 권한 유지" [공식(WebKit 엔지니어 youenn fablet, bug 236219 댓글 6·13)]. 이 버그는 iOS 26.4에서도 재현 보고(2026-03) [관행]
- 트랙을 멈춘 뒤에도 수화부(earpiece)로 계속 나오는 버그 [관행: WebKit bug 295889, iOS 18, 미해결]
- iOS 27.0에서 에코 캔슬 마이크가 켜진 동안 출력에 지직거림, 27.2에서 깨끗하다는 보고 [관행: WebKit bug 326286, 2026-10]
- audioSession.type에 play-and-record, playback 등이 있음(실험적, 제한적 지원) [공식: MDN AudioSession]
- → 녹음이 끝나면 즉시 트랙을 stop해 캐릭터 목소리 전에 오디오 세션을 돌려놓는 방식과, 트랙을 살려 두는 방식(권한 유지)을 실기기로 비교해야 함 [추론]

### 홈 화면 PWA 마이크 권한
- 홈 화면 앱은 실행할 때마다 카메라·마이크 권한을 다시 묻고, Safari의 사이트별 "허용" 같은 저장 수단이 없다(iOS 26.6.2, 2026-10 보고, 미해결) [관행: WebKit bug 327237]
- 같은 실행 안에서도 해시 이동 때 권한 초기화(옛 버그), iOS 18.5에서도 다시 묻는 보고 [관행: WebKit bug 215884]
- Safari 18.4에서 같은 출처 이동 후 다시 묻지 않도록, `MediaSession.setMicrophoneActive(true)` 반복 프롬프트 수정 [공식: Safari 18.4 릴리스 노트]
- PWA에서 MediaRecorder가 첫 실행만 되고 다시 열면 녹음이 시작되지 않는다는 보고, WebKit 쪽 답변 "PWA에서 getUserMedia가 늘 동작하진 않는 문제가 있었다" [관행: Apple 개발자 포럼 797987]
- Safari 26.2: 홈 화면 앱을 다시 열 때 audio 요소가 재생 안 되던 문제 수정 [공식: Safari 26.2 릴리스 노트]
- JS SDK가 권한을 제대로 못 받으면 Safari가 이후 요청을 막는 "lockout" 관찰, MS 직원은 기존 MediaStream을 `AudioConfig.fromStreamInput()`에 넣어 마이크를 유지하라고 제안 [관행: speech-sdk-js #345]

---

## 확인 못 한 것
- Azure 발음 평가·STT의 공식 처리 시간(ms). 사용자 보고뿐 → 스파이크에서 측정
- Azure TTS 첫 바이트 공식 수치, Korea Central 등 리전별 차이
- Haiku 5.5 thinking 끔 상태의 첫 토큰 시간(AA에 없음), 한국어 25자 대사의 출력 토큰 수
- Safari 26 MediaRecorder PCM이 어떤 MIME/컨테이너로 나오는지, `AudioContext({sampleRate:16000})`가 iOS에서 마이크 소스와 함께 제대로 동작하는지
- 브라우저 JS SDK의 마이크 입력·발음 평가가 iOS 26/27 홈 화면 앱에서 정상 동작하는지(최근 공개 이슈 없음, 옛 이슈만)
- Vercel Node 함수에서 Azure SDK WebSocket을 함수 호출 사이에 재사용(미리 연결)할 수 있는지 — 함수 인스턴스 수명에 달림
- unscripted 발음 평가의 한국어 인식 정확도가 STT보다 얼마나 낮은지
- Stivers 외 2009 원문(PNAS·PMC 접속 차단)은 직접 못 열고 Levinson & Torreira 2015 인용으로 대신함
