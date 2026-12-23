// 피드·상세·지역 목록을 DB에서 읽는다(서버에서만). 줄 모양과 규칙은 feed.ts
import { cacheLife } from "next/cache";
import { cookies } from "next/headers";
import { CATEGORIES, type CategorySlug } from "./categories";
import {
  afterCursor,
  DETAIL_COLUMNS,
  type DetailRow,
  decodeCursor,
  encodeCursor,
  FEED_COLUMNS,
  FEED_PAGE,
  holdingLine,
  type ItemRow,
  isCategory,
  notEnded,
  toFeedItem,
  visibleRegionFilter,
} from "./feed";
import type { FeedItem } from "./item";
import { buildSidoList, pickRegion, REGION_COOKIE, type Region, type Sido, sidosOrNationwide } from "./regions";
import { isUuid } from "./saved";
import { afterSearchCursor, decodeSearchCursor, encodeSearchCursor } from "./search/cursor";
import { linksToOriginal } from "./source-link";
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

/** search가 있으면 검색 결과(찾을 낱말이 비면 조건만으로), 없으면 피드. 검색 조건은 search/resolve.ts가 정한다 */
export type FeedFilter = {
  category: CategorySlug | null;
  region: Region;
  /** 날짜 범위는 행사 기간과 겹치면 걸린다(시작일이 비면 이미 시작, 종료일이 비면 계속 열린 것으로 본다) */
  search?: { terms: string[]; date?: { from: string; to: string } | null } | null;
};

const dateOverlap = (d: { from: string; to: string }) => [
  `starts_on.is.null,starts_on.lte.${d.to}`,
  `ends_on.is.null,ends_on.gte.${d.from}`,
];

export async function getFeedPage({
  category,
  region,
  search = null,
  cursor,
}: FeedFilter & { cursor?: string | null }): Promise<FeedPage> {
  if (search) return searchPage({ category, region, terms: search.terms, date: search.date ?? null, cursor });
  let query = publicDb().from("items").select(FEED_COLUMNS).or(notEnded());
  if (category) query = query.eq("category", category);
  const place = visibleRegionFilter(region);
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
    items: await withHoldingLines(page.map(toFeedItem), region),
    next: rows.length > FEED_PAGE ? encodeCursor(page[page.length - 1]) : null,
  };
}

