# 언어 학습 앱은 미성년자 이용·결제를 어떻게 다루나

기준일 2026-12-03. 원문 인용은 [notes/terms_quotes.md](notes/terms_quotes.md).

## 결론
1. **13세 미만은 모두 막거나 따로 다룬다.** Duolingo만 아동 전용 모드(실명·이메일 미수집, 추적·광고 끔)로 받고, 나머지는 금지.
2. **13~17세는 "부모 동의·감독"을 약관에 적는 방식이 대부분이다.** Busuu·Speak는 18세 미만이면 부모가 약관에 동의, Babbel은 AI 기능만 부모 허락. 가입 화면에서 부모 동의를 실제로 받는지는 약관만으로 확인 불가.
3. **미성년 결제는 앱스토어에 맡긴다.** Duolingo·Babbel·Busuu·Praktika 모두 앱 구매의 결제·환불을 Apple·Google 규칙에 넘긴다. Apple은 18세 미만 자녀 구매를 부모 승인(Ask to Buy)으로 막는다. 약관에 미성년 결제 조항을 따로 둔 곳은 없다.
4. **AI 대화·음성 기능이 들어가면 더 보수적으로 바뀐다.** Babbel은 AI 기능만 18세 미만 부모 허락, Speak·Praktika(AI 대화가 핵심)는 약관상 18세 미만 원칙 금지.
5. **나라별 나이를 따로 둔다.** Duolingo는 "해당 국가 디지털 동의 연령", Speak는 한국·일본 14세.

## 회사별 요약
| 앱 | 13세 미만 | 13~17세 | 결제 | AI·음성 |
|---|---|---|---|---|
| Duolingo | 아동 모드로 허용 | 16세 미만 추적·맞춤광고 끔 | 스토어 구매는 스토어가 처리 | AI 캐릭터 음성 통화 있음 |
| Babbel | 금지 | 일반 이용 제한 없음, 그룹 수업 16+ | 스토어 규칙 | AI 기능은 18세 미만 부모 허락 |
| Busuu | 대상 아님 | 부모가 약관 동의 | 스토어 규칙 우선 | AI 입력을 학습에 사용 |
| Speak | 금지(한국·일본 14세) | 부모 감독 시만 | 일반 조항 | 음성을 AI 학습에 사용 |
| Praktika | 약관상 18세 미만 금지 | 도움말은 13+로 안내(불일치) | 스토어 처리 | AI 아바타 대화 |

## 웹 결제(Paddle)에 주는 뜻
- Paddle 약관에는 나이·미성년 조항이 없다. 스토어의 Ask to Buy 같은 부모 승인 장치가 웹 결제에는 없다.
- 그래서 웹앱이 13~17세를 받으면 부모 동의·결제 한도·취소 처리를 직접 만들어야 한다. 근거 법률은 `../ai-companion-app-legal-issues/report.md`.

## 한계
- 약관 문구만 봤다. 실제 가입 화면의 나이 확인 방식은 보지 않았다.
- Character.AI 약관 본문, Babbel·Busuu 개인정보처리방침, Paddle 허용 사용 정책은 읽지 못했다.

## 나이를 언제 묻나, 16세로 낮추면 (2026-12-04 추가)
- Duolingo: 첫 레슨을 끝낸 뒤 "프로필 만들기"를 권한다([Mobbin 흐름](https://mobbin.com/explore/flows/3a5e8505-eadc-40a8-87d3-0590af6a1c54), [Appcues](https://goodux.appcues.com/blog/duolingo-user-onboarding)). 나이는 가입 묶음(나이·이름·이메일·비밀번호)에서 묻는다([UI Sources](https://www.uisources.com/interaction/8-duolingo-login-create-profile)). 확인 장치는 없다([Internet Matters](https://www.internetmatters.org/advice/apps-and-platforms/skills-building/duolingo)). 공식 문서로 순서를 확인하지는 못했다.
- 이탈리아 Garante의 Replika 과징금 사유 하나가 "가입·이용 단계에서 연령 확인 없음"이었다(`../ai-companion-app-legal-issues/report.md`). AI 대화가 나이 확인보다 먼저 오면 같은 지적을 받을 수 있다 [추론].
- GDPR 제8조: 정보 처리 동의 나이는 기본 16세, 나라별로 13세까지 낮출 수 있다([gdpr.eu 제8조](https://gdpr.eu/?p=5176), [FRA](https://fra.europa.eu/en/publication/2017/mapping-minimum-age-requirements-concerning-rights-child-eu/consent-use-data-children)). 한국은 만 14세.
- 그래서 16세 하한은 EU 정보 동의 문제는 풀지만, 웹 결제의 부모 승인(Paddle에 없음)과 미국 주법의 미성년 AI 대화 의무(CA SB 243, NY S9051-B)는 그대로 남는다 [추론].
