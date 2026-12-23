// 한눈에보는문화정보(공공데이터포털 15138937, 한국문화정보원). 목록 period2 + 상세 detail2, XML
// 명세: https://www.data.go.kr/data/15138937/openapi.do
// 응답 칸은 2026-12-07 실제 호출로 확인: 날짜 YYYYMMDD, 제목의 HTML 문자는 한 겹 더 감싸 온다, area는 '서울'·'전남광주통합'·'서울시'처럼 섞여 온다
import { z } from "zod";
import type { CategorySlug } from "../../categories";
import { PARTLY_PAID_TAGS } from "../../item";
import { hasHiddenCost, hasMustPay, rejectFee, sourceFee } from "../free-rules";
import { type Fetcher, mapLimit, paced, portalKey, xmlFetcher } from "../http";
import { regionByAddress, regionByName } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay, numOrNull, plainText } from "../text";
import type { FetchContext, ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const CULTURE_INFO_ID = "culture-info";
const BASE = "https://apis.data.go.kr/B553457/cultureinfo";
const PAGE = 100;
/** 오늘부터 이 날 수 안에 열리는 행사까지 받는다 */
const WINDOW_DAYS = 60;
// 초당 10건을 넘으면 429(2026-12-07 응답 머리 X-RateLimit-Limit: 10). 상세 800건이면 100초 남짓
const DETAIL_CONCURRENCY = 4;
const PER_SECOND = 8;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const listRow = z.object({
  seq: z.string().min(1),
  title: z.string().min(1),
  startDate: text,
  endDate: text,
  place: text,
  realmName: text,
  area: text,
  sigungu: text,
  gpsX: text,
  gpsY: text,
});
const detailRow = z.object({
  price: text,
  url: text,
  placeUrl: text,
  placeAddr: text,
  contents1: text,
});
const cultureInfoRaw = z.object({ list: listRow, detail: detailRow.nullable() });
export type CultureInfoRaw = { list: z.input<typeof listRow>; detail: z.input<typeof detailRow> | null };

const header = z.object({ resultCode: z.string(), resultMsg: text, totalCount: z.coerce.number().optional() });

// realmName → 분야(사용자 결정 2026-12-07). 아동/가족·기타와 여기 없는 값은 분야 모름으로 거른다
const SHOW = ["음악/콘서트", "전시", "연극", "뮤지컬/오페라", "무용/발레", "국악"];
export function cultureInfoCategory(realm: string): CategorySlug | null {
  if (SHOW.includes(realm)) return "exhibition";
  if (realm === "교육/체험") return "education";
  if (realm === "행사/축제") return "travel";
  return null;
}

/** 요금 글이 그대로 '무료'(free-rules.ts sourceFee) */
export const isFreePrice = (price: string) => sourceFee(price) === "무료";

// 상세를 부르기 전에 거를 수 있는 것: 분야·끝남
function preReject(list: z.output<typeof listRow>, today: string): Rejected | null {
  const endsOn = isoDay(list.endDate);
  if (endsOn && endsOn < today) return { rejected: "끝남" };
  if (!cultureInfoCategory(list.realmName)) return { rejected: "분야 모름" };
  return null;
}

export function normalizeCultureInfo(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = cultureInfoRaw.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const { list, detail } = parsed.data;

  const early = preReject(list, ctx.today);
  if (early) return early;
  // 상세를 받지 못한 항목(상세 호출 실패)
  if (!detail) return { rejected: "응답 모양" };
  const fee = sourceFee(detail.price);
  const category = cultureInfoCategory(list.realmName) as CategorySlug;
  // 유료 체험은 여행·나들이만 입장 무료 + 유료 체험 딱지로 남긴다
  const partly = fee === "유료 체험";
  const title = decodeEntities(list.title);
  const contents = plainText(detail.contents1);
  if (fee === "유료" || (partly && (category !== "travel" || hasMustPay(contents))))
    return rejectFee(title, detail.price);
  if (hasHiddenCost(detail.price, title, contents)) return { rejected: "재료비" };
  const region = regionByName(ctx, list.area, list.sigungu) ?? regionByAddress(ctx, detail.placeAddr);
  if (!region) return { rejected: "지역 모름" };
  const url = firstUrl(detail.url, detail.placeUrl);
  if (!url) return { rejected: "링크 없음" };

  return {
    sourceItemId: list.seq,
    category,
    title,
    creatorText: null,
    startsOn: isoDay(list.startDate),
    endsOn: isoDay(list.endDate),
    applyEndsOn: null,
    timeText: null,
    placeName: decodeEntities(list.place) || null,
    address: detail.placeAddr || null,
    ...region,
    isOnline: false,
    lat: numOrNull(list.gpsY),
    lng: numOrNull(list.gpsX),
    targetText: null,
    conditions: partly ? [...PARTLY_PAID_TAGS] : [],
    freeBasis: `price=${detail.price}`,
    originalUrl: url,
    originalSite: "공식 페이지",
    // thumbnail은 이용 허락을 확인하지 못해 쓰지 않는다(글자 표지)
    imageUrl: null,
    imageLicense: null,
    listedOn: null,
    raw,
  };
}

const yyyymmdd = (day: string) => day.replaceAll("-", "");
function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 실제 출처. 목록을 100건씩 받고, 처음 보거나 기간이 바뀐 항목 중 상세가 필요한 것만 detail2를 부른다 */
export function cultureInfoSource(apiKey: string, get: Fetcher = xmlFetcher("한눈에보는문화정보")): Source {
  const key = portalKey(apiKey);
  const wait = paced(PER_SECOND);
  const call = async (url: string) => {
    await wait();
    const body = (await get(url)) as { header: unknown; items: unknown[] };
    const h = header.parse(body.header);
    if (h.resultCode !== "00") throw new Error(`한눈에보는문화정보 응답 ${h.resultCode} ${h.resultMsg}`);
    return { total: h.totalCount ?? 0, items: body.items };
  };
  const detailOf = async (seq: string) => {
    try {
      const { items } = await call(`${BASE}/detail2?serviceKey=${key}&seq=${encodeURIComponent(seq)}`);
      const d = detailRow.safeParse(items[0]);
      return d.success ? (items[0] as z.input<typeof detailRow>) : null;
    } catch {
      return null;
    }
  };

  return {
    id: CULTURE_INFO_ID,
    async *fetchPages(ctx?: FetchContext) {
      const today = ctx?.today ?? new Date().toISOString().slice(0, 10);
      const existing = ctx?.existing ?? new Map<string, unknown>();
      const range = `from=${yyyymmdd(today)}&to=${yyyymmdd(addDays(today, WINDOW_DAYS))}`;
      for (let page = 1; ; page++) {
        const { total, items } = await call(
          `${BASE}/period2?serviceKey=${key}&${range}&PageNo=${page}&numOfrows=${PAGE}`,
        );
        const rows = await mapLimit(items, DETAIL_CONCURRENCY, async (item): Promise<unknown> => {
          const list = listRow.safeParse(item);
          if (!list.success) return { list: item, detail: null };
          const known = cultureInfoRaw.safeParse(existing.get(list.data.seq));
          // 기간이 바뀌면 요금도 바뀌었을 수 있어 상세를 다시 부른다(옛 '무료'로 되살리지 않게)
          const samePeriod =
            known.data?.list.startDate === list.data.startDate && known.data?.list.endDate === list.data.endDate;
          if (known.success && samePeriod && known.data.detail) {
            return { list: item, detail: (existing.get(list.data.seq) as CultureInfoRaw).detail };
          }
          if (preReject(list.data, today)) return { list: item, detail: null };
          return { list: item, detail: await detailOf(list.data.seq) };
        });
        yield rows;
        if (items.length === 0 || page * PAGE >= total) return;
      }
    },
    normalize: normalizeCultureInfo,
  };
}
