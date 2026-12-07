// 피드·상세·지역 목록을 DB에서 읽는다(서버에서만). 줄 모양과 규칙은 feed.ts
import { cacheLife } from "next/cache";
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
  regionFilter,
  toFeedItem,
} from "./feed";
import type { FeedItem } from "./item";
import { buildSidoList, type Region, type Sido } from "./regions";
import { publicDb } from "./supabase/clients";
import { userDb } from "./supabase/server";

export type FeedPage = { items: FeedItem[]; next: string | null };

export const parseCategory = (value: unknown): CategorySlug | null =>
  isCategory(
    value,
    CATEGORIES.map((c) => c.slug),
  )
    ? value
    : null;

export type FeedFilter = { category: CategorySlug | null; region: Region };

export async function getFeedPage({
  category,
  region,
  cursor,
}: FeedFilter & { cursor?: string | null }): Promise<FeedPage> {
  let query = publicDb().from("items").select(FEED_COLUMNS).or(notEnded());
  if (category) query = query.eq("category", category);
  const place = regionFilter(region);
  if (place) query = query.or(place);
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

export async function countFeed({ category, region }: FeedFilter) {
  let query = publicDb().from("items").select("id", { count: "exact", head: true }).or(notEnded());
  if (category) query = query.eq("category", category);
  const place = regionFilter(region);
  if (place) query = query.or(place);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** 상세 한 건. 로그인 쿠키로 읽어, 저장한 사람은 끝난·사라진 항목도 저장함에서 연다(RLS 두 번째 규칙) */
export async function getItem(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data, error } = await (await userDb()).from("items").select(DETAIL_COLUMNS).eq("id", id).maybeSingle();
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

/** 지역 고르기 목록(DB regions). 행정구역이 바뀔 때만 달라지므로 캐시한다(지역 표를 고친 뒤 한 시간 안에 반영) */
export async function getSidoList(): Promise<Sido[]> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await publicDb().from("regions").select("sido_code, sido_name, sigungu_code, sigungu_name");
  if (error) throw new Error(error.message);
  return buildSidoList(data ?? []);
}
