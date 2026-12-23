"use server";

// 로그인·가입·로그아웃. 키가 서버에만 있어(NEXT_PUBLIC_ 없음) 소셜 로그인도 서버에서 시작한다
// https://supabase.com/docs/reference/javascript/auth-signinwithoauth
import type { Provider } from "@components/social-symbol";
import type { Provider as SupabaseProvider } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { completeLogin } from "@/lib/complete-login";
import { consentCheck } from "@/lib/consent-check";
import { deleteUnjoined } from "@/lib/delete-account";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { isUuid, safeNext, withParam } from "@/lib/saved";
import { markPending, userDb } from "@/lib/supabase/server";
import { finishLogin, loginDeps } from "./finish-login";
import { testLogin, testLoginEnabled } from "./test-login";

const SUPABASE_PROVIDER: Record<Provider, SupabaseProvider> = {
  kakao: "kakao",
  google: "google",
};

/** 로그인 창의 버튼. 로그인이 끝나면 /auth/callback이 next로 돌려보내고, 가입했으면 save 항목을 저장한다(finish-login.ts) */
export async function signIn(provider: Provider, next: string, saveId: string | null) {
  const params = new URLSearchParams({ next: safeNext(next) });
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
 * 동의 창의 '동의하고 시작하기'. agreedTerms는 동의 창이 보여 준 약관 판(시행일).
 * 창을 연 뒤 약관이 바뀌었으면 기록하지 않고 "terms-changed"를 돌려줘 새 판으로 다시 확인하게 한다.
 * attempt는 동의 창을 연 로그인(finish-login.ts). 다른 탭에서 다시 로그인했으면 아무것도 하지 않고 "changed"를 돌려준다.
 * 그 밖에는 동의 기록 → 저장 → 돌아갈 주소(complete-login.ts). 로그인하지 않았으면 login=failed로 돌아가 로그인 창이 열린다
 */
export async function join(
  attempt: string | null,
  next: string,
  saveId: string | null,
  agreedTerms: string,
): Promise<"terms-changed" | "changed"> {
  if (consentCheck(agreedTerms, TERMS_VERSION) === "terms-changed") return "terms-changed";
  const params = new URLSearchParams({ next: safeNext(next), terms: agreedTerms });
  if (isUuid(saveId)) params.set("save", saveId);
  const db = await userDb();
  const claims = (await db.auth.getClaims()).data?.claims;
  if (claims && claims.session_id !== attempt) return "changed";
  const to = await completeLogin(params, TERMS_VERSION, loginDeps(db));
  await markPending(null);
  // 가입은 DB만 바꾸고 쿠키는 그대로라, 이것이 없으면 Next가 레이아웃을 다시 받지 않아 머리줄·하트가 로그인 전으로 남는다
  refresh();
  redirect(to);
}

/**
 * 동의 창을 닫음: 가입 전 계정이면 계정을 지운다(카카오 연결도 끊음). 이 기기를 로그아웃해야 하면 그 계정을 돌려준다.
 * 로그아웃은 탈퇴처럼 화면이 clearWithdrawnSession으로 따로 한다: 지우기를 기다리는 사이 다른 탭에서 한 로그인을 지우지 않게.
 * attempt는 동의 창을 연 로그인. 다른 탭에서 다시 로그인했으면 새 계정을 건드리지 않고, 다른 탭에서 이미 가입했으면 로그인을 그대로 둔다.
 * 지우기에 실패해도 남은 계정은 하루 한 번 정리 작업(api/cron/clean-unjoined)이 지운다
 */
export async function leave(attempt: string): Promise<string | null> {
  const claims = (await (await userDb()).auth.getClaims()).data?.claims;
  if (claims?.session_id !== attempt) return null;
  const left = await deleteUnjoined(claims.sub, "0 seconds").catch(() => true);
  return left ? claims.sub : null;
}

/**
 * 이 기기만 로그아웃한다(기본값 global은 모든 기기). local은 세션을 먼저 지워 Supabase 요청이 실패해도 쿠키가 지워진다
 * https://supabase.com/docs/guides/auth/signout
 */
export async function signOut() {
  await (await userDb()).auth.signOut({ scope: "local" });
}
