// 피드·상세 읽기. 순서는 최근 등록순(listed_on 내림차순, 같은 날은 id), 이어 받기는 키셋 커서
// 보이는 것: status = visible 이고 끝나는 날이 없거나 한국 오늘 이후(하루 한 번 '끝난 것 내리기' 전에도 빠지게)
import type { CategorySlug } from "./categories";
import { todayInSeoul } from "./format";
import { isAllowedImage } from "./image-hosts";
import { type FeedItem, PARTLY_PAID, PARTLY_PAID_TAGS } from "./item";
import type { Region } from "./regions";
import { isUuid } from "./saved";

export const FEED_PAGE = 24;

export type ItemRow = {
  id: string;
  category: CategorySlug;
  title: string;
  image_url: string | null;
  starts_on: string | null;
  ends_on: string | null;
  period_unclear?: boolean;
  place_name: string | null;
  is_online: boolean;
  conditions: string[];
  /** 원문 점검 사유. '유료 체험'이면 딱지를 더한다(conditions는 수집이 덮어쓴다) */
  check_reason?: string | null;
  listed_on: string;
  regions: { sigungu_name: string } | null;
};

export type DetailRow = ItemRow & {
  source_id: string;
  check_has_title: boolean;
  checked_on: string | null;
  check_failures: number;
  creator_text: string | null;
  time_text: string | null;
  target_text: string | null;
  original_url: string;
  original_site: string;
  sources: { credit: string } | null;
};

export const FEED_COLUMNS =
  "id, category, title, image_url, starts_on, ends_on, period_unclear, place_name, is_online, conditions, check_reason, listed_on, regions(sigungu_name)";
export const DETAIL_COLUMNS = `${FEED_COLUMNS}, source_id, check_has_title, checked_on, check_failures, creator_text, time_text, target_text, original_url, original_site, sources(credit)`;

/** 장소 줄: 구 먼저, 그다음 시설명(card-copy.md) */
export function placeLine(row: Pick<ItemRow, "place_name" | "is_online" | "regions">) {
  const head = row.is_online ? "온라인" : row.regions?.sigungu_name;
  return [head, row.place_name].filter(Boolean).join(" ");
}

export function toFeedItem(row: ItemRow): FeedItem {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    // 원본이 그대로면 수집이 저장된 칸을 고치지 않아, 허용 목록보다 먼저 저장된 주소는 읽을 때 거른다
    imageUrl: row.image_url && isAllowedImage(row.image_url) ? row.image_url : null,
    startsOn: row.starts_on ?? row.ends_on ?? row.listed_on,
    endsOn: row.ends_on,
    periodUnclear: row.period_unclear,
    place: placeLine(row),
    tags: row.check_reason === PARTLY_PAID ? [...new Set([...PARTLY_PAID_TAGS, ...row.conditions])] : row.conditions,
  };
}

export type Cursor = { listedOn: string; id: string };

export function encodeCursor(row: Pick<ItemRow, "listed_on" | "id">) {
  return Buffer.from(`${row.listed_on}|${row.id}`).toString("base64url");
}

/** 커서는 바깥 입력이라 DB가 받는 값(달력에 있는 날짜, uuid)만 통과시킨다. 아니면 커서 없음과 같다 */
export function decodeCursor(value: string | null | undefined): Cursor | null {
  if (!value) return null;
  const parts = Buffer.from(value, "base64url").toString().split("|");
  if (parts.length !== 2) return null;
  const [listedOn, id] = parts;
  if (!isCalendarDate(listedOn) || !isUuid(id)) return null;
  return { listedOn, id };
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** 커서 다음 줄: 등록일이 더 앞이거나, 같은 날이면 id가 더 큰 것 */
export const afterCursor = (c: Cursor) => `listed_on.lt.${c.listedOn},and(listed_on.eq.${c.listedOn},id.gt.${c.id})`;

export const notEnded = (now = new Date()) => `ends_on.is.null,ends_on.gte.${todayInSeoul(now)}`;

export const isCategory = (value: unknown, slugs: readonly string[]): value is CategorySlug =>
  typeof value === "string" && slugs.includes(value);

/** 지역 조건: 고른 시·도(또는 시·군·구) 항목과 온라인 항목. 전국이면 조건 없음 */
export function regionFilter(r: Region): string | null {
  if (r.sido === "all") return null;
  const place = r.sigungu ? `sigungu_code.eq.${r.sigungu}` : `sido_code.eq.${r.sido}`;
  return `${place},is_online.is.true`;
}

/** 피드 지역 조건 전체: regionFilter에 그 지역 도서관이 가진 책(items.holding_*_codes)을 더한다 */
export function feedRegionFilter(r: Region): string | null {
  const place = regionFilter(r);
  if (!place) return null;
  const books = r.sigungu ? `holding_sigungu_codes.cs.{${r.sigungu}}` : `holding_sido_codes.cs.{${r.sido}}`;
  return `${place},${books}`;
}

/** 피드가 쓰는 지역 조건: feedRegionFilter에 거기 살면 신청할 수 있는 취업 사업(전국, 고른 구가 속한 시·도 전체)을 더한다 */
export function visibleRegionFilter(r: Region): string | null {
  const place = feedRegionFilter(r);
  if (!place) return null;
  const sidoWide = r.sigungu ? `,and(sido_code.eq.${r.sido},sigungu_code.is.null)` : "";
  return `${place},is_nationwide.is.true${sidoWide}`;
}

/** 소장 줄(card-copy.md): '마포중앙도서관 소장', 여러 곳이면 '마포중앙도서관 외 3곳 소장' */
export const holdingLine = (name: string, total: number) =>
  total <= 1 ? `${name} 소장` : `${name} 외 ${total - 1}곳 소장`;

/** 지역을 여럿 쓴 검색의 소장 줄: 가진 지역이 둘 이상이면 '서울 3곳 · 부산 2곳 소장', 하나면 도서관 이름 */
export const holdingLineByRegion = (found: { region: string; name: string; total: number }[]) =>
  found.length === 1
    ? holdingLine(found[0].name, found[0].total)
    : `${found.map((f) => `${f.region} ${f.total}곳`).join(" · ")} 소장`;
