"use server";

// 로그인·로그아웃. 키가 서버에만 있어(NEXT_PUBLIC_ 없음) 소셜 로그인도 서버에서 시작한다
// https://supabase.com/docs/reference/javascript/auth-signinwithoauth
import type { Provider } from "@components/social-symbol";
import type { Provider as SupabaseProvider } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { consentCheck } from "@/lib/consent-check";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { isUuid, safeNext, withParam } from "@/lib/saved";
import { userDb } from "@/lib/supabase/server";
import { finishLogin } from "./finish-login";
import { testLogin, testLoginEnabled } from "./test-login";

const SUPABASE_PROVIDER: Record<Provider, SupabaseProvider> = {
  kakao: "kakao",
  google: "google",
};

/**
 * 로그인 창의 버튼. 로그인이 끝나면 /auth/callback이 next로 돌려보내고, save가 있으면 그 항목을 저장한다.
 * agreedTerms는 로그인 창이 보여 주고 동의받은 약관 판(시행일). 없으면 시작하지 않는다.
 * 지금 판과 다르면(창을 연 뒤 약관이 바뀜) 시작하지 않고 { termsChanged: 지금 판 }을 돌려준다: 화면은 새로 불러오지 않고
 * 그 판으로 바꾼 뒤 체크를 풀어 다시 확인하게 한다(깜박임 없음). 동의한 판은 terms로 넘겨 콜백이 기록한다
 */
export async function signIn(
  provider: Provider,
  next: string,
  saveId: string | null,
  agreedTerms: string | null,
): Promise<{ termsChanged: string }> {
  const check = consentCheck(agreedTerms, TERMS_VERSION);
  if (check === "terms-changed") return { termsChanged: TERMS_VERSION };
  if (check === "failed") redirect(withParam(safeNext(next), "login", "failed"));
  const params = new URLSearchParams({ next: safeNext(next), terms: TERMS_VERSION });
  if (isUuid(saveId)) params.set("save", saveId);
  const db = await userDb();

  if (testLoginEnabled()) {
    await testLogin(db, provider);
    redirect(await finishLogin(params, db));
  }

  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await db.auth.signInWithOAuth({
    provider: SUPABASE_PROVIDER[provider],
    options: { redirectTo: `${origin}/auth/callback?${params}` },
  });
  if (error || !data.url) redirect(withParam(safeNext(next), "login", "failed"));
  redirect(data.url);
}

/**
 * 이 기기만 로그아웃한다(기본값 global은 모든 기기). local은 세션을 먼저 지워 Supabase 요청이 실패해도 쿠키가 지워진다
 * https://supabase.com/docs/guides/auth/signout
 */
export async function signOut() {
  await (await userDb()).auth.signOut({ scope: "local" });
}
