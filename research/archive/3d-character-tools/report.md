# 웹용 실사풍 3D 말하는 캐릭터: 현업 제작 도구와 파이프라인 (2026-12-05 확인)

출처 번호는 [notes/sources.md](notes/sources.md). [공식] 공식 문서·라이선스, [관행] 실사례·포럼·플랫폼, [추론] 판단.

## 결론
- 웹(GLB) 배포에서 가장 먼저 걸리는 것은 품질보다 라이선스다. 브라우저로 보낸 GLB는 사용자가 내려받을 수 있다 [14][관행]
- Reallusion(CC·ActorCore)은 "추출 가능한 배포 구조"를 금지하고 암호화·컴파일 형식을 요구하며, 실행 중 얼굴 슬라이더 생성은 Enterprise 대상이다 [4][공식]. Daz도 원본 형식 노출 금지·암호화 의무 [16][공식]. 둘 다 평범한 GLB 웹 배포와 충돌 [추론]
- MPFB2는 에셋 CC0, 출력물 권리 주장 없음 [9][공식]. 2.0.15(2026-05)부터 ARKit 52·Meta 15·MS 22 비즘 기본 탑재 [10][11][공식]
- 그래서 지금 계획(MPFB2)이 라이선스·립싱크 규격 면에서 가장 안전한 출발점이다. 약점은 실사풍 마감(피부 텍스처·헤어)으로 사람 손이 필요하다 [추론]
- Ready Player Me는 2026-01-31 서비스 종료 [1][관행]. Avaturn·Avatar SDK는 사진→AI 생성이라 "최종 아트 AI 금지"와 맞지 않음 [18][19][추론]

## 도구 비교표
| 도구 | 실사풍 품질 | glTF/웹 | 블렌드셰이프 | 상업 웹 라이선스 | 비용 | 비전문가 난이도 |
|---|---|---|---|---|---|---|
| MPFB2(Blender) | 중, 기본은 메이크휴먼 느낌 [추론] | Blender glTF, TalkingHead 예제 [14][관행] | ARKit 52·비즘 내장 [10][공식] | 에셋 CC0, 커뮤니티 에셋 일부 CC-BY [9][14] | 무료 [9][공식] | 중(Blender 필요) [추론] |
| Character Creator 5 | 상 [추론] | glTF 직접 없음, FBX→Blender→GLB [7][관행] | 립싱크 셰이프, Convai 웹 사용 [8][관행] | 웹 GLB와 EULA 충돌, 슬라이더는 Enterprise [4][공식] | $299, ActorMixer Pro $199 [6][관행] | 하(가장 쉬움) [추론] |
| MetaHuman | 최상 [추론] | 표준 FBX는 얼굴 리그 누락, 서드파티 플러그인 필요 [37][관행] | 리그로직·조인트, 웹 변환 부담 큼 [37][추론] | 타 엔진 허용, 매출 $1M 미만 무료, AI 학습 금지 [2][3][공식] | 무료(조건부) [2] | 상(UE 필요) [추론] |
| Daz3D | 상 [추론] | 상품별 Interactive License [15][공식] | 상품마다 다름 | 원본 형식 노출 금지·암호화 [16][공식] | 상품별 | 중 [추론] |
| VRoid | 애니풍, 실사 불가 [17][공식] | VRM→GLB [14][관행] | VRM 표정 | 상업 허용, CC0 아님 [17][공식] | 무료 | 하 |
| Avaturn·Avatar SDK | 상(사진 기반) | GLB, ARKit·비즘 [19][공식] | 있음 | Avatar SDK Pro 월 $800 [18][공식] | 유료 | 하, AI 생성이라 부적합 [추론] |
| Rocketbox | 중, 2022 보관 처리 [20][공식] | FBX→재리깅 [14][관행] | ARKit+비즘 [20][공식] | MIT [20] | 무료 | 중 |
| ZBrush·Blender 직접 조각 | 작가 실력 [추론] | 자유 | 직접(Faceit 등) [23][관행] | 자기 저작물 | 외주비 | 비전문가 불가 [추론] |

