// 소셜 로그인이 끝난 뒤(콜백·테스트 로그인이 같이 씀): 가입 전이면 동의 창(login=consent)으로, 가입했으면
// 로그인 전에 누른 항목을 저장하고 돌아간다. 돌아간 화면은 주소의 login=done·saved=1·failed·consent를 보고 알림·창을 띄운다
import type { CompleteLoginDeps } from "@/lib/complete-login";
import { loginReturnPath } from "@/lib/login-notices";
import { safeNext, withParam } from "@/lib/saved";
import { addSave } from "@/lib/saves-db";
import { hasJoined, markPending, type userDb } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof userDb>>;

/** 로그인 마무리에 쓰는 실제 DB 동작. 가입(auth/actions.ts join)의 completeLogin에도 그대로 넣는다 */
export function loginDeps(db: Db): CompleteLoginDeps {
  return {
    userId: async () => (await db.auth.getClaims()).data?.claims?.sub ?? null,
    recordConsent: async (userId, termsVersion) => {
      // 같은 판에 다시 동의하면 처음 기록을 그대로 둔다. supabase-js는 DB 오류를 throw하지 않고 error로 돌려준다
      const { error } = await db
        .from("consents")
        .upsert(
          { user_id: userId, terms_version: termsVersion },
          { onConflict: "user_id,terms_version", ignoreDuplicates: true },
        );
      return !error;
    },
    addSave: (userId, itemId) => addSave(db, userId, itemId),
    signOut: async () => {
      await db.auth.signOut({ scope: "local" });
    },
  };
}

export async function finishLogin(params: URLSearchParams, db: Db) {
  const deps = loginDeps(db);
  const next = safeNext(params.get("next"));
  const claims = (await db.auth.getClaims()).data?.claims;
  const userId = claims?.sub;
  // 가입했는지 읽지 못하면 동의 없이 저장되지 않게 로그인을 취소한다
  const joined = userId ? await hasJoined(db, userId).catch(() => null) : null;
  if (!userId || joined === null) {
    await deps.signOut();
    return withParam(next, "login", "failed");
  }
  // 저장하려던 항목은 화면이 이 탭에 기억해 두었다가(login-item.ts) 동의할 때 함께 보낸다.
  // attempt는 동의 창이 어느 로그인의 것인지: 다른 탭에서 계정이 바뀌면 그 계정을 건드리지 않게 join·leave가 견준다.
  // 주소는 접속 기록에 남으므로 회원 번호가 아니라 로그인할 때마다 새로 생기는 세션 번호를 쓴다
  if (!joined) {
    const attempt = String(claims?.session_id);
    await markPending(attempt);
    return withParam(withParam(next, "login", "consent"), "attempt", attempt);
  }
  const save = params.get("save");
  // 저장하지 못했으면(항목이 내려감 등) 하트가 빈 채로 돌아간다
  const saved = save ? await deps.addSave(userId, save) : false;
  return loginReturnPath(next, saved);
}
