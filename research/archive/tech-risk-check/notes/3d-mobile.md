# 3D 캐릭터 모바일 성능·립싱크 위험 확인 (2026-12-05)

[공식] 공식 문서·소스 직접 열람, [관행] 실제 저장소·이슈·포럼, [추론] 판단(무엇을 합쳤는지 적음). 앞선 조사(`../../3d-character-tools/report.md`, `../../humanlike-character-methods/report.md`)와 겹치는 도구 라이선스·Draco/meshopt·VRChat 예산은 다시 다루지 않는다.

## 1. Blender glTF 내보내기에서 shape key 이름이 살아남나
- 살아남는다. 내보내기 코드가 `extras['targetNames'] = [k.name for k in get_sk_exported(...)]`로 이름을 mesh.extras에 넣는다. 음소거된 키와 Basis는 빠진다 [공식: glTF-Blender-IO `blender/exp/obj_data.py`, `blender/com/data_path.py` skip_sk]
- glTF 규격은 이름 필드가 없고 "많은 도구가 mesh.extras.targetNames를 쓴다"고 적는다. 모프 타깃 수 제한은 없고 클라이언트는 "최소 8개 속성"만 지원하면 된다(SHOULD) [공식: Khronos glTF 2.0 Specification.adoc 3.7.2.2]
- three.js GLTFLoader는 extras.targetNames 배열 길이가 morphTargetInfluences 길이와 같을 때만 `morphTargetDictionary[name]=i`를 만든다. 다르면 경고만 하고 이름을 버린다 [공식: three.js `GLTFLoader.js` updateMorphTargets]
- 주의 1: "Apply Modifiers"를 켜면 shape key가 안 나간다. 옵션 설명에 "WARNING: prevents exporting shape keys" [공식: glTF-Blender-IO `__init__.py` export_apply, `primitive_extract.py` 주석]. MPFB "Export copy"의 Bake mask/subdiv modifiers는 모디파이어를 미리 굽기 때문에 이 문제를 피한다 [공식: mpfb2 `docs/ui/operations/exportops.md`]
- 주의 2: 재질 슬롯마다 glTF primitive가 하나씩 생기고, 한 mesh의 primitive는 모두 같은 수의 타깃을 가져야 한다 [공식: Blender 문서 원본 `scene_gltf2.rst`, glTF 규격]. three.js에서는 primitive가 여러 개면 Group 아래 Mesh 여러 개가 되고 각자 influences를 가진다 [공식: GLTFLoader loadMesh]
- 주의 3: Blender 매뉴얼 페이지(docs.blender.org)는 403으로 막혀 같은 내용의 저장소 원본(`KhronosGroup/glTF-Blender-IO/docs/blender_docs/scene_gltf2.rst`)을 읽었다. Sparse accessor는 "파일이 작아질 때" 쓴다 [공식]
- 주의 4: Blender에서 만든 모프 애니메이션 트랙이 엉뚱한 타깃을 움직이던 GLTFLoader 버그는 r184에서 고쳐졌다(이슈 #31987, PR #33020). 몸짓 클립에 모프 트랙을 넣으면 r184 이상을 쓴다 [공식: three.js GitHub]. 최신은 r187(2026-10-30) [공식]
- 실사례: TalkingHead 저장소의 `avatars/mpfb.glb`(MPFB 2.0.15 + visemes02 + faceunits01, Blender I/O v5.0.21로 내보냄)를 직접 열어 보니 이름이 그대로 있다 [관행: met4citizen/TalkingHead, 2026-11-04 커밋 1563de1]
  - 몸(base) 11,779정점·66타깃(ARKit 52 + viseme_ 15 일부), 눈썹 23, 속눈썹 33, 치아 12, 혀 13, 눈 8타깃. "Interpolate visemes and faceunits"가 몸의 키를 옷·눈썹·속눈썹 등 자식 메시로 옮긴다 [공식: mpfb2 `faceservice.py` interpolate_targets]
  - 파일 36.8MB, 삼각형 8.4만(속눈썹 2.5만·눈썹 1.8만), 재질 8개, 뼈 67개, PNG 텍스처 7장(4096 1장, 2048 4장, 1024 2장), 압축 없음
  - 작성자의 내보내기 순서: MPFB Export copy(마스크·서브디브 굽기, 헬퍼 삭제, Meta·ARKit 비셈 불러오기, interpolate) → 모든 변형 적용 → glTF Binary, Selected Objects, Animation 끔 [관행: TalkingHead `blender/MPFB/MPFB.md`]

## 2. 모바일에서 얼마나 무겁나
- three.js(WebGL2)는 모든 모프 타깃을 geometry별 Float32 DataArrayTexture 한 장에 담는다. 크기 = 정점 수 × (위치1 + 노멀1) × 16바이트 × 타깃 수. geometry를 키로 WeakMap에 캐시한다 [공식: `WebGLMorphtargets.js`]
- 셰이더는 정점마다 타깃 수만큼 반복하고 influence가 0이면 건너뛴다 [공식: `morphtarget_vertex.glsl.js`]. influences는 `uniform float morphTargetInfluences[MORPHTARGETS_COUNT]` 배열이라 GPU 유니폼 한도에 걸린다 [공식: `morphtarget_pars_vertex.glsl.js`]
- 유니폼 한도: 휴대폰 MAX_VERTEX_UNIFORM_VECTORS 256에서 타깃 241개 넘는 모델이 "too many uniforms"로 안 보였다. 메인테이너: WebGL2에서 "unlimited"는 기기가 허용하는 만큼 [관행: three.js 이슈 #24545, Mugen87]. Convai Embody는 휴대폰용 Lite GLB를 192개 이하로 둔다 [관행: @convai/embody README 2.1.1]. 우리 66~70개는 여유 있음 [추론]
- GLTFLoader는 sparse 모프를 꽉 찬 배열로 풀어 둔다 [공식: GLTFLoader loadAccessor]. 그래서 파일이 작아도 메모리는 큼 [추론]
- mpfb.glb를 그대로 쓰면(계산, [추론: 위 소스 규칙 + 파일 실측]): 모프 텍스처 약 54MB(GPU) + 같은 양의 JS 배열 사본, 텍스처 RGBA8+밉맵 약 190MB(GPU). 한 명에 250MB 이상, 다른 캐릭터 3명이면 700MB 이상
- iOS Safari: 탭 메모리 한도는 공개된 숫자가 없다. 무거운 WebGL·텍스처 페이지가 메모리 압박으로 종료 후 다시 로드되는 반복이 미해결로 열려 있다(2025-10, P2, InRadar) [관행: WebKit bug 300782]. 장면 전환 중 텍스처를 올리고 내릴 때 WebView가 죽는 버그도 2023부터 P1로 열려 있고 iOS 26 베타에서도 재현 보고 [관행: WebKit bug 261685]. Apple 개발자 포럼 질문(2023-11)은 답이 없다 [관행]
- iPhone 8에서 텍스처 추정 268MB 장면이 첫 렌더 직전에 반복 재시작, iPhone 12는 정상. donmccurdy: PNG·JPEG는 디스크보다 메모리 비용이 훨씬 크고, 오래된 iOS는 VRAM 한도가 "as low as 500 MB"일 수도 있다(확실치 않다고 함) [관행: three.js forum 46356, 2022-12]
- 실기기 fps 실측은 못 찾았다. TalkingHead는 데스크톱 브라우저와 iPad에서 시험했다고만 적고, 기본 modelFPS 30, modelPixelRatio 1(×devicePixelRatio) [관행: TalkingHead README·`talkinghead.mjs`]. Azure 블렌드셰이프 55개를 매 프레임 넣은 앱은 데스크톱·모바일 부드럽고 Quest 2만 느렸으며, 원인은 React 상태를 매 프레임 바꾼 것 [관행: three.js forum 61681, 2024-02]
- 2~3명: 같은 GLB를 복제하면 geometry·텍스처·모프 텍스처를 공유하고 influences·뼈만 따로 [공식: WeakMap 키가 geometry + 추론]. 서로 다른 캐릭터면 메모리·정점 작업이 사람 수만큼 늘고, 드로콜은 재질 수×사람(mpfb.glb 기준 8×3=24) [추론]. 화면 픽셀 작업은 사람 수보다 화면에서 차지하는 넓이에 비례 [추론]
- WebGL 컨텍스트는 하나로: TalkingHead는 인스턴스마다 렌더러를 만들어 여러 명이 어려웠고 v1.6에 avatarOnly 모드(외부 장면·루프)를 넣었다. EdgeSpeaker가 2명 장면에 사용 [관행: TalkingHead 이슈 #125, README Appendix H]. 생성·dispose 반복 시 Context Lost·메모리 증가 보고 → 인스턴스를 재사용하라는 답 [관행: 이슈 #150, 2025-11]

## 3. 실제로 쓰는 줄이는 방법
- 텍스처: KTX2는 GPU 메모리에서도 압축 상태로 남는다. 예제 모델 GPU 96MB → 21MB. 기본색은 ETC1S, 노멀·ORM은 UASTC 권장 [공식: Khronos KTX Artist Guide]. three.js KTX2Loader가 기기에 맞는 ASTC·ETC2 등으로 바꾼다 [공식: KTX2Loader.js]. WebP(TalkingHead 권장 명령)는 내려받기만 줄이고 GPU에서는 RGBA로 풀린다 [추론: Artist Guide + forum 46356]
- 도구: gltf-transform `inspect`(GPU 크기 확인)·`resize`·`etc1s`·`uastc`·`meshopt`·`prune`·`dedup`·`join`·`simplify` [공식: gltf-transform.dev/cli]. TalkingHead 예: `optimize --compress meshopt --texture-compress webp` [관행]
- 모프 줄이기: 필요 없는 shape key를 Blender에서 지우거나 음소거하면 안 나간다 [공식: skip_sk]. "Shape Key Normals"를 끄면 모프 텍스처가 반으로 준다 [공식: Blender 옵션 + WebGLMorphtargets vertexDataCount]. 속눈썹·눈썹에 옮겨진 표정 키는 깜빡임 등 몇 개만 남긴다 [추론]
- 예: 몸 35타깃·위치만이면 6.6MB, 속눈썹 깜빡임 2개면 0.5MB [추론: 같은 계산식]
- 폴리곤: 속눈썹·눈썹 고밀도 메시(합 4.3만 삼각형)가 몸보다 무겁다 → 낮은 폴리 버전이나 텍스처로 [추론: 실측]. TalkingHead 작성자는 느린 기기에 RPM `lod=1`(삼각형 50%)·`textureAtlas=512`(드로콜 감소)를 권했고, 모프 타깃은 립싱크에 필요해 모두 남기라고 했다 [관행: TalkingHead 이슈 #26, 2024-04. RPM 문서는 서비스 종료로 접속 불가]
- 화면 해상도: three.js 매뉴얼은 setPixelRatio(devicePixelRatio)를 "strongly NOT RECOMMENDED"라 하고, 무거운 앱은 1배로 그리는 편이 낫다고 한다 [공식: three.js manual responsive]. Convai는 프레임이 밀리면 픽셀 비율부터 낮춘다 [관행]
- 필요할 때만 그리기 [공식: three.js manual rendering-on-demand]. 우리는 깜빡임·숨쉬기가 늘 돌아서 완전 정지는 안 되고, 30fps 제한이 현실적 [관행: TalkingHead 기본 30 + 추론]
- 장면 전환: 렌더러 하나를 계속 쓰고, 캐릭터 GLB를 캐시해 반복 load/dispose를 피한다 [추론: WebKit 261685 + TalkingHead #150]

## 4. Azure ko-KR 비셈 → 입 모양 매핑
- ko-KR은 "Viseme ID"만, 블렌드셰이프는 en-US·zh-CN만 [공식: MS Learn language-support Visemes 표, 2026-11-30 갱신]. ID는 0~21의 22개, AudioOffset은 100ns 단위 [공식: how-to-speech-synthesis-viseme]
- 한국어 음소별 ID 표가 있다: ㅏa→2, ㅓʌ→1, ㅗo→8, ㅜu→7, ㅡɯ·ㅣi→6, ㅐㅔ→4, ㅂㅃㅍㅁ→21, ㄷㄸㅌㄴㄹ(ɾ)→19, ㄱㄲㅋㅇ(ŋ)→20, ㅅㅆ→15, ㅈㅉㅊ→19+16, ㅎ→12, ㄹ(l)→14, 이중모음은 두 ID(예 ㅘ 7,2) [공식: speech-ssml-phonetic-sets ko-KR]. 즉 한국어는 0,1,2,4,6,7,8,12,14,15,16,19,20,21만 나온다 [추론: 표 집계]
- TalkingHead의 Azure→Oculus 매핑(코드에 "TODO: Check this conversion again!"): 0 sil, 1·2 aa, 3 O, 4 E, 5 E(다른 예제는 RR), 6 I, 7 U, 8 O, 9 aa/O, 10 O, 11 I, 12 kk, 13 RR, 14 nn, 15 SS, 16 SS(다른 예제는 CH), 17 TH, 18 FF, 19 DD, 20 kk, 21 PP [관행: TalkingHead `index.html` 788행, `examples/azure-audio-streaming.html` 304행]
- 이 매핑을 쓰면 한국어에서 ㅏ와 ㅓ가 같은 aa가 된다 [추론]. MPFB에는 Azure ID와 1:1인 visemes01(22개, 이름 끝 숫자 = ID: aa_ah_ax_01, aa_02, …, p_b_m_21, sil_00)도 있다 [공식: mpfb2 `faceservice.py`, release 2.0.15 노트]. 둘 다 넣으면 타깃이 늘어나므로 하나만 고른다 [추론]
- 음성 주의: HD 음성(Dragon HD, Dragon HD Omni)은 `mstts:viseme` SSML을 지원하지 않는다 [공식: high-definition-voices]. ko-KR 목록에는 표준 음성(SunHi, InJoon 등)과 DragonHD·MAI-Voice-2(미리보기) 음성이 있다 [공식]. HD 음성이 VisemeReceived(ID) 이벤트를 주는지는 문서에 없다 → 표준 음성으로 시험 [추론]

## 확인 못 한 것
- 중급 휴대폰에서 MPFB급 캐릭터 1~3명의 fps·메모리 실측(공개 자료 없음)
- iOS Safari 탭별 메모리·VRAM 한도 숫자(Apple 공개 안 함), iPhone의 MAX_VERTEX_UNIFORM_VECTORS 값
- ko-KR HD 음성의 비셈 ID 이벤트 여부, 실제 이벤트 시간 정확도
- MPFB faceunits01·visemes02가 실사풍 얼굴에서 쓸 만한 품질인지(TalkingHead #171: 일부 비셈에서 치아가 덜 벌어짐)
- Blender 공식 매뉴얼 페이지 본문(403). 같은 저장소 원본으로 대신 확인
