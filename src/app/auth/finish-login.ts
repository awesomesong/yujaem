// 로그인이 끝난 뒤: 약관 동의를 기록하고, 로그인 전에 누른 항목을 저장하고, 돌아갈 주소를 정한다(콜백·테스트 로그인이 같이 씀).
// 순서와 실패 처리는 src/lib/complete-login.ts. 돌아간 화면은 주소의 login=done·saved=1·failed를 보고 알림·로그인 창을 띄운다
import { completeLogin } from "@/lib/complete-login";
import { TERMS_VERSION } from "@/lib/legal-docs";
import { addSave } from "@/lib/saves-db";
import type { userDb } from "@/lib/supabase/server";

export async function finishLogin(params: URLSearchParams, db: Awaited<ReturnType<typeof userDb>>) {
  return completeLogin(params, TERMS_VERSION, {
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
  });
}
