// 로그인 쿠키를 쓰는 Supabase 클라이언트(서버 컴포넌트·서버 액션·라우트 핸들러)
// https://supabase.com/docs/guides/auth/server-side/nextjs
// 키는 clients.ts와 같은 publishable 키. RLS가 auth.uid()로 자기 줄만 열어 준다
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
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

const PENDING_COOKIE = "yujaem_pending";

export type SessionUser = { id: string; account: AccountInfo };

/**
 * 가입했는지: 약관 동의 기록이 하나라도 있으면 가입한 회원이다(판은 보지 않는다. 약관이 바뀌어도 회원을 막지 않음).
 * DB 오류면 throw: 모르는 채로 가입한 것으로 보면 동의 없이 저장될 수 있다
 */
export async function hasJoined(db: SupabaseClient<Database>, userId: string) {
  const { data, error } = await db.from("consents").select("user_id").eq("user_id", userId).limit(1);
  if (error) throw new Error(error.message);
  return data.length > 0;
}

/**
 * 이 기기에서 아직 동의하지 않은 로그인(세션 번호)의 표시. 동의 창을 연 로그인에 쓰고(finish-login.ts), 동의하면 지운다(actions.ts join).
 * 동의 창을 둔 채 떠난 공용 기기가, 다른 기기에서 가입했다고 로그인된 화면으로 바뀌지 않게 한다
 */
export async function markPending(sessionId: string | null) {
  // 세션 쿠키보다 먼저 사라지지 않게 같은 수명(@supabase/ssr 기본 400일)
  const maxAge = sessionId ? 60 * 60 * 24 * 400 : 0;
  (await cookies()).set(PENDING_COOKIE, sessionId ?? "", { ...sessionCookieOptions(), maxAge });
}

/**
 * 로그인 확인을 한곳에서 한다. 화면(currentUser)과 서버 액션(saved/actions.ts signedIn)이 함께 쓴다.
 * 토큰을 검증하는 getClaims를 쓴다(getSession은 쿠키를 그대로 믿음) https://supabase.com/docs/reference/javascript/auth-getclaims
 * 비대칭 서명 토큰이면 getClaims는 서버에 묻지 않고 서명만 확인해, 계정이 지워졌어도 토큰이 끝날 때까지 로그인으로 본다.
 * 그래서 탈퇴 액션이 남긴 표시와 같은 계정이면 로그인 없음으로 본다(withdraw.ts WITHDRAWN_COOKIE·signedInUserId).
 * 탈퇴 뒤 세션 쿠키 정리(clearWithdrawnSession)가 실패해도 다른 탭의 하트가 '저장하지 못했어요'가 아니라 로그인 창으로 이어진다.
 * 약관에 동의하지 않은 가입 전 계정(hasJoined)과 이 기기에서 동의하지 않은 로그인(markPending)도 로그인 없음으로 본다.
 * 레이아웃과 화면이 같은 요청에서 함께 부르므로 React cache로 조회를 한 번으로 줄인다(node_modules/next/dist/docs/app/guides/data-security.md)
 */
export const signedInDb = cache(async () => {
  const db = await userDb();
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  const store = await cookies();
  const userId = signedInUserId(store.get(WITHDRAWN_COOKIE)?.value, claims?.sub);
  if (!claims || !userId || store.get(PENDING_COOKIE)?.value === claims.session_id) return null;
  if (!(await hasJoined(db, userId))) return null;
  return { db, userId, claims };
});

/** 로그인한 사람(signedInDb로 확인) */
export async function currentUser(): Promise<SessionUser | null> {
  const s = await signedInDb();
  return s ? { id: s.userId, account: accountInfo(s.claims) } : null;
}
