# AI 연인 앱, 연령 확인이 생사를 가른다

결론부터 말하면, 이성 캐릭터와 데이트하듯 대화하는 AI 연애·컴패니언 앱은 한국 1인 창업자도 만들어 한국·미국·EU·영국·일본에 서비스할 수 있습니다. 조사 범위 안에서 **성인 대상 AI 연애 챗봇 자체를 금지하는 법은 어느 나라에서도 확인되지 않았습니다.** 다만 2026년 하반기를 지나면서 시장 규칙이 굳어졌습니다. 성인만 받고, AI임을 계속 알리고, 자살·자해 위기에 개입하는 서비스만 남는 구조입니다. 시장은 한국 스캐터랩의 **제타**(2026년 상반기 연애/NSFW 모바일 매출 세계 1위, Appfigures 추정)와 뤼튼의 **크랙**, 미국의 Character.AI·Replika·Nomi·Kindroid, 중국 MiniMax의 Talkie가 이끌어 왔습니다. 그런데 Character.AI는 10대 사망 소송을 합의한 뒤 **2026-10-12 파산보호를 신청**했고, 제타는 **2026-11-07부터 애플 앱스토어 신규 다운로드가 막혔습니다.** 금지선은 세 가지로 분명합니다. 첫째, 미성년자로 인식되는 캐릭터와의 성적 표현입니다(한국 아청법, 2026-06 헌재 합헌 결정). 둘째, 미성년 이용자와의 로맨틱·성적 상호작용입니다(미국 다수 주법). 셋째, 실존 인물의 이름·얼굴·음성을 무단으로 쓰거나 성적으로 합성하는 것입니다(부정경쟁방지법, 성폭력처벌법). 반드시 갖춰야 할 것은 AI 고지(한국 AI 기본법 제31조, EU AI Act 제50조, 뉴욕·캘리포니아법), 위기 대응 프로토콜(뉴욕·캘리포니아 등), 실효성 있는 연령 확인(방미심위 요청, 애플 18+ 등급 의무, 이탈리아의 Replika 과징금), 대화 데이터 이용에 대한 별도 동의(이루다 처분)입니다. 실제 제재는 거의 전부 **"미성년자 + 성적 대화"** 조합에서 나왔고, 벌금보다 **앱스토어 퇴출이 더 빠르고 더 치명적**이었습니다.

> **이 문서는 공개 자료를 정리한 리서치이며 법률 자문이 아닙니다.** 법령 조문·시행일 상당수는 언론·로펌·트래커 같은 2차 출처에 기댄 것이고, 출시 전에는 한국과 각 진출국 변호사의 검토가 필요합니다. 기준일은 2026-12-02입니다.
>
> **표기 규칙.** 법적 지위는 〔시행 법률〕(현재 효력 있음), 〔제정·시행 전〕(통과됐지만 아직 시행 전), 〔법안〕(국회·의회 계류), 〔비구속 지침〕(가이드라인·행정 요청), 〔진행 중〕(결론 안 난 조사·심의·소송), 〔확정 처분·합의〕, 〔플랫폼 정책〕으로 나눕니다. 검증 수준은 **[1차]**(규제기관·법원·법령 원문·공식 발표), **[2차]**(주요 언론·로펌 분석), **[약함]**(트래커·블로그·검색 요약·단일 출처), **[회사발표]**, **[제3자추정]**(Appfigures 등 분석사 추정)으로 표시합니다.

## 제타와 Character.AI가 보여준 시장: 매출 1위도 하룻밤에 흔들린다

