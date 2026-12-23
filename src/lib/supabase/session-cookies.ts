// 로그인 세션 토큰이 든 쿠키만 고른다(탈퇴 뒤 정리용: withdraw/actions.ts clearWithdrawnSession).
// 쿠키 값은 풀어 읽지 않고 이름으로만 고른다. 누구 세션인지는 getClaims로 판단한다(withdraw.ts withdrawnSessionCleanup).
// signOut을 쓰지 않는 까닭: auth-js의 _removeSession이 removeAllPKCEVerifiers까지 불러
// (node_modules/.pnpm/@supabase+auth-js@2.120.0/node_modules/@supabase/auth-js/dist/main/GoTrueClient.js 4495-4497),
// 그사이 다른 탭에서 시작한 소셜 로그인의 PKCE 확인 값 쿠키(…-code-verifier)까지 지워 그 로그인이 실패한다.
//
// 쿠키 이름 규칙(@supabase/ssr 0.12.7 · auth-js 2.120.0):
// - 세션 키: `sb-<SUPABASE_URL 호스트 첫 마디>-auth-token`
//   (node_modules/@supabase/supabase-js/dist/index.mjs 758, cookieOptions.name을 주지 않으므로 이 기본값. cookie-options.ts)
// - 값이 길면 `<키>.0`, `<키>.1`…로 쪼갠다(node_modules/@supabase/ssr/dist/main/utils/chunker.js 63, 조각 판별은 같은 파일 9-19 isChunkLike)
// - 사용자 정보 키 `<키>-user`(GoTrueClient.js 4497. 이 앱은 userStorage를 쓰지 않아 보통 없지만 세션의 일부라 같이 지운다)
// - PKCE 확인 값: `<키>-code-verifier`, `<키>-flow-<id>-code-verifier`, `<키>-flows-code-verifier`
//   (auth-js dist/main/lib/helpers.js 303·305·340). 모두 `-code-verifier`로 끝나고 조각 이름도 `<그 이름>.N`이라 아래 판별에 걸리지 않는다

/** SUPABASE_URL로 세션 쿠키의 키를 만든다(supabase-js 기본 storageKey와 같은 식) */
export function authStorageKey(supabaseUrl: string) {
  return `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;
}

const CHUNK = /^(.*)\.(0|[1-9][0-9]*)$/;

/** 세션 토큰(조각 포함)·사용자 정보 쿠키인지. code-verifier와 다른 쿠키는 아니다 */
export function isSessionCookie(name: string, storageKey: string) {
  const base = name.match(CHUNK)?.[1] ?? name;
  return base === storageKey || base === `${storageKey}-user`;
}

/** 쿠키 이름 목록에서 지울 세션 쿠키만 고른다(중복 없이) */
export function sessionCookieNames(names: Iterable<string>, storageKey: string) {
  return [...new Set([...names].filter((n) => isSessionCookie(n, storageKey)))];
}
