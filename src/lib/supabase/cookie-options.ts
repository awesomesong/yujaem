// 로그인 쿠키 속성(server.ts·proxy.ts가 같이 씀). @supabase/ssr 기본은 httpOnly: false인데, 그 이유인 브라우저 클라이언트가
// 이 앱에는 없다(https://supabase.com/docs/guides/auth/server-side/advanced-guide). 그래서 화면 스크립트가 토큰을 읽지 못하게 한다
import type { CookieOptionsWithName } from "@supabase/ssr";

export function sessionCookieOptions(): CookieOptionsWithName {
  return { path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" };
}