## 파이프라인 (현업 순서)
- 베이스 메시 → 리깅 → 얼굴 셰이프 → 텍스처 → 애니메이션 → glTF 최적화 [관행]
- 리깅: TalkingHead는 Mixamo 호환 리그 요구 [14][공식]. MPFB에서 Rigify 리그 생성 후 Faceit 절차 공개 [12][관행]. AccuRIG 2는 무료 자동 리깅(FBX·USD), ActorCore 모션은 AccuRig 안에서만 [22][관행]
- 얼굴: Faceit 1.8(ARKit) $78, 2.3 $99 [23][공식]. TalkingHead 작성자는 MPFB 캐릭터에 Faceit으로 약 15분 만에 셰이프를 만들었다 [12][관행]
- 애니메이션: Mixamo는 상업·게임 사용 로열티 무료 [21][공식], 원본 파일 재배포·ML 학습 제한(2022 직원 FAQ) [21][관행]. ActorCore 모션도 Reallusion EULA 대상이라 웹 GLB에서 같은 충돌 [4][공식+추론]
- 압축: glTF Draco는 모프 타깃을 압축하지 않는다 [24][관행]. meshopt는 지원 [25][공식]. 텍스처는 KTX2(gltfpack `-cc -tc`, gltf-transform `meshopt`·`etc1s`·`uastc`·`resize`) [26][27][공식]. three.js는 KTX2·meshopt 디코더 지원 [28][공식]
- 예산 참고: VRChat 모바일 "Good"은 삼각형 1만·텍스처 18MB·스킨드 메시 1개·본 90개, "Poor"는 2만 [29][공식]. 웹 예산은 이 기준에서 시작해 실기기로 잰다 [추론]

## 실사례 (캐릭터 출처)
- TalkingHead(MIT, 2026-11 활동): 예제 아바타는 RPM(비상업), Avaturn(비상업), MPFB(CC0) [14][공식]
- Convai: CC4→FBX→Blender→GLB(2024) [7], 2026-03 글은 CC5 모델을 gltf-transform으로 최적화 [8][관행]. 라이선스 언급 없음
- Wawa Sensei 가상 캐릭터 예제: Oculus 비즘 GLB 1개, 파일명으로 보아 RPM 아바타 [30][관행·추론]
- three.js 포럼 외주 공고(2026-04): Character Creator 아바타를 glTF로 립싱크·LLM 연결 [32][관행]
- Soul Machines: 2026-02 법정관리, 자체 엔진이라 glTF 사례 아님 [31][관행]

## 외주
- Upwork 3D 아티스트 중간값 시간당 $25–40, 전문가 $50–100+ [33][관행]
- Fiverr: 리깅 $5–105부터, 52 ARKit 블렌드셰이프 $80부터(기본 패키지) [34][관행]
- Polycount: 실사 게임용 1체 약 $400(2주)부터 AAA급 $10,000+까지, 일당 $200–350 증언 [35][관행]
- 받을 것: GLB+원본 .blend, Mixamo 호환 본 이름, ARKit 52+Oculus 15 셰이프 이름표, 삼각형·텍스처 예산, 재질 수 [14][29][추론]
- 계약: 저작권 양도, 쓴 베이스·에셋 출처와 라이선스, AI 생성물 미사용 [4][16][추론]

## Yujaem 적용 제안 [추론]
- MPFB2 유지: CC0 [9], ARKit·비즘 내장 [10], TalkingHead에서 검증된 경로 [12][14]
- 공용 몸 2~3종 + 역할별 얼굴 타깃·헤어·옷 교체는 MPFB 타깃·헬퍼 방식과 맞는다 [12]
- 사용자 얼굴 슬라이더는 MakeHuman 타깃(CC0)을 GLB 모프 타깃으로 내보내 쓸 수 있다. Reallusion으로 하면 Enterprise 필요 [4]
- 모프 타깃이 많으면 Draco 대신 meshopt [24][25]
- 외주는 "MPFB 베이스 위 실사풍 마감(피부 텍스처·헤어·셰이프 다듬기)"으로 좁힌다. 1체 시범 외주 → 실기기 측정 → 예산 확정
- Reallusion·Daz·MetaHuman·사진 AI 아바타는 쓰지 않는다

## 근거 강도와 빈 곳
- 강 [공식]: Reallusion·Daz EULA 원문, MPFB 라이선스·코드, MetaHuman 라이선스 페이지, glTF·meshopt 규격, VRChat 예산표
- 중 [관행]: 외주 가격(포럼·플랫폼 요약, Fiverr 상세는 봇 차단), RPM 종료(보도)
- 빈 곳: MetaHuman 웹 GLB 배포 규정(언리얼 EULA 원문 403), Mixamo 동작을 웹 GLB로 보내는 것이 원본 재배포인지(Adobe 공식 답 없음), MPFB faceunits01·visemes 팩 개별 라이선스 표기, Move.ai·Rokoko 가격과 AI 모션캡처가 'AI 생성 금지'에 드는지, 실사풍 MPFB 캐릭터 모바일 실측 사례
