// 로그인 쿠키를 쓰는 Supabase 클라이언트(서버 컴포넌트·서버 액션·라우트 핸들러)
// https://supabase.com/docs/guides/auth/server-side/nextjs
// 키는 clients.ts와 같은 publishable 키. RLS가 auth.uid()로 자기 줄만 열어 준다
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { type AccountInfo, accountInfo } from "@/lib/account-info";
import { signedInUserId, WITHDRAWN_COOKIE } from "@/lib/withdraw";
import type { Database } from "../../../supabase/database.types";
import { sessionCookieOptions } from "./cookie-options";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경 변수가 없음(.env.example)`);
  return value;
}

export async function userDb() {
  // 클라이언트가 만들어질 때 현재 시각을 읽으므로, 요청 시점까지 미룬다(cacheComponents의 사전 렌더링에 들어가지 않게)
  await connection();
  const store = await cookies();
  return createServerClient<Database>(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션은 proxy.ts가 새로 고친다
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {}
      },
    },
  });
}

export type SessionUser = { id: string; account: AccountInfo };

/**
 * 로그인 확인을 한곳에서 한다. 화면(currentUser)과 서버 액션(saved/actions.ts signedIn)이 함께 쓴다.
 * 토큰을 검증하는 getClaims를 쓴다(getSession은 쿠키를 그대로 믿음) https://supabase.com/docs/reference/javascript/auth-getclaims
 * 비대칭 서명 토큰이면 getClaims는 서버에 묻지 않고 서명만 확인해, 계정이 지워졌어도 토큰이 끝날 때까지 로그인으로 본다.
 * 그래서 탈퇴 액션이 남긴 표시와 같은 계정이면 로그인 없음으로 본다(withdraw.ts WITHDRAWN_COOKIE·signedInUserId).
 * 탈퇴 뒤 세션 쿠키 정리(clearWithdrawnSession)가 실패해도 다른 탭의 하트가 '저장하지 못했어요'가 아니라 로그인 창으로 이어진다
 */
export async function signedInDb() {
  const db = await userDb();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  const userId = signedInUserId((await cookies()).get(WITHDRAWN_COOKIE)?.value, claims?.sub);
  return claims && userId ? { db, userId, claims } : null;
}

/** 로그인한 사람(signedInDb로 확인) */
export async function currentUser(): Promise<SessionUser | null> {
  const s = await signedInDb();
  return s ? { id: s.userId, account: accountInfo(s.claims) } : null;
}
