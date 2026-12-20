# 약관 페이지, 로그인 체크 상자, 회원 탈퇴 만드는 법

기준일 2026-12-19. 만드는 순서 11(`docs/spec.md`)을 만들기 전 조사. 공식 문서와 지금 코드를 열어 확인했다.

## 1. `/terms`·`/privacy` 페이지
- 원본은 `docs/legal/terms.md`·`privacy.md` 하나로 둔다. 화면용 글을 따로 쓰면 두 벌이 어긋난다
- Turbopack은 파일을 문자열로 가져오는 모듈 형식 `raw`(=`text`)를 기본으로 지원하고, import 하나에만 거는 import attributes(`turbopackModuleType`)도 된다. 새 라이브러리가 필요 없다: `node_modules/next/dist/docs/app/api-reference/config/next-config-js/turbopack.md`("Available module types", "Inline loader configuration with import attributes")
- 공식 MDX 방법(`@next/mdx` 등 4개 패키지)은 `docs/tech/stack.md`에 없는 의존성이 늘어난다: `node_modules/next/dist/docs/app/guides/mdx.md`
- 두 문서가 쓰는 마크다운은 제목, 문단, 목록(한 단계 들여쓰기), 표, 굵게뿐이라 작은 변환 함수로 충분하다 [추론]. 주소(https://…)는 링크로 바꾼다
- 공개 위치(개인정보위 작성지침 2026.4. 17·88쪽): 로그인하지 않아도 첫 화면에서 바로 찾을 수 있게, 이름은 "개인정보 처리방침", 굵기나 색으로 이용약관과 구분. 첫 화면이 계속 내려가는 피드라 바닥글만으로는 찾기 어려우면 메뉴나 로그인 영역에도 둔다
- 구글 OAuth 안내도 처리방침을 앱 첫 화면에 링크하라고 한다: https://support.google.com/cloud/answer/13806988

## 2. 로그인 체크 상자
- 지금: 로그인 창 아래 한 줄 "계속하면 이용약관과 개인정보처리방침에 동의하게 돼요"(`src/components/login-sheet.tsx`). DESIGN.md LoginSheet에는 '만 14세 이상' 문구가 들어간 판이 적혀 있어 코드와 다르다
- 두 번의 Codex 검토가 체크 상자 두 개("만 14세 이상입니다", "이용약관에 동의합니다")를 권했다. 처리방침은 동의 대상이 아니라 '확인'으로 쓴다(작성지침 13쪽). 카카오 사진 선택 동의는 카카오 화면에서 받으므로 유잼 창에 섞지 않는다
- 로그인은 카카오·구글 화면으로 넘어가기 전에 서버 액션 `signIn`이 시작한다(`src/app/auth/actions.ts`). 그래서 체크하지 않으면 버튼을 막고, 서버 액션에도 동의 값을 넘겨 확인할 수 있다
- 체크 상자 부품은 이미 쓰는 `radix-ui` 패키지에 Checkbox가 있다: https://www.radix-ui.com/primitives/docs/components/checkbox
- 동의 기록(약관 버전·시각)을 남기면 나중에 동의를 증명하기 쉽다. 남기면 처리방침 1-1절에 항목·목적·기간을 더해야 한다

## 3. 회원 탈퇴
- Supabase: 계정을 지우려면 `auth.admin.deleteUser()`. 비밀 키가 필요하고 서버에서만 부른다. `auth.users` 줄이 지워지면 `auth.sessions`도 함께 지워져 새 토큰을 받지 못한다. 이미 받은 접근 토큰은 만료(보통 1시간)까지 남는다: https://supabase.com/docs/guides/auth/managing-user-data (Deleting users) · https://supabase.com/docs/reference/javascript/auth-admin-deleteuser
- 우리 표: `saves.user_id`는 `auth.users`를 `on delete cascade`로 가리켜 저장도 함께 지워진다(`supabase/migrations/20261211000000_saves.sql`)
- `docs/tech/stack.md`는 비밀 키를 "수집 작업에서만" 쓴다고 정했다. 탈퇴에 쓰려면 이 줄부터 바꾼다
- 카카오: "서비스는 반드시 탈퇴 과정에 연결 해제 요청을 포함해 앱과 사용자의 연결을 끊어야 합니다", 탈퇴 시 회원번호까지 복구 불가능하게 파기: https://developers.kakao.com/docs/latest/ko/kakaologin/common (회원 탈퇴, 이용 정책). 연결 해제는 `POST https://kapi.kakao.com/v1/user/unlink`, 액세스 토큰 또는 앱 어드민 키 + `target_id_type=user_id`·`target_id=회원번호`: https://developers.kakao.com/docs/latest/ko/kakaologin/rest-api (연결 해제)
- Supabase는 카카오 액세스 토큰을 따로 보관하지 않으므로 어드민 키 방식을 쓴다 [추론]. 카카오 회원번호는 Supabase 계정의 연결 정보(identities)에 있다. 어드민 키는 새 비밀값이라 서버 환경 변수로만 둔다
- 구글은 탈퇴 때 연결 해제를 요구하는 문서를 찾지 못했다. 이용자는 구글 계정 설정에서 앱 연결을 직접 끊을 수 있다

## 확인하지 못한 것
- 다시 로그인할 때 Supabase가 `user_metadata`의 우리 값(동의 기록)을 지우는지. 그래서 동의 기록은 따로 표에 두는 안을 권한다
- 카카오 연결 해제가 실패했을 때 카카오가 정한 처리
- 비슷한 국내 서비스의 체크 상자 문구와 배치(이번에는 찾지 않음, 시안 단계에서 레퍼런스 조사)
