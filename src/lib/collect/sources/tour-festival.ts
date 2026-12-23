// 한국관광공사 국문 관광정보 서비스_GW(공공데이터포털 15101578) 축제: 목록 searchFestival2 + 상세 detailIntro2(요금)·detailCommon2(누리집)
// 명세: https://www.data.go.kr/data/15101578/openapi.do
// 응답 칸은 2026-12-07 실제 호출로 확인: 지역은 법정동 lDongRegnCd(2자리)+lDongSignguCd(3자리), 사진 저작권 cpyrhtDivCd Type1·Type3
import { z } from "zod";
import { PARTLY_PAID_TAGS } from "../../item";
import { hasHiddenCost, hasMustPay, rejectFee, sourceFee } from "../free-rules";
import { type Fetcher, jsonFetcher, mapLimit, paced, portalKey } from "../http";
import { regionByAddress, regionByCode } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay, numOrNull, plainText } from "../text";
import type { FetchContext, ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const TOUR_FESTIVAL_ID = "tour-festival";
const BASE = "https://apis.data.go.kr/B551011/KorService2";
const PAGE = 100;
const DETAIL_CONCURRENCY = 4;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const listRow = z.object({
  contentid: z.string().min(1),
  title: z.string().min(1),
  addr1: text,
  addr2: text,
  eventstartdate: text,
  eventenddate: text,
  firstimage: text,
  cpyrhtDivCd: text,
  lDongRegnCd: text,
  lDongSignguCd: text,
  mapx: text,
  mapy: text,
  progresstype: text,
});
const introRow = z.object({
  usetimefestival: text,
  eventhomepage: text,
  eventplace: text,
  playtime: text,
  agelimit: text,
  program: text,
  progresstype: text,
});
const commonRow = z.object({ homepage: text });
const tourRaw = z.object({ list: listRow, intro: introRow.nullable(), common: commonRow.nullable() });
export type TourFestivalRaw = {
  list: z.input<typeof listRow>;
  intro: z.input<typeof introRow> | null;
  common: z.input<typeof commonRow> | null;
};

const response = z.object({
  response: z.object({
    header: z.object({ resultCode: z.string(), resultMsg: text }),
    body: z
      .object({
        totalCount: z.coerce.number(),
        items: z.union([z.object({ item: z.array(z.unknown()) }), z.literal("")]).nullish(),
      })
      .nullish(),
  }),
});

// 사진 저작권: Type1(출처표시)·Type3(출처표시+변경금지)만 쓴다. 화면은 사진을 자르지 않아 Type3도 쓸 수 있다
const LICENSE: Record<string, string> = { Type1: "공공누리 제1유형", Type3: "공공누리 제3유형" };

/** 이용 요금이 그대로 '무료'(free-rules.ts sourceFee) */
export const isFreeFestival = (usetime: string) => sourceFee(usetime) === "무료";

function preReject(list: z.output<typeof listRow>, today: string): Rejected | null {
  const endsOn = isoDay(list.eventenddate);
  if (endsOn && endsOn < today) return { rejected: "끝남" };
  if (/취소|연기/.test(list.progresstype)) return { rejected: "취소·연기" };
  return null;
}

export function normalizeTourFestival(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = tourRaw.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const { list, intro, common } = parsed.data;

  const early = preReject(list, ctx.today);
  if (early) return early;
  if (!intro) return { rejected: "응답 모양" };
  if (/취소|연기/.test(intro.progresstype)) return { rejected: "취소·연기" };
  const usetime = plainText(intro.usetimefestival);
  const fee = sourceFee(usetime);
  const title = decodeEntities(list.title);
  const program = plainText(intro.program);
  if (fee === "유료" || (fee === "유료 체험" && hasMustPay(program))) return rejectFee(title, usetime);
  if (hasHiddenCost(usetime, title, program)) return { rejected: "재료비" };
  const region = regionByCode(ctx, `${list.lDongRegnCd}${list.lDongSignguCd}`) ?? regionByAddress(ctx, list.addr1);
  if (!region) return { rejected: "지역 모름" };
  const url = firstUrl(intro.eventhomepage, common?.homepage);
  if (!url) return { rejected: "링크 없음" };

  const license = list.firstimage ? LICENSE[list.cpyrhtDivCd] : undefined;
  return {
    sourceItemId: list.contentid,
    category: "travel",
    title,
    creatorText: null,
    startsOn: isoDay(list.eventstartdate),
    endsOn: isoDay(list.eventenddate),
    applyEndsOn: null,
    timeText: plainText(intro.playtime) || null,
    placeName: plainText(intro.eventplace) || list.addr2 || null,
    address: list.addr1 || null,
    ...region,
    isOnline: false,
    lat: numOrNull(list.mapy),
    lng: numOrNull(list.mapx),
    targetText: plainText(intro.agelimit) || null,
    conditions: fee === "유료 체험" ? [...PARTLY_PAID_TAGS] : [],
    freeBasis: `usetimefestival=${usetime}`,
    originalUrl: url,
    originalSite: "공식 페이지",
    imageUrl: license ? list.firstimage : null,
    imageLicense: license ?? null,
    // createdtime은 처음 올린 해(2006년 등)라 최근 등록순에 맞지 않아 처음 받은 날을 쓴다
    listedOn: null,
    raw,
  };
}

/** 실제 출처. 오늘 이후 끝나는 축제 목록을 받고, 처음 보거나 기간이 바뀐 항목만 상세를 부른다 */
export function tourFestivalSource(apiKey: string, get: Fetcher = jsonFetcher("관광공사 축제")): Source {
  const common = `serviceKey=${portalKey(apiKey)}&MobileOS=ETC&MobileApp=yujaem&_type=json`;
  const wait = paced(8);
  const call = async (path: string) => {
    await wait();
    const { header, body } = response.parse(await get(`${BASE}/${path}&${common}`)).response;
    if (header.resultCode !== "0000") throw new Error(`관광공사 응답 ${header.resultCode} ${header.resultMsg}`);
    const items = body?.items;
    return { total: body?.totalCount ?? 0, items: items ? items.item : [] };
  };
  const first = async <T extends z.ZodType>(path: string, schema: T): Promise<z.input<T> | null> => {
    try {
      const { items } = await call(path);
      return schema.safeParse(items[0]).success ? (items[0] as z.input<T>) : null;
    } catch {
      return null;
    }
  };

  return {
    id: TOUR_FESTIVAL_ID,
    async *fetchPages(ctx?: FetchContext) {
      const today = ctx?.today ?? new Date().toISOString().slice(0, 10);
      const existing = ctx?.existing ?? new Map<string, unknown>();
      for (let page = 1; ; page++) {
        const { total, items } = await call(
          `searchFestival2?eventStartDate=${today.replaceAll("-", "")}&numOfRows=${PAGE}&pageNo=${page}`,
        );
        const rows = await mapLimit(items, DETAIL_CONCURRENCY, async (item): Promise<unknown> => {
          const list = listRow.safeParse(item);
          if (!list.success) return { list: item, intro: null, common: null };
          const known = existing.get(list.data.contentid) as TourFestivalRaw | undefined;
          const before = tourRaw.safeParse(known).data?.list;
          // 기간이 바뀌면 요금도 바뀌었을 수 있어 상세를 다시 부른다(옛 '무료'로 되살리지 않게)
          const samePeriod =
            before?.eventstartdate === list.data.eventstartdate && before?.eventenddate === list.data.eventenddate;
          if (known?.intro && before && samePeriod) {
            return { list: item, intro: known.intro, common: known.common };
          }
          if (preReject(list.data, today)) return { list: item, intro: null, common: null };
          const id = encodeURIComponent(list.data.contentid);
          const intro = await first(`detailIntro2?contentId=${id}&contentTypeId=15`, introRow);
          // 무료·유료 체험인데 행사 누리집이 없을 때만 기본 정보의 누리집을 부른다
          const needsHomepage =
            intro && sourceFee(plainText(intro.usetimefestival)) !== "유료" && !firstUrl(intro.eventhomepage);
          const commonInfo = needsHomepage ? await first(`detailCommon2?contentId=${id}`, commonRow) : null;
          return { list: item, intro, common: commonInfo };
        });
        yield rows;
        if (items.length === 0 || page * PAGE >= total) return;
      }
    },
    normalize: normalizeTourFestival,
  };
}
