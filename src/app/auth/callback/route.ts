// 소셜 로그인에서 돌아오는 주소. 코드를 세션으로 바꾸고(쿠키에 저장) 원래 화면으로 보낸다. 취소·실패면 그 이유와 함께 로그인 창을 다시 연다
// https://supabase.com/docs/guides/auth/social-login/auth-google (서버 콜백 예시)
import { type NextRequest, NextResponse } from "next/server";
import { loginFailure } from "@/lib/login-notices";
import { safeNext, withParam } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
import { finishLogin } from "../finish-login";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const params = url.searchParams;
  const db = await userDb();
  const code = params.get("code");
  const to =
    code && !(await db.auth.exchangeCodeForSession(code)).error
      ? await finishLogin(params, db)
      : withParam(safeNext(params.get("next")), "login", loginFailure(params));
  return NextResponse.redirect(new URL(to, url.origin));
}
