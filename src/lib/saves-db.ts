// 저장(saves)을 DB에서 읽고 쓴다(서버에서만). 규칙은 docs/tech/collection.md 5·6절
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../supabase/database.types";
import { FEED_COLUMNS, type ItemRow, toFeedItem } from "./feed";
import { rememberedRegion, withHoldingLines } from "./feed-db";
import { isUuid, type SavedEntry } from "./saved";
import { currentUser, type SessionUser, userDb } from "./supabase/server";

type Db = SupabaseClient<Database>;

/** 보이는(visible) 항목만 새로 저장한다. 이미 있으면 그대로 두고 성공으로 본다 */
export async function addSave(db: Db, userId: string, itemId: string) {
  if (!isUuid(itemId)) return false;
  const { data: item } = await db.from("items").select("id").eq("id", itemId).eq("status", "visible").maybeSingle();
  if (!item) return false;
  const { error } = await db
    .from("saves")
    .upsert({ user_id: userId, item_id: itemId }, { onConflict: "user_id,item_id", ignoreDuplicates: true });
  return !error;
}

/** userId는 하트 상태가 '사용자가 실제로 바뀌었는지' 견주는 데 쓴다(save-state.ts sessionLoaded) */
export type Session = { userId: string; account: SessionUser["account"]; savedIds: string[] } | null;

/** 머리줄·하트가 쓰는 로그인 상태와 저장한 항목 id 전부(카드마다 묻지 않고 한 번에) */
export async function loadSession(): Promise<Session> {
  const user = await currentUser();
  if (!user) return null;
  const { data } = await (await userDb()).from("saves").select("item_id");
  return { userId: user.id, account: user.account, savedIds: (data ?? []).map((r) => r.item_id) };
}

/** 저장함 목록. 끝난·사라진 항목도 RLS 두 번째 규칙으로 읽힌다 */
export async function listSaved(): Promise<SavedEntry[]> {
  const { data, error } = await (await userDb())
    .from("saves")
    .select(`created_at, items(${FEED_COLUMNS}, status)`)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as { created_at: string; items: (ItemRow & { status: string }) | null }[];
  const live = rows.filter((r) => r.items);
  // 책은 장소 줄 대신 기억한 지역의 소장 줄
  const items = await withHoldingLines(
    live.map((r) => toFeedItem(r.items as ItemRow)),
    await rememberedRegion(),
  );
  return live.map((r, i) => ({
    item: items[i],
    savedAt: r.created_at,
    gone: r.items?.status !== "visible",
  }));
}
