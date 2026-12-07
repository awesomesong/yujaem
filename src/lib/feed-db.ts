// 피드·상세를 DB에서 읽는다(서버에서만). 줄 모양과 규칙은 feed.ts
import { CATEGORIES, type CategorySlug } from "./categories";
import {
  afterCursor,
  DETAIL_COLUMNS,
  type DetailRow,
  decodeCursor,
  encodeCursor,
  FEED_COLUMNS,
  FEED_PAGE,
  type ItemRow,
  isCategory,
  notEnded,
  toFeedItem,
} from "./feed";
import type { FeedItem } from "./item";
import { publicDb } from "./supabase/clients";

export type FeedPage = { items: FeedItem[]; next: string | null };

export const parseCategory = (value: unknown): CategorySlug | null =>
  isCategory(
    value,
    CATEGORIES.map((c) => c.slug),
  )
    ? value
    : null;

export async function getFeedPage({
  category,
  cursor,
}: {
  category: CategorySlug | null;
  cursor?: string | null;
}): Promise<FeedPage> {
  let query = publicDb().from("items").select(FEED_COLUMNS).or(notEnded());
  if (category) query = query.eq("category", category);
  const after = decodeCursor(cursor);
  if (after) query = query.or(afterCursor(after));
  // 하나 더 읽어 다음 쪽이 있는지 본다
  const { data, error } = await query
    .order("listed_on", { ascending: false })
    .order("id")
    .limit(FEED_PAGE + 1);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as ItemRow[];
  const page = rows.slice(0, FEED_PAGE);
  return {
    items: page.map(toFeedItem),
    next: rows.length > FEED_PAGE ? encodeCursor(page[page.length - 1]) : null,
  };
}

export async function countFeed(category: CategorySlug | null) {
  let query = publicDb().from("items").select("id", { count: "exact", head: true }).or(notEnded());
  if (category) query = query.eq("category", category);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getItem(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data, error } = await publicDb().from("items").select(DETAIL_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as DetailRow;
  return {
    ...toFeedItem(row),
    timeText: row.time_text,
    targetText: row.target_text,
    originalUrl: row.original_url,
    originalSite: row.original_site,
    credit: row.sources?.credit ?? row.original_site,
  };
}
