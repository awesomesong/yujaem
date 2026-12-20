CF_WINNER를 설정한다. 발신 제한과 확인 제한은별도 관리한다.
• https://github .com/signalwir e/freeswitch
• https://github .com/signalwir e/freeswitch/b lob/master/src /switch_ivr_or iginate.c#L229 -L255
• https://github .com/signalwir e/freeswitch/b lob/master/src /switch_ivr_or iginate.c#L722 -L784
• https://develo per.signalwire .com/freeswitc h/reference/ch annel-variable s/#group_confi rm_key
### Twilio·Telnyx·ja mbonz
Twilio [문서] 공식 Number 문서는운영자에게만 안내하고 Gather와 Hangup으로 거절하는 방식을 설명한다. 요청한 공식 GitHub 완성예제는 확인 못함. 아래 개인 Gist는 ★10이며 1 번 안내만 있고정확한 키 검증은확인 못 했다.
• https://www.tw ilio.com/docs/ voice/twiml/nu mber
• https://www.tw ilio.com/docs/ voice/twiml/ga ther
• https://gist.g ithub.com/jmad den/a886deb760 7756a6a85d53da 70445d0e
Telnyx [코드] stage-dial 상태에서 입력이 정확히 "1"일 때 원래고객 통화 ID와 bridge한다. 별도두 통화를 제어하는 좋은 참고 사례다.
• https://github .com/team-teln yx/demo-findme -ivr
• https://github .com/team-teln yx/demo-findme -ivr/blob/mast er/demo-follow me.js#L175-L19 9
jambonz [코드] confirmHook이 빈작업을 반환하면즉시 수락한다. 확인 서버 오류와빈 응답 처리까지검증해야 한다.
• https://github .com/jambonz/j ambonz-feature -server
• https://github .com/jambonz/j ambonz-feature -server/blob/m ain/lib/utils/ place-outdial. js#L378-L425
## 4. AI 음성 상담과 사람 연결구현 비교
● 해당 코드 확인· △ 관련 기능 일부 · — 해당 예제에서 확인 못 함. ④는 운영자 구간까지 기록하지 않는다는 보장, ⑤는고객 통화 전체상한 기준이다.
사례 AVA attended transfer ① 1번● ② AI 복귀● ③ 대기열△ ④ AI만 기록△ ⑤ 상한—
### V. AVA — 이번 조사의 핵심코드
처리 단계운영자 발신확인한 구현별도 ARI 채널, 발신 제한 설정
• 저장소 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk
• 발신 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/tools/tele phony/attended _transfer.py#L 171-L205
• 용건·키 설정 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L11423-L11445
• 키 판정 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L11566-L11632
• 운영자 키 구별 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L12374-L12418
• 무응답·거절 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L12821-L12868
• AI 재개 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L11646-L11795
• AI 제거·연결 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L11877-L11918
• 제거 실패 예외처리 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/engine.py# L9032-L9055
• ARI ExternalMedia https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/ari_client .py#L1641-L167 5
• OpenAI 음성송신 https://github .com/hkjarral/ AVA-AI-Voice-A gent-for-Aster isk/blob/main/ src/providers/ openai_realtim e.py#L1685-L17 10
주의: AVA의 일반 transfer 대신 attended_transfe r를 선택한다. 안내 중 입력 폐기, AI 제거 성공 확인, 다른 전환 도구 비활성화가 필요하다. 전체 제품의 보안과 장애복구까지 검증된것은 아니다.
### L·P. LiveKit 과 Pipecat — 코드
LiveKit은 운영자용 별도 방을 만들고 발신한다. 실패 시 대기음을멈추고 고객 AI 입출력을 재개한다. 성공은 모델도구가 결정하므로 sip_dtmf_receive d의 운영자 ID와 1번으로 교체해야한다.
• https://github .com/livekit/a gents
• https://github .com/livekit/a gents/blob/mai n/examples/war m-transfer/war m_transfer.py# L25-L75
• https://github .com/livekit/a gents/blob/mai n/livekit-agen ts/livekit/age nts/beta/workf lows/warm_tran sfer.py#L193-L 273
• https://github .com/livekit/a gents/blob/mai n/livekit-agen ts/livekit/age nts/beta/workf lows/warm_tran sfer.py#L350-L 390
• https://github .com/livekit/p ython-sdks
• https://github .com/livekit/p ython-sdks/blo b/main/livekit -rtc/livekit/r tc/room.py#L10 24-L1036
Pipecat은 고객에게 대기음만 들려주고 별도 참가자인 상담원에게 요약을 전달한다. Daily 발신 코드도 있다. 해당 warm 예제가 휴대폰 1번 확인까지구현한 것은 확인못 함.
• https://github .com/pipecat-a i/pipecat
• https://github .com/pipecat-a i/pipecat/blob /main/examples /flows/python/ warm_transfer. py#L287-L335
• https://github .com/pipecat-a i/pipecat/blob /main/examples /flows/python/ warm_transfer. py#L592-L610
• https://github .com/pipecat-a i/pipecat/blob /main/src/pipe cat/transports /daily/transpo rt.py#L2547-L2 560
### 그 밖의 AI 사례 — 코드
• Vocode는 Twilio Dial로전환한다. https://github .com/vocodedev /vocode-core/b lob/main/vocod e/streaming/ac tion/transfer_ call.py#L85-L1 04
• Bolna는 전환웹훅을호출한다. https://github .com/bolna-ai/ bolna/blob/mas ter/bolna/agen t_manager/task _manager.py#L5 556-L5705
• jambonz + Ultravox는요약을운영자에게읽고 전환한다. 종료 후 AI 재개는 없다. https://github .com/jambonz/u ltravox-transf er-call-exampl e/blob/main/in dex.js#L130-L1 99
• jambonz의 Dial 제한 시간 구현 https://github .com/jambonz/j ambonz-feature -server/blob/m ain/lib/tasks/ dial.js#L810-L 845
• Retell·Vapi는이번 검색에서해당 수락·복귀를 검증할 공개서버 구현을 찾지 못했다. SignalWire의 FreeSWITCH 외 Plivo·Kamailio 완성 예제도 확인 못 함.
## 5. 한국 전화망 연결 — KAT SDK
[코드] 국내 070 과 자체 교환기를붙이는 공식 설정생성기 및 LiveKit 발신 코드가 실제로 존재한다.
• https://github .com/katcloud- kr/kat-sdk
• https://github .com/katcloud- kr/kat-sdk/blo b/main/example s/node/pbx-tru nk.mjs#L37-L95
• https://github .com/katcloud- kr/kat-sdk/blo b/main/example s/pbx/asterisk /pjsip.conf#L3 0-L43
• https://github .com/katcloud- kr/kat-sdk/blo b/main/example s/pbx/asterisk /extensions.co nf#L1-L13
• https://github .com/katcloud- kr/kat-sdk/blo b/main/example s/node/livekit -sip.mjs#L53-L 110
• https://github .com/katcloud- kr/kat-sdk/blo b/main/node/vo ice.js#L376-L3 92
• https://github .com/katcloud- kr/kat-sdk/blo b/main/example s/node/realtim e-agent.mjs#L5 -L18
[문서] SIP는 RFC 4733 우선, 인밴드 DTMF 대체, 발신 IP 허용 목록과 Digest 인증, TLS·SRTP를 지원한다. 소유한 070 을 발신번호로 지정할 수 있다.
• https://katclo ud.kr/docs/sip
• https://katclo ud.kr/docs/api
• https://okky.k r/articles/156 9188 — KAT 제작사 작성글. 독립적인상용 구축사례는 확인 못함.
일반 스트림의 dtmf 수신은 확인했다. warm 중에는 운영자 음성의 agent 구분만 명시돼 있고 운영자키 구분은 확인못 했다. 독립 발신은 종료 API가있지만 국내 회선은 ringing 이벤트를 건너뛸 수있고 종료도 수초 걸린다. 정확한 15초 제어에불리하다.
## 6. 방식별 구현·비용·운영 비교
아래 개발량은 공통 업무 API와 화면을 제외한 설계추정치다. 테스트포함 여부와 기존코드 재사용에 따라 달라진다.
방식 A 스트림핵심 구현두 소켓 음성중계직접 작성 추정 1,500~3,000줄월 인프라 추정$7~24 1인 운영보통
KAT 개인 월 5,000원에 수신 500분·발신 70분·SMS 50건·동시 10회선·SIP 포함. 초과 첫 구간은각각 3원/분·30 원/분·10원/건이다. 부가세와 별도 AI 모델 비용은 추가된다. 수신 600분·발신 100분·SMS 100건이면 6,700원이다.
• https://katclo ud.kr/pricing
• https://aws.am azon.com/light sail/pricing/
• https://liveki t.io/pricing — 외부 SIP 무료구간 1,000분표시. 에이전트실행료 등 별도확인 필요.
### 수용 조건별구현 설계
요구사항첫마디 AI·기록고지담당 코드·설정고정 인사 재생후 모델 시작
A는 독립 스트림두 개를 직접 중계하고, D는 confirmHook의 빈응답 자동 수락을제거해야 한다. 모든 방식에서 서버가 연결 정책을결정한다. AI에게임의 번호 발신권한을 주지 않는다.
Asterisk 전체시간 제한 구현 https://github.c om/asterisk/aste risk/blob/master /funcs/func_time out.c#L130-L155
보안: KAT 허용 IP를 고정 서버로제한하고, 발신대상은 지정 010 만 허용한다. 외부 수신 다이얼플랜과 발신 권한을분리한다. ARI·관리 화면은 비공개로 두며 국제 발신 차단, 동시 발신 1건, 비용 경보와 자체 일일차단을 적용한다. KAT 예제의 범용발신 패턴을 그대로 배포하지 않는다.
• https://docs.a sterisk.org/De ployment/Impor tant-Security- Considerations /
## 7. 가입 뒤 사람이 시험할 순서
1. KAT에 개인 플랜 고객센터사용·외부 AI 처리·SIP 발신과금·발신 제한 가능 여부를 확인한다.
2. 070 수신과 010 발신을 따로 시험한다. 휴대폰에 070 표시, 양방향음성, RFC 4733 키 전달을 확인한다.
3. AI 없이 운영자 용건 안내→ 1번 연결을시험한다. 2번·무입력·잘못된 키·음성사서함·고객의 1 번은 모두 연결되지 않아야한다.
4. 15초 무응답, 안내 도중 키입력, 운영자종료, 서버 연결 끊김을 시험한다. 승인없는 연결은한 번도 허용하지 않는다.
5. AI를 붙이고무응답·거절후 기존 용건을 기억해 콜백 접수를 이어가는지 확인한다.
6. 운영자 통화중 세 통을 추가해 두 명 대기·한 명 콜백·30초 순번·60 초 종료를 확인한다.
7. 운영 시간 밖· 세 번째 요청·AI 자기신고·AI 미해결 질문·10분 종료· 문자 동의 여부를 시험한다.
8. 운영자 연결후 고유 시험문장을 말하고 AI 대화록·모델 로그·녹음· 진단 로그 어디에도 남지않는지 확인한다.
최종 판단: 조각 15의 첫 기술 검증은 B의 KAT SIP → Asterisk → AVA attended transfer로 진행하는 것이 가장근거가 단단하다. 독립적인 국내 070 실통화 성공사례, 실제 한국어 품질, 장애 시완전한 미기록 보장은 확인 못 했다. 이 세 가지를가입 후 검증해야한다.
저장소 파일 변경, 코드 작성, 비밀값 열람, 가입·결제·통화 시험은 하지 않았다. ⚠ 5h 32% left
› Ask Codex to do
GPT-6.3-Astra medium · ~/ coding/yujaem ·… ⚠ 4