export async function countFeed({ category, region, search = null }: FeedFilter) {
  let query =
    search && search.terms.length > 0
      ? publicDb().rpc("search_items", { p_terms: search.terms }, { count: "exact", head: true }).or(notEnded())
      : publicDb().from("items").select("id", { count: "exact", head: true }).or(notEnded());
  if (category) query = query.eq("category", category);
  const place = visibleRegionFilter(region);
  if (place) query = query.or(place);
  if (search?.date) for (const d of dateOverlap(search.date)) query = query.or(d);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

type SearchRow = ItemRow & { save_count: number };

/**
 * 검색 한 쪽. 모든 낱말이 제목에 있는 항목(단계 0)을 먼저, 그다음 나머지(단계 1)를 읽고,
 * 단계마다 저장 수 → 등록일 → id 순이다. 단계 0이 쪽을 다 못 채우면 단계 1로 이어 채운다(docs/tech/stack.md '검색').
 * 찾을 낱말이 없으면(조건만) 단계 1 하나로 같은 순서다
 */
async function searchPage({
  category,
  region,
  terms,
  date,
  cursor,
}: {
  category: CategorySlug | null;
  region: Region;
  terms: string[];
  date: { from: string; to: string } | null;
  cursor?: string | null;
}): Promise<FeedPage> {
  const start = decodeSearchCursor(cursor);
  const shown: { row: SearchRow; phase: 0 | 1 }[] = [];
  let more = false;
  for (const phase of [0, 1] as const) {
    if (start && phase < start.phase) continue;
    if (terms.length === 0 && phase === 0) continue;
    const need = FEED_PAGE - shown.length;
    const base =
      terms.length === 0
        ? publicDb().from("items").select(`${FEED_COLUMNS}, save_count`)
        : publicDb()
            .rpc("search_items", { p_terms: terms, p_in_title: phase === 0 })
            .select(`${FEED_COLUMNS}, save_count`);
    let query = base.or(notEnded());
    if (category) query = query.eq("category", category);
    const place = visibleRegionFilter(region);
    if (place) query = query.or(place);
    if (date) for (const d of dateOverlap(date)) query = query.or(d);
    if (start && phase === start.phase) query = query.or(afterSearchCursor(start));
    // 하나 더 읽어 다음이 있는지 본다
    const { data, error } = await query
      .order("save_count", { ascending: false })
      .order("listed_on", { ascending: false })
      .order("id")
      .limit(need + 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as SearchRow[];
    shown.push(...rows.slice(0, need).map((row) => ({ row, phase })));
    if (rows.length > need) {
      more = true;
      break;
    }
  }
  const last = shown.at(-1);
  return {
    items: await withHoldingLines(
      shown.map(({ row }) => toFeedItem(row)),
      region,
    ),
    next: more && last ? encodeSearchCursor(last.phase, last.row) : null,
  };
}

/** 조건에 맞는 항목이 하나라도 있나(추천 문장 거르기). 개수를 세지 않고 한 줄만 읽는다 */
export async function hasAnyItem({ category, region, search = null }: FeedFilter) {
  let query =
    search && search.terms.length > 0
      ? publicDb().rpc("search_items", { p_terms: search.terms }).select("id").or(notEnded())
      : publicDb().from("items").select("id").or(notEnded());
  if (category) query = query.eq("category", category);
  const place = visibleRegionFilter(region);
  if (place) query = query.or(place);
  if (search?.date) for (const d of dateOverlap(search.date)) query = query.or(d);
  const { data, error } = await query.limit(1);
  if (error) throw new Error(error.message);
  return (data ?? []).length > 0;
}

/** 상세 한 건. 로그인 쿠키로 읽어, 저장한 사람은 끝난·사라진 항목도 저장함에서 연다(RLS 두 번째 규칙) */
export async function getItem(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await userDb()).from("items").select(DETAIL_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as DetailRow;
  const item = {
    ...toFeedItem(row),
    creatorText: row.creator_text,
    timeText: row.time_text,
    targetText: row.target_text,
    originalUrl: row.original_url,
    originalSite: row.original_site,
    linksToOriginal: linksToOriginal(
      row.source_id,
      row.check_has_title && row.checked_on !== null && row.check_failures === 0,
    ),
    credit: row.sources?.credit ?? row.original_site,
  };
  if (item.category !== "book") return item;
  // 책: 소장 줄과 '○○에서 보기'는 기억한 지역에서 순위가 가장 높은 도서관(없으면 전국)
  const first = (await holdingsFor([item.id], await rememberedRegion())).get(item.id);
  if (!first) return item;
  return {
    ...item,
    place: holdingLine(first.name, first.total),
    originalUrl: first.homepage,
    originalSite: first.name,
  };
}

/** 고른 지역: 주소에 없을 때 쓰는 기기에 기억한 지역(쿠키), 없으면 전국 */
export async function rememberedRegion(): Promise<Region> {
  return pickRegion(null, (await cookies()).get(REGION_COOKIE)?.value, (await loadSidos()).sidos);
}

/** 지역 목록. 못 읽으면 '전국' 한 줄(sidosOrNationwide). 실패한 값은 캐시하지 않도록 캐시 함수 바깥에서 받는다 */
export function loadSidos() {
  return sidosOrNationwide(getSidoList);
}

/** 책들의 소장 줄 재료: 고른 지역(없으면 전국)에서 첫 도서관과 소장 도서관 수. DB 함수 book_holding_summary */
async function holdingsFor(ids: string[], region: Region) {
  const out = new Map<string, { name: string; homepage: string; total: number }>();
  if (ids.length === 0) return out;
  const { data, error } = await publicDb().rpc("book_holding_summary", {
    p_item_ids: ids,
    ...(region.sido === "all" ? {} : { p_sido: region.sido }),
    ...(region.sigungu ? { p_sigungu: region.sigungu } : {}),
  });
  if (error) throw new Error(error.message);
  for (const r of data ?? []) out.set(r.item_id, { name: r.name, homepage: r.homepage, total: r.total });
  return out;
}

/** 카드의 책 장소 줄을 소장 줄로 바꾼다(card-copy.md 책) */
export async function withHoldingLines(items: FeedItem[], region: Region): Promise<FeedItem[]> {
  const books = items.filter((i) => i.category === "book").map((i) => i.id);
  if (books.length === 0) return items;
  const holdings = await holdingsFor(books, region);
  return items.map((i) => {
    const first = holdings.get(i.id);
    return first ? { ...i, place: holdingLine(first.name, first.total) } : i;
  });
}

/** 지역 고르기 목록(DB regions). 행정구역이 바뀔 때만 달라지므로 캐시한다(지역 표를 고친 뒤 한 시간 안에 반영) */
export async function getSidoList(): Promise<Sido[]> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await publicDb().from("regions").select("sido_code, sido_name, sigungu_code, sigungu_name");
  if (error) throw new Error(error.message);
  return buildSidoList(data ?? []);
}
