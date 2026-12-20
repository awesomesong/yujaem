// 검색 결과 다음 쪽이 첫 쪽에서 정한 조건 그대로 이어지도록, 정한 조건을 주소 값 하나로 싸서 넘긴다(Codex 검토 P1).
// 다음 쪽에서 캐시·AI로 다시 정하면 캐시 쓰기가 실패했거나 그사이 캐시가 채워졌을 때 다른 결과로 이어진다.
// 바깥 입력이라 읽을 때 DB가 받는 값(목록에 있는 분야·지역, 달력에 있는 날짜, 짧은 낱말)만 통과시킨다
import { CATEGORIES, type CategorySlug } from "../categories";
import type { FeedFilter } from "../feed-db";
import { parseRegion, regionValue, type Sido } from "../regions";

const MAX_TERMS = 8;
const MAX_TERM = 60;
type Packed = { c: string | null; r: string; t: string[]; d: { from: string; to: string } | null };

export function encodeSearchState(f: FeedFilter): string {
  const packed: Packed = {
    c: f.category,
    r: regionValue(f.region),
    t: f.search?.terms ?? [],
    d: f.search?.date ?? null,
  };
  return Buffer.from(JSON.stringify(packed)).toString("base64url");
}

export function decodeSearchState(value: string | null | undefined, sidos: Sido[]): FeedFilter | null {
  if (!value) return null;
  let p: Packed;
  try {
    p = JSON.parse(Buffer.from(value, "base64url").toString());
  } catch {
    return null;
  }
  if (!p || typeof p !== "object") return null;
  const category = p.c === null ? null : CATEGORIES.find((c) => c.slug === p.c)?.slug;
  if (category === undefined) return null;
  const region = typeof p.r === "string" ? parseRegion(p.r, sidos) : null;
  if (!region) return null;
  if (!Array.isArray(p.t) || p.t.length > MAX_TERMS) return null;
  if (!p.t.every((t) => typeof t === "string" && t.length > 0 && t.length <= MAX_TERM)) return null;
  let date: { from: string; to: string } | null = null;
  if (p.d !== null) {
    if (!p.d || !isCalendarDate(p.d.from) || !isCalendarDate(p.d.to) || p.d.from > p.d.to) return null;
    date = { from: p.d.from, to: p.d.to };
  }
  return { category: category as CategorySlug | null, region, search: { terms: p.t, date } };
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}
