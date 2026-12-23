"use server";

// 하트로 저장·빼기, 저장함 '모두 지우기'. 로그인이 풀렸으면 "login"을 돌려 로그인 창을 다시 연다
import { isUuid } from "@/lib/saved";
import { addSave } from "@/lib/saves-db";
import { signedInDb } from "@/lib/supabase/server";

/** changed: 누른 뒤 다른 탭에서 계정이 바뀌었다. 아무것도 바꾸지 않았으니 화면이 새 계정으로 다시 불러온다 */
export type SaveResult = "ok" | "login" | "changed" | "error";

/**
 * 로그인 확인은 화면과 같은 곳(supabase/server.ts signedInDb)에서 한다. userId는 하트를 누를 때 화면이 보던 계정:
 * 요청이 차례를 기다리는 사이 다른 탭에서 계정이 바뀌면, 이전 사람이 누른 것으로 새 계정의 찜을 바꾸지 않는다.
 * userId는 견주는 데만 쓰고, 바꾸는 줄은 늘 지금 로그인한 계정의 것이다
 */
async function signedInAs(userId: string) {
  const s = await signedInDb();
  if (!s) return "login";
  return s.userId === userId ? s : "changed";
}

export async function saveItem(userId: string, itemId: string): Promise<SaveResult> {
  const s = await signedInAs(userId);
  if (typeof s === "string") return s;
  return (await addSave(s.db, s.userId, itemId)) ? "ok" : "error";
}

export async function unsaveItem(userId: string, itemId: string): Promise<SaveResult> {
  const s = await signedInAs(userId);
  if (typeof s === "string") return s;
  if (!isUuid(itemId)) return "error";
  const { error } = await s.db.from("saves").delete().eq("user_id", s.userId).eq("item_id", itemId);
  return error ? "error" : "ok";
}

/** 저장함의 끝난 항목을 한 번에 뺀다(화면이 보낸 id 중 자기 것만 RLS로 지워짐) */
export async function clearSaved(userId: string, itemIds: string[]): Promise<SaveResult> {
  const s = await signedInAs(userId);
  if (typeof s === "string") return s;
  const ids = itemIds.filter(isUuid);
  if (ids.length === 0) return "ok";
  const { error } = await s.db.from("saves").delete().eq("user_id", s.userId).in("item_id", ids);
  return error ? "error" : "ok";
}
