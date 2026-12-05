# 기술 스택과 구현 방식

## 스택
| 영역 | 선택 | 이유 |
|---|---|---|
| 앱 | Next.js App Router + TypeScript, PWA | 스토어 심사·18+ 등급·수수료 없음, 에이전트가 잘 다룸 |
| 로그인·DB·파일 | Supabase (Auth, Postgres, Storage), 모든 테이블 RLS | 로컬 개발 환경 포함 |
| 배포 | Vercel Pro(결제 받기 전 전환). 지역은 한 곳에: Vercel `iad1` + Supabase `us-east-1` + Azure Speech `eastus` | Hobby는 비상업 전용 [공식: Vercel 약관]. 한 턴 안의 DB·LLM 연쇄 호출이 대륙을 건너면 회당 85~224ms [공식 지연표+추론]. Supabase 지역은 생성 뒤 못 바꿈 [공식] |
| LLM | 대사용·채점용(시작 레벨 판정 포함) 모델을 하네스로 비교 후 결정 | 한국어 자연스러움 × 메시지당 원가 |
| 결제 | Paddle(우선) / Polar | 판매대행(세금 처리). 구현: payments.md |
| 분석 | PostHog | 이벤트 목록: experience.md |
| 화면 스타일 | Tailwind CSS v4. 색·글꼴·글자 크기·모서리·간격은 DESIGN.md에서 `npx @google/design.md export --format css-tailwind`로 뽑은 `@theme` 변수를 쓰고, 이 명령이 내보내지 않는 motion·components 값은 DESIGN.md를 보고 CSS로 옮긴다. 컴포넌트 모양은 토큰으로 직접 만든다 | 토큰 원본 한 곳 [공식: Tailwind theme, design.md export.ts]. shadcn/ui 기본 테마는 무채색(primary 거의 검정) [공식: shadcn theming]. 말풍선·장면 카드·말투 토글처럼 이 앱 전용 컴포넌트가 대부분 [추론] |
| 입력 검증 | Zod. 밖에서 들어오는 데이터(API 요청, LLM 응답, 웹훅, 브라우저 저장소)만 스키마로 검사하고 타입은 `z.infer`로 스키마에서 뽑는다. 안쪽 코드는 타입을 믿는다 | [공식: zod.dev] [관행: Instatic, avy] |
| 코드 정리 | TypeScript `strict`, Biome(린트·포맷), knip(안 쓰는 파일·export·의존성). 점검은 harness.md L0 코드 | [공식] [관행: firecrawl, kokonutui, apollo-client]. 근거: `research/코드 품질 도구/report.md` |

## 듣기 (말풍선 [듣기])
근거: `research/기술 위험 확인/report.md`
- 한국어 신경망 음성(Azure Speech 또는 ElevenLabs, 하네스 L3로 비교). 장면 인물마다 나이·성별에 맞는 기성 목소리 1개(실존 인물 복제 금지)
- 서버에서 합성하고, 처음 재생할 때 만들어 Storage 공개 버킷에 캐시한다. 대본에 있는 대사는 배포 전에 미리 합성 [추론: 같은 문장 재사용]
- 재생은 AudioContext 하나로 하고 [듣기] 탭 때마다 `resume()` [공식: WebKit 자동 재생 + 관행: speech-sdk-js 이슈]
- 브라우저에 음성 서비스 토큰을 주지 않는다. 토큰 하나로 10분간 리소스 전체를 쓸 수 있어 비용 상한을 서버에서 지킬 수 없기 때문 [공식+관행]

## 캐릭터·배경 그림
- 인물 전신·표정 8장·배경은 정적 이미지로 배포하고, 대사의 표정 태그에 맞춰 그림을 바꿔 끼운다 [추론]
- 내 캐릭터는 2D 프로필 부품 그림을 겹쳐 그리고, 꾸미기 선택은 my_character에 저장
- 대화 끝 다시 쓰기 그림은 배경과 표정 그림을 화면에서 겹쳐 보여 주고 따로 저장하지 않는다 [추론]

