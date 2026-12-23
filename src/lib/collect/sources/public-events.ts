// 전국공연행사정보표준데이터(공공데이터포털 15013106, 이용허락범위 제한 없음)
// 명세: https://www.data.go.kr/data/15013106/standard.do
// 응답 칸은 2026-12-07 실제 호출로 확인. 고유 번호가 없고 2018년 행사부터 쌓여 있다. chrgeInfo=무료로 걸러 받으면 약 5천 건
import { createHash } from "node:crypto";
import { z } from "zod";
import { hasHiddenCost, isThinContent } from "../free-rules";
import { type Fetcher, jsonFetcher, portalKey } from "../http";
import { regionByAddress } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay, numOrNull } from "../text";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const PUBLIC_EVENTS_ID = "public-events";
const PAGE = 1000;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const publicEventRow = z.object({
  eventNm: z.string().min(1),
  opar: text,
  eventCo: text,
  eventStartDate: text,
  eventEndDate: text,
  eventStartTime: text,
  eventEndTime: text,
  chrgeInfo: text,
  mnnstNm: text,
  auspcInsttNm: text,
  admfee: text,
  entncAge: text,
  dscntInfo: text,
  atpn: text,
  homepageUrl: text,
  rdnmadr: text,
  lnmadr: text,
  latitude: text,
  longitude: text,
  insttCode: text,
  insttNm: text,
});
export type PublicEventRow = z.input<typeof publicEventRow>;

const envelope = z.object({
  header: z.object({ resultCode: z.string(), resultMsg: z.string() }),
  body: z
    .object({
      totalCount: z.coerce.number(),
      items: z.union([z.array(z.unknown()), z.object({ item: z.array(z.unknown()) }), z.literal("")]).nullish(),
    })
    .nullish(),
});
// 실제 응답은 겉 response 없이 {header, body}로 온다(2026-12-07). 다른 표준데이터처럼 감싸 와도 받는다
const response = z.union([envelope, z.object({ response: envelope }).transform((d) => d.response)]);

/** 고유 번호가 없어 제공 기관·행사명·시작일·장소로 만든다 */
export function publicEventId(row: Pick<PublicEventRow, "insttCode" | "eventNm" | "eventStartDate" | "opar">) {
  const key = [row.insttCode, row.eventNm, row.eventStartDate, row.opar].map((s) => (s ?? "").trim()).join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 24);
}

export function normalizePublicEvent(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = publicEventRow.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const row = parsed.data;

  if (row.chrgeInfo !== "무료") return { rejected: "유료" };
  const startsOn = isoDay(row.eventStartDate);
  const endsOn = isoDay(row.eventEndDate) ?? startsOn;
  if (endsOn && endsOn < ctx.today) return { rejected: "끝남" };
  if (isThinContent(row.eventCo, row.eventNm)) return { rejected: "정보 부족" };
  if (hasHiddenCost(row.admfee, row.eventNm, row.atpn, row.dscntInfo)) return { rejected: "재료비" };
  const region = regionByAddress(ctx, row.rdnmadr) ?? regionByAddress(ctx, row.lnmadr);
  if (!region) return { rejected: "지역 모름" };
  const url = firstUrl(row.homepageUrl);
  if (!url) return { rejected: "링크 없음" };

  const time = [row.eventStartTime, row.eventEndTime].filter(Boolean).join("~");
  return {
    sourceItemId: publicEventId(row),
    category: "exhibition",
    title: decodeEntities(row.eventNm),
    creatorText: null,
    startsOn,
    endsOn,
    applyEndsOn: null,
    timeText: time || null,
    placeName: row.opar || null,
    address: row.rdnmadr || row.lnmadr || null,
    ...region,
    isOnline: false,
    lat: numOrNull(row.latitude),
    lng: numOrNull(row.longitude),
    targetText: row.entncAge || null,
    conditions: [],
    freeBasis: "chrgeInfo=무료",
    originalUrl: url,
    // 원문 링크는 주관 기관 누리집(사용자 결정 2026-12-07)
    originalSite: row.mnnstNm || row.insttNm || "주관 기관",
    imageUrl: null,
    imageLicense: null,
    listedOn: null,
    raw,
  };
}

export function publicEventsSource(apiKey: string, get: Fetcher = jsonFetcher("전국공연행사")): Source {
  return {
    id: PUBLIC_EVENTS_ID,
    async *fetchPages() {
      for (let page = 1; ; page++) {
        const url =
          "https://api.data.go.kr/openapi/tn_pubr_public_pblprfr_event_info_api" +
          `?serviceKey=${portalKey(apiKey)}&type=json&pageNo=${page}&numOfRows=${PAGE}&chrgeInfo=${encodeURIComponent("무료")}`;
        const { header, body } = response.parse(await get(url));
        // 03: 데이터 없음(마지막 쪽 다음)
        if (header.resultCode === "03") return;
        if (header.resultCode !== "00") throw new Error(`전국공연행사 응답 ${header.resultCode} ${header.resultMsg}`);
        const items = body?.items;
        const rows = Array.isArray(items) ? items : items ? items.item : [];
        yield rows;
        if (!body || page * PAGE >= body.totalCount || rows.length === 0) return;
      }
    },
    normalize: normalizePublicEvent,
  };
}
