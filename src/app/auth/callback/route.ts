// 소셜 로그인에서 돌아오는 주소. 코드를 세션으로 바꾸고(쿠키에 저장) 원래 화면으로 보낸다
// https://supabase.com/docs/guides/auth/social-login/auth-google (서버 콜백 예시)
import { type NextRequest, NextResponse } from "next/server";
import { loginFailure } from "@/lib/login-notices";
import { safeNext, withParam } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
import { finishLogin } from "../finish-login";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  if (code) {
    const db = await userDb();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(await finishLogin(url.searchParams, db), url.origin));
  }
  // 취소·실패: 원래 화면에서 로그인 창을 다시 열고 이유를 알린다
  return NextResponse.redirect(
    new URL(withParam(safeNext(url.searchParams.get("next")), "login", loginFailure(url.searchParams)), url.origin),
  );
}
