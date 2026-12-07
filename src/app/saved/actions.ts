"use server";

// 하트로 저장·빼기, 저장함 '모두 지우기'. 로그인이 풀렸으면 "login"을 돌려 로그인 창을 다시 연다
import { isUuid } from "@/lib/saved";
import { addSave } from "@/lib/saves-db";
import { userDb } from "@/lib/supabase/server";

export type SaveResult = "ok" | "login" | "error";

async function signedIn() {
  const db = await userDb();
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { db, userId } : null;
}

export async function saveItem(itemId: string): Promise<SaveResult> {
  const s = await signedIn();
  if (!s) return "login";
  return (await addSave(s.db, s.userId, itemId)) ? "ok" : "error";
}

export async function unsaveItem(itemId: string): Promise<SaveResult> {
  const s = await signedIn();
  if (!s) return "login";
  if (!isUuid(itemId)) return "error";
  const { error } = await s.db.from("saves").delete().eq("user_id", s.userId).eq("item_id", itemId);
  return error ? "error" : "ok";
}

/** 저장함의 끝난 항목을 한 번에 뺀다(화면이 보낸 id 중 자기 것만 RLS로 지워짐) */
export async function clearSaved(itemIds: string[]): Promise<SaveResult> {
  const s = await signedIn();
  if (!s) return "login";
  const ids = itemIds.filter(isUuid);
  if (ids.length === 0) return "ok";
  const { error } = await s.db.from("saves").delete().eq("user_id", s.userId).in("item_id", ids);
  return error ? "error" : "ok";
}