## AI 호출 비용 줄이기
근거와 가격: `research/AI 대화 비용 줄이기/report.md`. 호출 구조는 `../product/learning.md`: 채점기와 대사 생성은 사용자 답에서 따로 갈라지므로 동시에 부른다 [추론: 직렬이면 LLM 왕복 1회가 더해짐].
- Haiku 5.5는 thinking이 기본으로 켜져 있다. 대사·채점 호출은 `thinking: {"type":"disabled"}`(effort low·medium·high에서만 됨) [공식: Haiku 5.5 문서]. 켜 두면 첫 토큰까지 6.9초 이상 [관행: Artificial Analysis]
- 캐릭터 카드·상황·말투 규칙처럼 안 바뀌는 부분을 프롬프트 맨 앞에 두고 프롬프트 캐시를 켠다. 캐시 읽기는 입력 가격의 0.1배(Sonnet·Opus 5.5는 0.05배), 쓰기 1.25배, 기본 수명 5분, 최소 512토큰 [공식: Anthropic prompt caching]
- 대화 기록은 최근 몇 턴만 그대로 보내고 그 앞은 요약해서 보낸다 [공식·추론: OpenAI realtime-costs "오래된 메시지 정리"를 메시지형에 적용]
- 대사·채점 모델은 작은 모델(예: Haiku 5.5)부터 하네스 L2로 높임·호칭을 재고, 통과선을 못 넘을 때만 큰 모델로 올린다 [추론: 같은 회사 안 가격 차 약 20배(공식) + RouteLLM·FrugalGPT(관행)]
- 대화 첫 인사·정해진 반응은 대본으로 두고, LLM은 사용자가 자유롭게 답한 턴에만 부른다 [관행: Rasa CALM, 추론]
- 턴마다 채점기는 대화를 잇는 데 필요한 짧은 판정만 낸다. 바로 보여 주지 않아도 되는 계산(복습 일정 등)은 Batch API로 몰아서 보낸다(50% 할인, 대부분 1시간·최대 24시간) [공식: Anthropic·OpenAI Batch]

## 로그인 전 사용자
- 시작 화면 다음부터 Supabase 익명 로그인(`signInAnonymously`)으로 사용자를 만들고, 가입 때 이메일을 연결해 같은 계정으로 바꾼다. 이메일 확인은 메일의 6자리 코드를 가입 화면에 입력하고, 확인된 뒤 비밀번호를 붙인다 [공식: Supabase 익명 로그인·전환 문서]
- 익명 사용자도 `authenticated` 역할이라 RLS에서 JWT `is_anonymous`로 구분한다. 결제는 익명이 아닐 때만 [공식]
- 가입 코드 메일은 사용자 정의 SMTP로 보낸다. 기본 메일은 시간당 2통 [공식: Supabase SMTP 문서]
- 남용 방지: 익명 로그인에 보이지 않는 CAPTCHA(Turnstile), 기본 IP 한도 시간당 30회. AI 비용 상한은 익명 사용자에게도 같게. 새 익명 계정으로 사용자별 상한을 피할 수 있어 IP 한도와 전체 상한이 실제 방어선 [공식·추론]
- 익명 계정은 자동으로 지워지지 않으므로 오래된 것을 정기 작업으로 지운다 [공식: Supabase 익명 로그인 문서]
- 나이 차단 표시는 브라우저 저장소에 남겨 다시 입력을 막는다 [관행: FTC COPPA FAQ]

## 주요 데이터
users(생년월일 잠금, 검토 상태) · my_character(이름·나이·외형·호칭 기준·꾸미기) · npcs(장면 인물, 높임 단계) · conversations/scenes · messages · learner_items(표현별 단계, 다음 복습일) · subscriptions · usage_counters(비용 상한)

## 원칙
- 조사는 이름 받침으로 계산(이에요/예요, 아/야, 이/가, 은/는). 대사 템플릿은 {name}과 조사 자리를 분리해 둔다
- 비용 상한(monetization.md) 넘으면 새 생성 중단 + 알림
- 품질 점검: harness.md, 결제: payments.md