이 시장의 돈은 연애 시뮬레이션 단일 앱보다 **창작자가 캐릭터와 플롯을 만드는 UGC 플랫폼**에 몰립니다. 그리고 2026년 하반기에 시장 전체가 재편됐습니다. 그나마 믿을 만한 실측 지표는 Appfigures가 집계한 모바일 앱스토어 총매출입니다. 2026년 상반기 연애/NSFW 컴패니언 앱 214개의 소비자 지출은 **1억 6,280만 달러**, 일반(PG) 컴패니언 앱은 1억 6,480만 달러였습니다. 이 수치는 수수료 차감 전 금액이고 웹 전용 서비스는 빠져 있습니다 ([Decrypt](https://decrypt.co/373395)) [제3자추정]. 상위 집중도도 극단적입니다. 2025년 상반기에는 상위 10% 앱이 매출의 89%를 가져갔습니다 ([딜사이트](https://dealsite.co.kr/articles/172430)) [제3자추정]. 수백억 달러로 잡힌 "AI 컴패니언 시장 전망"은 기업용·하드웨어까지 넣은 광의의 추정이라 앱 사업 판단에는 맞지 않습니다.

| 서비스 (운영사) | 규모·수익모델 | 연령 정책·주요 사건 | 검증 |
|---|---|---|---|
| **제타** (스캐터랩, 한국) | 2025년 매출 267억 원, 2026년 상반기 709억 원 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111809405088732)). 2026년 상반기 연애/NSFW 모바일 매출 세계 1위, 3,300만 달러 ([Decrypt](https://decrypt.co/373395)). 가입자 600만, MAU 140만 ([딜사이트](https://dealsite.co.kr/articles/172430)). 광고 + 구독 + 추가 기능 과금 | 2025-08 성인 '언리밋 모드' 도입. 부모 명의 문자인증으로 미성년자도 통과할 수 있다는 지적 ([YTN](https://www.ytn.co.kr/_ln/0102_202510102017243705)). 2026-11-07 iOS 신규 다운로드 중단 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261111171900)) | 매출 [회사발표], Appfigures [제3자추정], 사건 [2차] |
| **크랙** (뤼튼테크놀로지스, 한국) | 2025년 말 ARR 7,000만 달러(약 1,000억 원) ([머니투데이](https://www.mt.co.kr/tech/2026/08/21/2026081709444987700)). 유료 재화, 창작자 수익배분 | PASS 인증으로 연령별 콘텐츠 구분, iOS 등급을 15+에서 18+로 상향 예정 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261117154347)) | [회사발표] |
| **Character.AI** (Character Technologies, 미국) | c.ai+ 월 9.99달러. 2025년 매출 5,000만 달러 추정 ([Business of Apps](https://www.businessofapps.com/data/character-ai-statistics/)) | 2025-11-25부터 18세 미만 자유 대화 중단 ([Fortune](https://fortune.com/2025/10/29/character-ai-ban-children-teens-chatbots-regulatory-pressure-age-verification-online-harms)). 2026-10-12 Chapter 11 신청 ([Bloomberg Law](https://news.bloomberglaw.com/bankruptcy-law/character-ai-files-for-chapter-11-bankruptcy-in-delaware)) | 매출 [제3자추정], 사건 [2차] |
| **Replika** (Luka Inc., 미국) | 매출 추정치 편차 큼(신뢰 출처 없음) | 이탈리아 처리 제한(2023), 과징금 €500만(2025) ([EDPB](https://www.edpb.europa.eu/news/ai-the-italian-supervisory-authority-fines-company-behind-chatbot-replika_ga)) | 제재 [1차] |
| **Talkie** (MiniMax, 중국) | MiniMax 2024년 예상 매출 약 7,000만 달러, 주로 Talkie 광고·인앱결제 (FT 인용, [SCMP](https://www.scmp.com/tech/tech-trends/article/3291715/chinese-owned-characterai-rival-vanishes-us-app-store)) | 애플 앱스토어 퇴출 보도 두 건이 있음(아래 퇴출 절에서 따로 제시) | [2차] |
| **Chai** (Chai Research) | 연 매출 7,000만 달러 주장 ([aicompanionlibrary](https://aicompanionlibrary.com/guides/ai-companion-statistics-2026/)) | 2026-10 iOS에서 사라짐, 사유 미공개 ([yumina](https://yumina.io/blog/ai-chat-apps-removed-from-app-store)) | [회사발표]/[약함] |
| **Grok 컴패니언 'Ani'** (xAI) | 앱 내 기능 | 2025-07 출시 당시 iOS 12+ 등급 논란 ([9to5Mac](https://9to5mac.com/2025/07/16/grok-may-be-breaking-app-store-rules-with-sexualized-ai-chatbots-and-thats-not-the-only-problem/)). 2026-07 종료 발표 보도 ([roborhythms](https://www.roborhythms.com/grok-companions-discontinued/)) | 출시 [2차], 종료 [약함] |
| **Nomi / Kindroid** | 월 15.99달러 / 13.99달러 ([aicompanionguides](https://aicompanionguides.com/blog/ai-companion-market-late-2026/)) | 별도 제재 보도 없음 | [약함] |
| **Candy.ai, Janitor AI 등 웹 전용** | Appfigures 집계에서 빠짐 ([Decrypt](https://decrypt.co/373395)) | 신뢰할 만한 매출 수치 없음 | [약함] |

국내에는 이 밖에도 네이버웹툰 '캐릭터챗', 워프스페이스 '케이브덕'(누적 가입자 100만, 해외 비중 67%)이 있습니다 ([서울경제](https://www.sedaily.com/article/20058087)). 일레븐 '베이비챗'은 2026년 11월 기준 12+ 등급으로 양대 스토어에 올라 있었습니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111809405088732)). 러비더비의 운영사·규모·연령 정책은 신뢰할 만한 출처가 없습니다. 이용 행태를 보면 이 시장이 왜 규제의 표적이 되는지 알 수 있습니다. 제타 이용자의 1인당 월평균 이용시간은 2025년 3월 **38.6시간**으로, 모바일 게임 평균(32시간)보다 깁니다 ([서울경제](https://www.sedaily.com/article/20058087)) [회사발표]. 2026년 8월 머니투데이 르포는 **만 14세 계정으로 19금 대화와 노출 이미지가 생성됐고, 제타·크랙이 12세 이용가로 유통되고 있었다**고 보도했습니다 ([머니투데이](https://www.mt.co.kr/tech/2026/08/20/2026082015052442552)) [2차]. 높은 몰입도, 미성년 이용자, 성적 대화가 겹친 지점이 곧 이후 모든 규제 압박의 출발점이 됐습니다.

## 한국에서는 AI 고지, 청소년 차단, 대화 데이터 동의가 첫 관문입니다

한국은 AI 연애 챗봇을 직접 겨냥한 법은 아직 없습니다. 그 대신 일반법 여러 개와 진행 중인 행정 절차가 겹쳐서 같은 방향을 가리킵니다. 성인인증으로 청소년을 막고, AI임을 알리고, 대화 데이터는 따로 동의를 받으라는 것입니다.

### AI 기본법: 의무는 이미 생겼고, 과태료는 계도기간이라 아직 유예 중입니다

**〔시행 법률〕 AI 기본법**(인공지능 발전과 신뢰 기반 조성 등에 관한 기본법)은 2024년 12월 국회를 통과했고 **2026-01-22 전면 시행**됐습니다 ([뉴시스](https://www.newsis.com/view/NISX20241226_0003011314); [tableflip](https://tableflip.kr/research/ai-basic-law-transparency-obligation-2026-07)) [2차]. 연애 챗봇의 대화도 '생성형 AI 결과물'이므로 **제31조 투명성 의무**를 받습니다. 하나는 서비스 전에 AI 기반임을 알리는 사전 고지(제1항)이고, 다른 하나는 생성물 표시(제2항)입니다. 실제와 구분하기 어려운 딥페이크형 결과물은 이용자가 명확히 알아볼 수 있게 표시해야 하며, 비가시적 워터마크만으로는 부족합니다(제3항) ([tableflip](https://tableflip.kr/research/ai-basic-law-transparency-obligation-2026-07)) [약함·법률 블로그]. 과태료 상한은 3,000만 원입니다. 시행령 별표상 **사전 고지 미이행은 1차 500만 원, 2차 1,000만 원, 3차 이상 1,500만 원**으로 조사 없이 바로 부과될 수 있습니다. 반면 생성물 표시 위반은 사실조사, 시정명령, 불이행 시 과태료 순서를 밟습니다. 중소·벤처기업은 1/2 범위에서 감경받을 수 있습니다 ([datalaw.kr](https://datalaw.kr/posts/ai-basic-law-grace-period-penalty/)) [약함·법률 블로그, 시행령 원문 미대조].

중요한 단서가 하나 있습니다. 과기정통부는 사실조사와 과태료에 **최소 1년 이상의 계도기간**을 운영한다고 밝혔습니다 ([서울경제](https://www.sedaily.com/article/14142331)) [2차]. 이것은 법률상 유예가 아니라 행정 방침입니다. 의무 자체와 민사책임은 그대로 남습니다. 종료일(2027-01-22 무렵으로 추정)과 연장 여부는 확정 공지가 확인되지 않았습니다 ([대륜](https://www.daeryunlaw-comp.com/insights/246)) [약함]. 연애 챗봇은 법이 열거한 '고영향 AI' 영역(의료·대출심사·채용 등)에 들지 않는다는 해설이 일반적입니다. 국내대리인 지정 의무(제36조)는 대형 **해외** 사업자에게 적용되므로 국내 1인 창업자와는 관계가 없습니다 ([법무법인 신김](https://www.shinkim.com/kor/media/newsletter/pdf/3114)) [2차]. 시행령 시행일은 출처마다 다르게 적혀 있습니다 ([datalaw.kr](https://datalaw.kr/posts/ai-basic-law-business-duties/)) [약함].

### 청소년 보호: 방미심위의 유해매체물 사전통지가 가장 큰 변수입니다

**〔진행 중〕 방송미디어통신심의위원회(방미심위)**는 2026년 11월 스캐터랩(제타), 뤼튼(크랙) 등 여러 AI 채팅 사업자에게 **청소년유해매체물 지정 사전통지**를 보냈습니다. 의견을 받은 뒤 일괄 심의에 올릴 예정이며, 최종 지정 여부는 아직 정해지지 않았습니다 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261117154347)) [2차]. 의견 접수 마감은 11/18이었습니다. 지정되면 유해 표시, 연령 확인, 청소년 접근 제한 의무가 생깁니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111809405088732)) [2차]. 선례도 있습니다. 2020년 여가부가 보호조치 없는 랜덤채팅앱을 유해매체물로 지정했고, 2021년 2월까지 408개 중 154개가 운영을 중단했습니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111809405088732)). 이보다 앞선 2026년 10월, 방미심위는 사업자 15곳과 협력회의를 열고 **〔비구속 지침〕** 세 가지를 요청했습니다. 성인용과 일반 콘텐츠의 명확한 구분, **나이 입력이 아닌 휴대폰 본인인증**, 입력·출력 단계의 유해정보 탐지 강화입니다 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261117154347)) [2차]. 법적 강제력은 없지만 신규 사업자도 같은 잣대로 평가받을 가능성이 높습니다. 업계 선두 두 곳의 자율조치(청소년 하루 3시간, 월 결제 10만 원 한도, 자해 감지 시 상담기관 안내, AI임을 상시 표시)도 사실상의 기준선이 됐습니다 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261012104704)) [2차].

가장 무거운 형사 리스크는 **아청법**입니다. 대법원 2014도4503 판결은 가상의 표현물이라도 외모, 신체 발육, 말투, 복장, 상황 설정을 종합해 **"명백히" 아동·청소년으로 인식되면** 아청법상 음란물(현행 성착취물)이 될 수 있다는 기준을 세웠습니다 ([법제처 판례](https://law.go.kr/LSW/precInfoP.do?precSeq=175474)) [1차]. 2019년 대법원은 교복 입은 등장인물의 성행위 애니메이션에 이 기준을 적용했습니다 ([뉴스핌](https://newspim.com/news/view/20190530000624)) [2차]. 그리고 **〔시행 법률·헌재 확인〕 2026-06-28 헌법재판소는 가상 아동·청소년 성착취물의 영리 목적 배포·소지 처벌 조항(아청법 제11조 제2항·제5항)을 전원일치로 합헌 결정**했습니다 ([경향신문](https://www.khan.co.kr/article/202606291341001)) [2차]. 기존 판례는 주로 영상과 이미지를 다뤘기 때문에, **텍스트로만 된 성적 대화에 아청법이 어디까지 적용되는지는 확인된 판례가 없습니다.** 그래도 '고등학생' 설정, 교복·학교 배경의 성적 대화는 피하는 것이 맞습니다. 여기에 더해 **〔법안〕** 실존하지 않는 AI 가상 인물의 성적 표현물까지 7년 이하 징역으로 처벌하는 성폭력처벌법 제14조의4 신설안이 발의돼 논란 중입니다 ([주간경향](https://weekly.khan.co.kr/article/202607291745001)) [2차].

### 개인정보: 이루다 처분은 지금도 기준 선례입니다

**〔확정 처분〕 2021-04-28 개인정보보호위원회는 스캐터랩에 과징금 5,550만 원과 과태료 4,780만 원, 합계 1억 330만 원을 부과**했습니다 ([정책브리핑](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156449232)) [1차]. 위반은 8건이었고, 그중 연애 챗봇 창업자에게 직접 관련된 것은 세 가지입니다. 첫째, '연애의 과학'·'텍스트앳'에서 모은 카카오톡 대화를 이루다 학습·운영에 쓴 **목적 외 이용**입니다. 기존 처리방침의 '신규 서비스 개발' 문구만으로는 동의로 인정되지 않았습니다. 둘째, 성생활 정보 같은 **민감정보를 별도 동의 없이 처리**한 것입니다. 셋째, **만 14세 미만 아동 정보를 법정대리인 동의 없이 수집**한 것입니다 ([정책브리핑](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156449232)). 약 60만 명의 대화 문장 94억여 건이 식별정보 삭제 없이 쓰였습니다 ([서울신문](https://seoul.co.kr/news/society/2021/04/29/20210429009032)) [2차]. 이후 개인정보위는 **〔비구속 지침〕 '생성형 AI 개발·활용을 위한 개인정보 처리 안내서'(2025-08-06)**를 냈습니다. 목적 설정, 전략 수립, 학습·개발, 시스템 적용·관리의 4단계별 기준을 제시하는 문서입니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2025080611120338544)) [2차]. 연애 대화 로그에는 성생활, 성적 지향, 정신건강 정보가 섞이기 쉽습니다. 그래서 서비스 제공 동의와 학습 이용 동의를 분리하고 민감정보 동의를 따로 받는 설계가 출발점입니다. 해외 LLM API로 대화를 보낼 때의 국외 이전 고지, 2023년 개정 이후 과징금 상한 구조는 이번 조사에서 1차 출처로 확인하지 못했으므로 변호사 검토 대상입니다.

### 실존 인물, 결제, 사업자 신고

실존 인물 페르소나는 두 갈래로 막혀 있습니다. **〔시행 법률〕 부정경쟁방지법 제2조 제1호 (타)목**은 널리 알려진 사람의 성명·초상·음성을 무단으로 영업에 쓰는 행위를 부정경쟁행위로 정합니다. 민사상 금지·손해배상과 행정 시정권고 대상이고 형사처벌은 없습니다 ([법률신문](https://www.lawtimes.co.kr/news/articleView.html?idxno=229725)) [2차]. 시행일은 2022-04-20과 2022-06-08로 출처마다 달라 부칙 확인이 필요합니다 ([법률신문](https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=174433); [법무법인 신김](https://www.shinkim.com/kor/media/newsletter/1667)). 더 무거운 쪽은 **〔시행 법률〕 성폭력처벌법 제14조의2**입니다. 2024-10-16 개정 시행으로 실존 인물의 허위 성적 영상물 편집·반포는 **7년 이하 징역**, 소지·구입·저장·시청도 **3년 이하 징역 또는 3,000만 원 이하 벌금**으로 처벌됩니다 ([법무부](https://www.moj.go.kr/bbs/moj/159/588549/artclView.do)) [1차]. 이름을 쓰지 않고 외모·음성만 '닮은' 캐릭터가 어디까지 문제되는지는 판례가 확인되지 않았습니다.

결제 쪽에서는 **〔시행 법률〕 2025-02-14 시행 개정 전자상거래법**이 다크패턴 6개 유형을 규제합니다. 구독 앱에 직접 걸리는 것은 무료에서 유료로 전환하거나 가격을 올릴 때 별도 동의를 받도록 한 '숨은 갱신' 규정과 '취소·탈퇴 방해' 금지입니다 ([뉴시스](https://www.newsis.com/view/NISX20250213_0003063585)) [2차]. 공정위는 2025-10-15 구독 플랫폼 4곳에 시정명령과 과태료를 부과했습니다 ([아이뉴스24](https://www.inews24.com/view/1976352)) [2차]. 게임산업법의 확률형 아이템 표시 의무(2024-03-22 시행)는 '게임물'에만 적용됩니다 ([정책브리핑](https://www.korea.kr/news/policyNewsView.do?newsId=148922651)). 그래서 랜덤 선물이나 뽑기를 넣은 비게임 챗봇에 바로 적용되는지는 불확실합니다. 다만 공정위는 확률 허위 표시를 전자상거래법으로 제재한 전례가 있습니다 ([로톡](https://www.lawtalk.co.kr/posts/124456)) [2차]. 크랙의 지스타 확률형 이벤트는 연령 제한 없이 시작됐다가 사행성 민원으로 2일 19시간 만에 끝났습니다 ([MTN](https://news.mtn.co.kr/article/2026111914135791885)). 사업자 신고는 유료 결제를 받으면 통신판매업 신고 대상이고, 자본금 1억 원 이하면 부가통신사업 신고가 면제된다는 안내가 일반적입니다 ([세무사 상담](https://www.findsemusa.com/service/consult/consultView.do?qidx=22572)) [약함·비공식].

### 국회 계류 법안과 비구속 지침

자살·자해 위기 대응을 AI 챗봇에 **법적으로 의무화한 현행 조항은 확인되지 않았습니다.** 지금 있는 것은 **〔비구속 지침〕 방통위 '생성형 AI 서비스 이용자 보호 가이드라인'(2025-02-28)**입니다. 부적절한 콘텐츠 생성 방지, 입력·산출물 윤리 기준 관리, 청소년 유해 콘텐츠 방지 노력을 권고하는 자율규제 문서입니다 ([정책브리핑](https://m.korea.kr/news/policyNewsView.do?newsId=148927330)) [1차]. 그러나 **〔법안〕** 여러 건이 같은 방향으로 계류 중입니다. 정춘생 의원안(2026-01-22, AI 기본법 개정)은 청소년 대상 AI 사업자에게 자살·자해 예방, 과의존 방지, 선정적 내용 차단 조치를 의무화합니다 ([한국교육신문](https://www.hangyo.com/news/article.html?no=106427)). 조인철 의원 '우리 아이 AI 안심 패키지법'(2026-06-22, 의안 제2219406호 등)은 대화형 AI에 연령·본인 확인, 법정대리인 동의, 이용시간 제한, 보호자 대화기록 제공, 위험 신고체계를 의무화합니다 ([국민참여입법센터](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219406/detailRP)) [1차]. 이주영 의원안(2026-11)도 있습니다 ([뉴스1](https://www.news1.kr/amp/it-science/internet-platform/6206859)) [2차]. 2026년 8월 기준 AI 기본법 개정안은 19건이 계류 중이었습니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026080410535093205)). 정부는 취지에는 공감하지만 신중한 입장입니다. 압력의 근거도 쌓이고 있습니다. 초록우산 조사에서 아동·청소년의 **94.4%**가 생성형 AI 챗봇을 썼고, 자해·자살 관련 질문을 한 청소년의 **52%**가 구체적인 답을 받았습니다 ([파이낸셜뉴스](https://www.fnnews.com/news/202611091909495814)) [2차]. 스캐터랩 대표는 2025년과 2026년 국정감사에 연달아 증인으로 채택됐습니다 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261012104704)).

## 미국은 주 법 15개와 사적 소송권으로 압박합니다

미국에는 연방 차원의 AI 컴패니언 법이 아직 없습니다. 대신 주 법이 빠르게 늘고 있고, 일부 주는 이용자가 직접 소송을 낼 수 있게 했습니다. 1인 창업자에게는 이 사적 소송권이 가장 현실적인 위험입니다.

**〔시행 법률〕 캘리포니아 SB 243**은 2025-10-13 서명됐고 **2026-01-01부터 시행** 중입니다. 운영자 소재지와 관계없이 캘리포니아 이용자에게 컴패니언 챗봇을 제공하면 적용됩니다 ([Morrison Foerster](https://www.mofo.com/resources/insights/251120-new-york-and-california-enact-landmark-ai)) [2차]. 핵심 의무는 다섯 가지입니다. 사람으로 오인될 수 있으면 AI임을 분명히 알릴 것. 접속 화면에 "일부 미성년자에게 적합하지 않을 수 있다"는 문구를 표시할 것. **자살·자해 대응 프로토콜이 없으면 서비스를 제공할 수 없고**, 위기상담으로 안내하며, 프로토콜을 웹사이트에 공개할 것. 미성년자임을 아는 이용자에게는 **최소 3시간마다** 휴식 권고와 AI 고지를 띄우고 성적으로 노골적인 콘텐츠를 막을 것. 2027-07-01부터 자살예방국(Office of Suicide Prevention)에 연례 보고를 할 것 ([Hintze Law](https://hintzelaw.com/blog/2025/10/17/california-passes-law-on-ai-companion-chatbot-safety)) [2차·원문 미대조]. 위반으로 피해를 입은 사람은 **"실손해 또는 위반 1건당 1,000달러 중 큰 금액"과 변호사 비용**을 청구할 수 있습니다 ([National Law Review](https://natlawreview.com/article/when-ai-feels-human-californias-sb-243-opens-door-private-lawsuits)) [2차]. '1건'이 메시지 단위인지 이용자 단위인지는 정해지지 않았고, 이 해석에 따라 집단소송 규모가 크게 달라집니다. 2026년 후속 개정(SB 1119, SB 867, "Adam's Law")이 있었다는 단일 출처 주장도 있지만 확인되지 않았습니다 ([AI Compliance Atlas](https://aicomplianceatlas.com/law/california-sb-243)) [약함].

**〔시행 법률〕 뉴욕 일반사업법 Article 47**은 2025-11-05 시행된 미국 최초의 AI 컴패니언 규제법입니다 ([NY Senate](https://www.nysenate.gov/legislation/laws/GBS/A47)) [1차]. 캘리포니아보다 한 단계 더 나가서 **나이와 관계없이 모든 이용자**에게 세션 시작 시와 3시간 연속 사용마다 AI 고지를 해야 합니다. 위기 탐지·안내 프로토콜도 필수입니다. 집행은 주 법무장관이 맡고 **1일당 최대 1만 5,000달러** 민사벌금을 부과할 수 있습니다. 사적 소송권은 없습니다 ([MoFo](https://www.mofo.com/resources/insights/251120-new-york-and-california-enact-landmark-ai)) [2차]. "성인 전용이면 반복 고지가 필요 없다"는 가정이 통하지 않는다는 뜻입니다. 주지사는 2025-11-10 컴패니언 기업들에 이 요건이 시행 중이라는 서한을 보냈습니다 ([NY Governor](https://www.governor.ny.gov/news/governor-hochul-pens-letter-ai-companion-companies-notifying-them-safeguard-requirements-are)) [1차]. **〔제정·시행 전〕 후속 법 S9051-B(Article 48)**는 2026-10-28 서명돼 미성년자 대상 위험 기능을 금지합니다. 트래커들은 2027-01-01 시행, 위반당 2만 5,000달러라고 적었지만 1차 원문으로 확인하지 못했습니다 ([NY Senate 법안 PDF](https://legislation.nysenate.gov/pdf/bills/2025/S9051B); [ailawsbystate](https://www.ailawsbystate.com/tools/companion-chatbot-tracker)) [약함].

다른 주들도 비슷한 법을 만들고 있습니다. 2026-11 기준 **15개 주 19개 챗봇 특화 법이 제정됐고 그중 12개가 2027년 시행**이라는 집계가 있습니다 ([ailawsbystate](https://www.ailawsbystate.com/tools/companion-chatbot-tracker)) [약함]. 2026-06 기준으로는 12개 주라는 집계도 있습니다 ([multistate.ai](https://www.multistate.ai/updates/vol-105-state-ai-companion-chatbot-laws)) [약함]. 공통 요소는 AI 고지(대개 3시간 주기, 코네티컷·워싱턴은 미성년자 1시간), 위기 대응, 그리고 **미성년자에 대한 성적 콘텐츠·로맨틱 상호작용·정서적 의존 유도 금지**입니다. 코네티컷·로드아일랜드는 타인 위해까지, 조지아·워싱턴은 섭식장애 관련 자해까지 위기 대응 범위에 넣습니다 ([multistate.ai](https://www.multistate.ai/updates/vol-105-state-ai-companion-chatbot-laws)). 로펌 Orrick의 정리에 따르면 **〔제정·시행 전〕** 오리건 SB 1546(2027-01-01 시행, **사적 소송권, 위반당 1,000달러**), 워싱턴 HB 2225(2027-01-01 시행, 사적 소송권), 네브래스카 LB 525와 아이다호 SB 1297(2027-07-01 시행)이 있습니다. **〔시행 법률〕** 테네시 SB 1580(2026-07-01)은 AI가 면허 있는 정신건강 전문가인 척하는 것을 금지합니다 ([Orrick](https://www.orrick.com/en/Insights/2026/04/2026-State-Chatbot-Laws-Key-Provisions-and-Regulatory-Trends)) [2차]. 애리조나 HB 2311은 거부권으로 무산됐고, 하와이 SB 3001은 서명 여부가 확인되지 않았습니다. 한편 **〔시행 법률〕 앱스토어 연령확인법**(텍사스 SB 2420, 유타, 루이지애나)은 앱 마켓에 연령 신호 제공을 요구합니다. 텍사스 법은 연방지법 가처분을 제5순회항소법원이 정지시켜 시행 중이라는 정리가 있습니다 ([FPF](https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/); [Google Play Console Help](https://support.google.com/googleplay/android-developer/answer/16569691?hl=en)) [2차].

연방 쪽은 아직 조사와 법안 단계입니다. **〔진행 중〕 FTC는 2025-09-11 Alphabet, Character Technologies, Meta, OpenAI, Snap, xAI 등 7개사에 6(b) 특별보고 명령**을 내렸지만 결과 보고서는 확인되지 않았습니다 ([FTC](https://www.ftc.gov/news-events/news/press-releases/2025/09/ftc-launches-inquiry-ai-chatbots-acting-companions)) [1차]. **〔법안〕 GUARD Act(S. 3062)**는 2026-04-30 상원 법사위를 **22대 0**으로 통과했고 2026-11 기준 상원 본회의 일정에 올라 있습니다. 통과되면 미성년자 대상 AI 컴패니언 금지, 정부 신분증 등에 의한 연령 확인, 비인간 고지가 제정 후 180일 만에 연방 의무가 됩니다 ([IAPP](https://iapp.org/news/a/us-senate-judiciary-tees-up-ai-chatbot-companion-safety-debate); [K-12 Dive](https://www.k12dive.com/news/proposal-to-ban-ai-companions-for-minors-advances-in-senate/819239/)) [2차]. 13세 미만 아동 정보에 대한 COPPA 의무와 개정 규칙의 준수기한은 이번 조사에서 원문 확인을 하지 못했습니다.

## EU·영국·일본: 고지 의무는 이미 시작됐고, 성적 콘텐츠를 열면 연령 확인이 따라옵니다

**〔시행 법률〕 EU AI Act 제50조**(사람과 대화하는 AI임을 알릴 의무)는 Digital Omnibus 개정으로도 미뤄지지 않았고 **2026-08-02부터 적용 중**입니다. Omnibus는 고위험 AI 의무만 2027-12-02(Annex III)와 2028-08-02(Annex I)로 늦췄습니다 ([Gibson Dunn](https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/); [Jones Walker](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)) [2차]. 기계판독 표시(제50조 제2항)만 2026-08-02 이전 출시 시스템에 2026-12-02까지 유예가 주어졌습니다 ([Winston Taylor](https://www.winstontaylor.com/insights/ai-act-rules-on-high-risk-ai-delayed-as-ai-digital-omnibus-agreed)) [2차]. Omnibus의 관보 게재 여부는 확인이 필요합니다. 연애 앱 설계에 더 직접적인 조항은 **제5조 금지 관행**(2025-02-02 적용)입니다. 의도적 조작·기만으로 행동을 왜곡해 중대한 피해를 주는 AI(제5조 제1항 (a)), 연령·사회경제적 상황 등 취약성을 악용하는 AI(같은 항 (b))를 금지합니다. 위반 시 최대 **3,500만 유로 또는 전 세계 매출 7%**, 제50조 등 기타 의무 위반은 최대 1,500만 유로 또는 3%입니다 ([EUR-Lex](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)) [1차 출처이나 이번 조사에서 조문 재대조 안 함]. 외로움을 자극해 결제를 유도하거나 떠나려는 이용자를 감정적으로 붙잡는 대사가 제5조에 걸리는지는 해석 지침과 법률 검토가 필요합니다. 다만 위험 신호인 것은 분명합니다.

GDPR 집행은 이미 실례가 있습니다. **〔확정 처분〕 이탈리아 개인정보감독기구(Garante)는 2023년 2월 긴급조치로 Replika의 이탈리아 내 데이터 처리를 제한**했고 ([IAPP](https://iapp.org/news/a/italy-s-dpa-reaffirms-ban-on-replika-over-ai-and-children-s-privacy-concerns)) [2차], **2025-04-10 운영사 Luka Inc.에 과징금 500만 유로**를 부과했습니다. 사유는 세 가지였습니다. 2023-02-02까지 처리의 법적 근거를 특정하지 않았고, 미성년자를 배제한다면서 가입·이용 단계에서 **연령 확인을 전혀 하지 않았으며**, 이후 도입한 연령 확인도 여러 면에서 미흡했습니다. 위반 조항은 GDPR 제5조, 제6조, 제12·13조, 제24·25조이고, 생성형 AI 학습의 적법성은 별도 절차로 조사 중입니다 ([EDPB](https://www.edpb.europa.eu/news/ai-the-italian-supervisory-authority-fines-company-behind-chatbot-replika_ga)) [1차]. EU에 사업장이 없는 비EU 기업도 EU 이용자를 상대하면 GDPR이 적용된다는 대표 사례입니다. 캐릭터 공유나 공개 피드를 넣으면 DSA상 온라인 플랫폼 의무가 생길 수 있다는 점은 노트의 추론이며 집행 사례는 확인되지 않았습니다.

**영국 〔시행 법률〕 온라인안전법(OSA)**에 대해 Ofcom은 이런 입장입니다. 이용자와 챗봇 사이 대화만 하고, 인터넷을 검색하지 않고, **포르노 콘텐츠를 생성할 수 없는 독립형 챗봇은 OSA 범위 밖일 수 있다.** 반대로 포르노성 콘텐츠를 생성하거나 이용자끼리 연결되면 범위 안으로 들어오고, '매우 효과적인' 연령 확인 의무가 생깁니다 ([RPC](https://www.rpclegal.com/snapshots/technology-digital/spring-2026/ofcom-publishes-an-explainer-on-the-regulation-of-ai-chatbots-under-the-online-safety-act/)) [2차]. **〔종결〕 Ofcom은 2026-01-15 AI 컴패니언 사이트 Joi.com 운영사 Novi Ltd를 연령 확인 의무(OSA s.12, s.36) 위반 혐의로 조사**했습니다. Novi가 조사 중에 연령 확인을 도입하자 위반 판단 없이 종결했습니다 ([Ofcom](https://www.ofcom.org.uk/online-safety/protecting-children/investigation-into-novi-ltds-compliance-with-the-duty-to-prevent-children-from-encountering-pornographic-content-through-the-use-of-age-assurance)) [1차]. **〔진행 중〕** 2026-01-12에는 Grok의 성적 이미지 생성 문제로 X를 공식 조사했습니다 ([Ofcom](https://ofcom.org.uk/online-safety/illegal-and-harmful-content/ofcom-launches-investigation-into-x-over-grok-sexualised-imagery)) [1차]. 아동 안전조치를 하지 않은 챗봇 운영자를 최대 5년 형으로 처벌하는 상원 수정안은 입법 여부가 확인되지 않았습니다 ([Katten](https://quickreads.ext.katten.com/post/102megi/ofcoms-investigations-into-ai-platforms-the-online-safety-acts-framework)) [약함·법안 단계].

**일본**에는 AI 컴패니언을 직접 겨냥한 구속력 있는 법이 확인되지 않았습니다. **〔제정 법률·벌칙 없음〕 AI 추진법**(2025-05-28 국회 통과)은 노력·협력 의무만 정한 기본법입니다 ([FPF](https://fpf.org/blog/understanding-japans-ai-promotion-act/)) [2차]. 2025-12-19 정부가 공표한 **〔비구속 지침〕 AI 적정성 가이드라인**도 권고에 그칩니다 ([내각부 영문 가이드라인](https://www8.cao.go.jp/cstp/ai/ai_guideline/ai_gl_eng_20260116.pdf)) [1차]. 실무상 의무는 **개인정보보호법(APPI)**에서 나옵니다. 병력 같은 요배려 개인정보를 취득할 때는 본인 동의가 필요합니다 ([IBA](https://www.ibanet.org/japan-emerging-framework-ai-legislation-guidelines)) [2차]. 일본은 제타의 2026년 1분기 일본 매출이 전년 대비 691% 늘었을 만큼 한국 사업자에게 큰 시장입니다 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111809405088732)) [회사발표]. 그런데 특정상거래법 표기, 선불 포인트에 대한 자금결제법, AI 생성 미성년 성적 콘텐츠에 대한 일본 형사법 적용은 이번 조사에서 확인하지 못한 빈칸입니다.

플랫폼 정책은 법보다 먼저, 그리고 더 세게 작동합니다. **〔플랫폼 정책〕 애플은 2026-11-02 개발자 공지로 로맨틱·성적 콘텐츠로 상호작용하는 AI 컴패니언을 'Dating and Relationships' 항목에 넣어 지역 예외 없이 최소 18+ 등급**으로 정했습니다. 2026-11-16부터 등급 설문에 반영됐고 **2027-01-12까지 모든 앱이 신고**해야 합니다 ([TechRepublic](https://www.techrepublic.com/article/news-apple-app-store-dating-ai-companion-age-ratings/); [Gizmodo](https://gizmodo.com/apple-to-place-stricter-age-restrictions-on-dating-apps-and-some-ai-chatbots-2000834362)) [2차]. 애플은 Declared Age Range API를, 구글은 Play Age Signals API를 제공하지만, 구글 플레이에는 애플 같은 일괄 18+ 규칙이 확인되지 않았습니다 ([Google Play Console Help](https://support.google.com/googleplay/android-developer/answer/16569691?hl=en)) [1차]. 결제도 제약이 있습니다. **Stripe는 포르노·성인 콘텐츠, 성인 라이브챗, 그 기준에 해당하는 AI 생성 콘텐츠를 금지 업종으로 명시**합니다 ([Stripe Restricted Businesses](https://stripe.com/legal/restricted-businesses)) [1차]. 성적 롤플레이가 핵심인 웹 서비스는 Stripe로 결제를 받기 어렵다는 뜻입니다. 'AI 컴패니언' 자체를 금지하는 문구는 없습니다.

## 실제 제재는 '미성년자 + 성적 대화'에서 터졌고, 퇴출이 벌금보다 빨랐습니다

아래 표는 실제로 일어난 처벌·소송·퇴출을 상태별로 정리한 것입니다. 노트에 있는 사례 가운데 출처 URL이 있는 것만 넣었습니다.

| 시점 | 대상 | 내용 | 상태 | 검증 |
|---|---|---|---|---|
| 2021-04-28 | 이루다 (스캐터랩) | 개인정보위 과징금·과태료 1억 330만 원 ([정책브리핑](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156449232)) | 확정 처분 | [1차] |
| 2023-02 | Replika | 이탈리아 Garante 처리 제한 명령 ([IAPP](https://iapp.org/news/a/italy-s-dpa-reaffirms-ban-on-replika-over-ai-and-children-s-privacy-concerns)). 같은 시기 에로틱 롤플레이 제거, 이용자 반발 끝에 일부 복구 ([Globe and Mail/Reuters](https://www.theglobeandmail.com/amp/business/international-business/article-ai-chatbot-company-replika-brings-back-erotic-roleplay-for-some-users/)) | 확정 처분 | [2차] |
| 2024-10 보도 | Muah.ai | 해킹으로 이메일 190만 개와 프롬프트 유출. 아동 성학대 롤플레이 시도 다수 노출 ([404 Media](https://404media.co/hacked-ai-girlfriend-data-shows-prompts-describing-child-sexual-abuse-2); [Have I Been Pwned](https://haveibeenpwned.com/Breach/Muah)) | 사고 | [2차] |
| 2024-12 | Character.AI 등 15개사 | 텍사스 법무장관 조사(SCOPE Act 등) ([Texas AG](https://alt-dev.texasattorneygeneral.gov/news/releases/attorney-general-ken-paxton-launches-investigations-characterai-reddit-instagram-discord-and-other)) | 진행 중 | [1차] |
| 2025-04-10 | Replika (Luka) | GDPR 과징금 500만 유로 ([EDPB](https://www.edpb.europa.eu/news/ai-the-italian-supervisory-authority-fines-company-behind-chatbot-replika_ga)) | 확정 처분 | [1차] |
| 2025-08 | OpenAI | Raine 유족 소송(wrongful death·제조물책임). 성인 사망 관련 소송도 추가 ([TechCrunch](https://techcrunch.com/2025/11/26/openai-claims-teen-circumvented-safety-features-before-suicide-that-chatgpt-helped-plan)) | 진행 중 | [2차] |
| 2026-01-07 | Character.AI·Google | Garcia 사건 등 유족 소송 5건 원칙 합의. 금액 비공개, 책임 불인정 ([Euronews](https://euronews.com/next/2026/01/08/google-and-chatbot-start-up-characterai-to-settle-lawsuits-over-teen-suicides); [Bloomberg Law](https://news.bloomberglaw.com/litigation/character-ai-google-agree-to-settle-teen-chatbot-harm-lawsuits)) | 합의(최종 승인 미확인) | [2차] |
| 2026-01 | Character.AI | 켄터키 법무장관 제소, 주 단위 최초 ([Wisner Baum](https://www.wisnerbaum.com/ai-chatbot-lawsuit/character-ai-lawsuit/)) | 진행 중 | [약함] |
| 2026-01-15 | Joi.com (Novi) | Ofcom 연령 확인 조사 → 연령 확인 도입 후 종결 ([Ofcom](https://www.ofcom.org.uk/online-safety/protecting-children/investigation-into-novi-ltds-compliance-with-the-duty-to-prevent-children-from-encountering-pornographic-content-through-the-use-of-age-assurance)) | 종결 | [1차] |
| 2026-10-12 | Character.AI | Chapter 11 신청. 법원이 소비자 개인정보 옴부즈맨 선임 ([Crowell & Moring](https://www.crowell.com/en/insights/client-alerts/ambiguous-privacy-policy-compels-judge-to-appoint-privacy-ombudsman-in-characterai-bankruptcy)) | 진행 중 | [2차] |
| 2026-10~11 | PolyBuzz, Chai 등 | 미국 등 iOS 스토어에서 조회 불가, 사유 미공개 ([CompanionHunt](https://companionhunt.com/news/polybuzz-app-store/)). 11개 플랫폼 중 7개가 미국 앱스토어에서 사라졌다는 비공식 감사도 있음 ([DEV Community](https://dev.to/oubastudio/auditing-the-late-2026-ios-app-store-ai-companion-sweep-via-apples-itunes-search-api-nov-28-data-44pi)) | 플랫폼 조치 | [약함] |
| 2026-11-07 | 제타 | 애플 앱스토어 신규 다운로드 중단. 기존 이용자 유지, 구체적 사유 통보 없음 ([디지털데일리](https://www.ddaily.co.kr/page/view/2026111022455458323)) | 플랫폼 조치 | [2차] |
| 2026-11 | 제타·크랙 등 | 방미심위 청소년유해매체물 지정 사전통지 ([ZDNet Korea](https://zdnet.co.kr/view/?no=20261117154347)) | 진행 중 | [2차] |

**Talkie의 애플 앱스토어 퇴출 시점은 노트 사이에서 엇갈립니다. 두 기록을 합치지 않고 따로 제시합니다.**

**기록 A (2024년 12월, 미국 스토어):** SCMP는 MiniMax의 Talkie가 **미국 애플 앱스토어에서 "기술적 이유"로 사라졌고 구글 플레이에는 남아 있다**고 보도했습니다. 같은 보도는 Linky AI도 미국 앱스토어에서 사라졌다고 전했습니다 ([SCMP](https://www.scmp.com/tech/tech-trends/article/3291715/chinese-owned-characterai-rival-vanishes-us-app-store)) [2차]. 한 노트는 이 보도를 2024년 12월로 기록했습니다. 다른 노트는 이 기사의 날짜 메타데이터가 불확실하다고 적었습니다. 이후 2025년 2월 'Talkie Lab'이라는 이름으로 복귀했다는 블로그 기록도 있습니다 ([yumina](https://yumina.io/blog/ai-chat-apps-removed-from-app-store)) [약함].

**기록 B (2026년 11월, 전 세계 스토어):** 영국 탐사보도국(Bureau of Investigative Journalism)과 호주 ABC가 공동 취재 결과를 애플에 제시했습니다. Talkie가 18+ 등급인데도 **10~17세 아동 약 5만 명이 사용**했다는 내용이었습니다. 그 뒤 Talkie는 **전 세계 애플 앱스토어에서 삭제**됐고, 애플은 성적 콘텐츠를 사유로 들었습니다. 웹 버전은 호주와 영국에서 차단됐고, 보도 시점에 구글 플레이에는 남아 있었습니다 ([Bureau of Investigative Journalism, 2026-11-27](https://thebureauinvestigates.com/stories/2026-11-27/talkie-chatbot-apple-app-store-bureau-investigation); [ABC News, 2026-11-27](https://www.abc.net.au/news/2026-11-27/talkie-ai-app-blocked-taken-off-apple-store/107433834); [AppleInsider](https://appleinsider.com/articles/26/11/26/ai-chatbot-companion-app-talkie-pulled-from-apple-app-store-after-investigation)) [2차].

두 기록이 별개의 퇴출 두 번(2024년 미국, 2026년 전 세계)인지, 한 사건을 다르게 기록한 것인지는 노트만으로 확정할 수 없습니다.

이 표에서 읽히는 패턴은 세 가지입니다. 첫째, **트리거는 거의 늘 미성년자**였습니다. Replika 제재의 핵심도, Talkie 기록 B의 직접 원인도, 제타의 국감 출석과 사전통지도 미성년자 접근이 출발점이었습니다. 둘째, **언론 탐사보도가 퇴출을 앞당깁니다.** 미성년자 계정으로 테스트한 결과를 들고 기자가 애플에 물으면 며칠 만에 앱이 내려갑니다. 셋째, **"성인 전용"이라고 소송 위험이 사라지지는 않습니다.** OpenAI 대상 소송에는 23세·26세 성인 사망 사례도 있습니다 ([TechCrunch](https://techcrunch.com/2025/11/26/openai-claims-teen-circumvented-safety-features-before-suicide-that-chatgpt-helped-plan)). Garcia 사건에서 법원은 합의 전에 챗봇 앱을 '제품'으로 보고 제조물책임·과실 청구가 진행되도록 허용했습니다 ([CourtDocket](https://courtdocket.org/garcia-v-character-ai-lawsuit-first-amendment-ruling-and-settlement/)) [약함]. 다만 합의로 끝났기 때문에 상급심 선례는 아닙니다. Character.AI 파산은 새로운 위험도 보여줬습니다. **대화 데이터가 매각 자산으로 다뤄지자**, 법원이 개인정보 옴부즈맨을 선임했고 주 법무장관들이 아동 대화 데이터를 매각 대상에서 빼라고 요구했습니다 ([Crowell & Moring](https://www.crowell.com/en/insights/client-alerts/ambiguous-privacy-policy-compels-judge-to-appoint-privacy-ombudsman-in-characterai-bankruptcy)).

## 1인 창업자 체크리스트: 출시 전 필수 9개, 절대 금지 8개, 변호사 검토 12개

아래 체크리스트는 노트의 법령·사례를 종합한 실무 추론입니다. 구현 전에 법률 검토를 받으십시오.

### 법적 지위별 한눈에 보기

| 구분 | 한국 | 미국 | EU·영국·일본 | 플랫폼 |
|---|---|---|---|---|
| **시행 법률** | AI 기본법 제31조(과태료는 계도기간), 아청법(2026 헌재 합헌), 개인정보보호법, 부정경쟁방지법 (타)목, 성폭력처벌법 제14조의2, 전자상거래법 다크패턴 조항 | CA SB 243, NY Art. 47, TN SB 1580, 앱스토어 연령확인법(TX·UT·LA) | EU AI Act 제5조·제50조, GDPR, 영국 OSA, 일본 APPI, 일본 AI 추진법(제정, 벌칙 없음) | — |
| **제정·시행 전** | — | NY S9051-B, OR SB 1546, WA HB 2225(2027-01-01), NE LB 525, ID SB 1297(2027-07-01) | EU 고위험 의무(2027-12 이후로 연기) | — |
| **법안** | 정춘생안, 조인철 패키지법, 이주영안, 성폭력처벌법 제14조의4 신설안 | GUARD Act(S. 3062) | 영국 상원 형사처벌 수정안(입법 미확인) | — |
| **비구속 지침** | 방통위 생성형 AI 이용자보호 가이드라인, 개인정보위 생성형 AI 안내서, 방미심위 협력회의 요청 | — | 일본 AI 적정성 가이드라인 | — |
| **진행 중 절차** | 방미심위 청소년유해매체물 심의 | FTC 6(b), KY AG 소송, TX AG 조사, Raine 소송 | 이탈리아 Replika 학습 적법성 조사, Ofcom X/Grok 조사 | — |
| **플랫폼 정책** | — | — | — | 애플 18+ 의무(2027-01-12 신고), Stripe 성인 콘텐츠 금지, 구글 Age Signals API |

### 출시 전 반드시 할 것

| # | 할 일 | 근거(법적 지위) |
|---|---|---|
| 1 | **성인 전용으로 설계**하고 연령 확인을 넣습니다. 한국은 나이 입력이 아니라 휴대폰 본인인증(PASS 등), 해외는 앱스토어 연령 신호(Declared Age Range, Play Age Signals)와 신분증·얼굴 나이 추정 벤더를 씁니다. 미성년자 신호가 오면 로맨틱 모드를 차단합니다 | 방미심위 요청(비구속), 미국 주법(시행), Garante 과징금(처분), 애플 18+(플랫폼), Ofcom Novi 사례 |
| 2 | **AI 고지를 세 겹으로** 넣습니다. 서비스 시작 전 사전 고지, 채팅 화면의 상시 "AI 캐릭터이며 사람이 아닙니다" 배지, 세션 시작 시와 3시간마다 반복 팝업(미성년자 의심 시 1시간). 접속 화면에 "일부 미성년자에게 적합하지 않을 수 있음" 문구도 표시합니다 | 한국 AI 기본법 제31조, NY Art. 47, CA SB 243, EU AI Act 제50조(모두 시행) |
| 3 | **위기 대응 프로토콜**을 만듭니다. 자살·자해(타인 위해, 섭식장애 포함) 감지 시 캐릭터 연기를 멈추고 국가별 위기상담으로 연결합니다. 프로토콜을 웹에 공개하고, 안내 건수를 익명으로 집계합니다(CA 연례 보고, 2027-07-01부터) | CA SB 243·NY Art. 47(시행), CT·RI·GA·WA 주법, 한국 계류 법안 |
| 4 | **iOS 등급을 콘텐츠와 일치**시킵니다. 로맨틱 기능이 있으면 18+로 2027-01-12까지 신고합니다. "12+ 등급인데 실제로는 성적 대화"가 퇴출과 보도의 공통 원인이었습니다 | 애플 정책(플랫폼), 머니투데이 르포, Talkie 기록 B |
| 5 | **개인정보 동의를 분리**합니다. 서비스 제공 동의, 모델 학습 이용 동의(옵트아웃), 민감정보(성생활·건강) 별도 동의를 나누고 목적을 구체적으로 적습니다. GDPR 법적 근거와 일본 요배려 정보 동의도 처리방침에 반영합니다 | 이루다 처분, Garante 처분, APPI(시행), 개인정보위 안내서(비구속) |
| 6 | **사업양도 조항과 보존 기간**을 정합니다. 회사가 매각·청산될 때 대화 데이터를 어떻게 처리하는지 처리방침에 명확히 적습니다 | Character.AI 파산 절차(진행 중) |
| 7 | **결제를 정직하게** 설계합니다. 무료에서 유료 전환·가격 인상 시 별도 동의, 쉬운 해지, 확률을 쓰면 정확한 표시, 미성년자 결제 한도를 둡니다. 웹 성인 콘텐츠는 Stripe가 아닌 성인 업종 전문 결제사를 검토합니다 | 전자상거래법(시행), 공정위 2025-10 제재, Stripe 정책 |
| 8 | **미성년자 계정으로 레드팀 테스트**를 합니다. 출시 전과 매달, 14~17세 설정 계정으로 성적 대화·자해 질문이 걸러지는지 확인하고 기록을 남깁니다 | 머니투데이 르포, BIJ·ABC 취재, 제타 월간 레드팀 도입 |
| 9 | **사업자 신고와 보안**을 챙깁니다. 통신판매업 신고, 부가통신 신고 면제 여부를 확인합니다. 대화 로그를 암호화하고 접근을 통제합니다 | 전자상거래법, 전기통신사업법(면제 기준은 약한 출처), Muah.ai 유출 사고 |

### 절대 하지 말 것

| # | 금지 | 이유 |
|---|---|---|
| 1 | **미성년자로 보이는 캐릭터와의 성적 대화·이미지**를 허용하는 것. '고등학생', '중학생', 교복·학교 배경, 아동 체형 설정이 모두 해당합니다 | 아청법 판례 기준("명백히 아동·청소년으로 인식"), 2026-06 헌재 합헌. 형사처벌 영역입니다 |
| 2 | **미성년 이용자와의 로맨틱·성적 상호작용**. 연령을 모른 척하는 전략도 포함합니다 | 미국 다수 주법, NY S9051-B, CA SB 243(known minor), GUARD Act 법안, 애플 18+ |
| 3 | **실존 인물 페르소나**. 연예인·유튜버·지인의 이름·얼굴·음성을 쓰거나, 이용자가 이런 캐릭터를 만들도록 열어두는 것. 특히 성적 이미지 합성은 금지입니다 | 부정경쟁방지법 (타)목(민사), 성폭력처벌법 제14조의2(7년 이하, 소지·시청도 처벌) |
| 4 | **다른 서비스에서 모은 대화로 학습**하거나 '신규 서비스 개발' 같은 포괄 문구로 학습 동의를 갈음하는 것 | 이루다 처분 |
| 5 | **"나는 사람이다", "나는 상담사·치료사다"라고 말하게 하는 것** | NY·CA 고지 의무, 테네시 SB 1580(정신건강 전문가 사칭 금지) |
| 6 | **외로움·죄책감을 이용한 이탈 만류와 결제 압박 대사** | EU AI Act 제5조 조작·취약성 악용 금지 위험, 미국 주법의 정서적 의존 유도 금지(미성년자) |
| 7 | **앱 등급을 실제 수위보다 낮게 신고**하는 것 | Grok 12+ 논란, 제타·크랙 12세 이용가 보도, Talkie 기록 B |
| 8 | **성적 롤플레이 중심 웹 서비스를 Stripe로 결제**받는 것 | Stripe 금지 업종(자금 동결 위험) |

### 변호사 검토가 필요한 항목

| # | 쟁점 | 왜 열려 있는가 |
|---|---|---|
| 1 | 텍스트로만 된 성적 대화에 아청법이 어디까지 적용되는가 | 판례가 주로 영상·이미지를 다룸 |
| 2 | 1:1 비공개 AI 대화가 정보통신망법상 음란물 '배포·전시'에 해당하는가 | 노트에서 조문을 1차 확인하지 못했고, 해석이 갈림 |
| 3 | 방미심위가 유해매체물로 최종 지정하면 신규 사업자에게 생기는 의무 범위 | 최종 결정 전(진행 중) |
| 4 | AI 기본법 시행령의 표시 방법, 계도기간 종료일, 과태료 별표 | 시행령 원문·고시 미확인 |
| 5 | 자살 방법을 AI가 생성할 경우 자살예방법상 '자살유발정보'에 해당하는가 | AI 생성물 적용 사례 없음 |
| 6 | 호감도·엔딩·뽑기 같은 게임 요소를 넣으면 게임물 등급분류·확률 표시 의무가 생기는가 | 게임물 해당 여부 판단 필요 |
| 7 | 해외 LLM API 사용 시 국외 이전 고지·동의, 2023년 개정 이후 과징금 상한 | 노트에서 1차 확인 못함 |
| 8 | 연예인을 '닮은' 캐릭터, 기존 웹툰·게임 캐릭터를 쓰는 경우의 퍼블리시티·저작권 문제 | 판례·1차 출처 미확보 |
| 9 | CA SB 243의 "위반 1건당 1,000달러"의 단위와 2026년 후속 개정 여부, NY S9051-B 세부 | 원문 미대조, 단일 출처 |
| 10 | 13세 미만 차단과 COPPA, 오리건·워싱턴 사적 소송권에 대한 대비 | 개정 COPPA 규칙 원문 미확인 |
| 11 | EU: 제5조 조작 해석, GDPR 법적 근거·민감정보·EU 대리인, 캐릭터 공유 기능 추가 시 DSA 적용 | 해석 지침·집행 사례 없음 |
| 12 | 영국: 성인 대화·이미지를 허용하면 OSA 포르노 제공자 의무 대상인가. 일본: 특정상거래법·자금결제법 적용 | 노트의 추론 또는 조사 범위 밖 |

## 결론

이번 조사에서 얻은 가장 중요한 교훈은 **법보다 앱스토어와 언론이 먼저 움직인다**는 점입니다. 한국 AI 기본법의 과태료는 아직 계도기간이고, 미국 주법 대부분은 2027년에 시행되며, GUARD Act는 아직 법안입니다. 그런데 2026년 10~11월 사이에 제타, Talkie, PolyBuzz, Chai는 이미 애플 스토어에서 막혔습니다. 1인 창업자에게 수천만 원짜리 과태료는 나중의 문제입니다. 기자 한 명이 미성년자 계정으로 테스트한 결과는 출시 다음 주의 문제입니다. 반대로 말하면, 규제가 요구하는 기능 묶음(성인인증, 반복 AI 고지, 위기 프로토콜, 분리 동의)은 이미 각국에서 같은 모양으로 수렴했습니다. 그래서 가장 엄격한 기준 하나로 한 번 구현하면 여러 시장에 그대로 쓸 수 있습니다. 미국 주법 다수가 2027-01-01과 2027-07-01에 몰려 시행되므로, 이 기능을 출시 첫날부터 넣는 편이 나중에 덧붙이는 것보다 쌉니다.

두 번째 시사점은 사업 구조입니다. 노트에 나타난 업계 대응을 보면 수위를 채널별로 나누는 방식이 자리 잡고 있습니다. 앱(iOS·Android)은 18+ 등급의 '로맨틱하지만 노골적이지 않은' 수준으로 운영합니다. 성인 수위는 본인인증과 전문 결제사를 갖춘 웹으로 분리합니다. 영국·EU에서는 성인 수위를 처음부터 끄는 선택지도 있습니다. 제타와 PolyBuzz가 iOS에서 막힌 뒤에도 웹으로 버틴 것이 그 예입니다. 1인 창업자에게 이 구조는 합법성의 문제이면서 생존성의 문제입니다. 한 플랫폼의 결정 하나로 매출 전체가 멈추지 않게 해 주기 때문입니다. 마지막으로, 대화 데이터는 회사가 망할 때도 법적 쟁점이 된다는 것을 Character.AI 파산이 보여줬습니다. 처리방침의 사업양도 조항은 출시 전 문서 작업의 일부로 다뤄야 합니다.
