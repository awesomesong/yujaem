// 로그인이 끝난 뒤: 로그인 전에 누른 항목을 저장하고 돌아갈 주소를 정한다(콜백·테스트 로그인이 같이 씀).
// 돌아간 화면은 주소의 login=done·saved=1을 보고 알림을 띄운다

import { loginReturnPath } from "@/lib/login-notices";
import { safeNext } from "@/lib/saved";
import { addSave } from "@/lib/saves-db";
import type { userDb } from "@/lib/supabase/server";

export async function finishLogin(params: URLSearchParams, db: Awaited<ReturnType<typeof userDb>>) {
  const next = safeNext(params.get("next"));
  const save = params.get("save");
  if (!save) return loginReturnPath(next, false);
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  const saved = userId ? await addSave(db, userId, save) : false;
  // 저장하지 못했으면(항목이 내려감 등) 하트가 빈 채로 돌아간다
  return loginReturnPath(next, saved);
}
