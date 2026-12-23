// 검색 결과 다음 쪽이 첫 쪽에서 정한 조건 그대로 이어지도록, 정한 조건을 주소 값 하나로 싸서 넘긴다(Codex 검토 P1).
// 다음 쪽에서 캐시·AI로 다시 정하면 캐시 쓰기가 실패했거나 그사이 캐시가 채워졌을 때 다른 결과로 이어진다.
// 바깥 입력이라 읽을 때 DB가 받는 값(목록에 있는 분야·지역, 달력에 있는 날짜, 짧은 낱말)만 통과시킨다.
// 모양이 다르면(분야·지역이 하나이던 옛 값 포함) null → /feed/more가 첫 쪽과 같은 규칙으로 다시 정한다
import { CATEGORIES, type CategorySlug } from "../categories";
import { parseRegion, type Region, regionValue, type Sido } from "../regions";
import type { SearchFilter } from "./conditions";

const MAX_TERMS = 8;
const MAX_TERM = 60;
// 검색어(100글자)에서 나올 수 있는 지역 수(2글자 이름 + 띄어쓰기면 34개)보다 넉넉히. 이보다 작으면 첫 쪽이 만든 조건을 다음 쪽이 거절한다
const MAX_REGIONS = 50;
type Packed = { c: string[]; r: string[]; t: string[]; d: { from: string; to: string } | null };

export function encodeSearchState(f: SearchFilter): string {
  const packed: Packed = { c: f.categories, r: f.regions.map(regionValue), t: f.terms, d: f.date };
  return Buffer.from(JSON.stringify(packed)).toString("base64url");
}

export function decodeSearchState(value: string | null | undefined, sidos: Sido[]): SearchFilter | null {
  if (!value) return null;
  let p: Packed;
  try {
    p = JSON.parse(Buffer.from(value, "base64url").toString());
  } catch {
    return null;
  }
  if (!p || typeof p !== "object") return null;
  const categories = readCategories(p.c);
  const regions = readRegions(p.r, sidos);
  if (!categories || !regions) return null;
  if (!Array.isArray(p.t) || p.t.length > MAX_TERMS) return null;
  if (!p.t.every((t) => typeof t === "string" && t.length > 0 && t.length <= MAX_TERM)) return null;
  let date: { from: string; to: string } | null = null;
  if (p.d !== null) {
    if (!p.d || !isCalendarDate(p.d.from) || !isCalendarDate(p.d.to) || p.d.from > p.d.to) return null;
    date = { from: p.d.from, to: p.d.to };
  }
  return { categories, regions, terms: p.t, date };
}

/** 분야 목록(비면 모든 분야). 목록 밖 값이 하나라도 있으면 null */
function readCategories(value: unknown): CategorySlug[] | null {
  if (!Array.isArray(value) || value.length > CATEGORIES.length) return null;
  const slugs = value.map((v) => CATEGORIES.find((c) => c.slug === v)?.slug);
  return slugs.every((s): s is CategorySlug => s !== undefined) ? slugs : null;
}

/** 지역 목록(하나 이상). 목록 밖 값이 하나라도 있으면 null */
function readRegions(value: unknown, sidos: Sido[]): Region[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_REGIONS) return null;
  const regions = value.map((v) => (typeof v === "string" ? parseRegion(v, sidos) : null));
  return regions.every((r): r is Region => r !== null) ? regions : null;
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}
