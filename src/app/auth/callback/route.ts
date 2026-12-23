// 소셜 로그인에서 돌아오는 주소. 코드를 세션으로 바꾸고(쿠키에 저장) 원래 화면으로 보낸다. 순서는 src/lib/login-callback.ts
// https://supabase.com/docs/guides/auth/social-login/auth-google (서버 콜백 예시)
import { type NextRequest, NextResponse } from "next/server";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { loginCallback } from "@/lib/login-callback";
import { userDb } from "@/lib/supabase/server";
import { finishLogin } from "../finish-login";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const db = await userDb();
  const to = await loginCallback(url.searchParams, TERMS_VERSION, {
    exchange: async (code) => !(await db.auth.exchangeCodeForSession(code)).error,
    finish: () => finishLogin(url.searchParams, db),
  });
  return NextResponse.redirect(new URL(to, url.origin));
}
