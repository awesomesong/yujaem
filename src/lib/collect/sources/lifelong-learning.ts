// 전국평생학습강좌표준데이터(공공데이터포털 15013110, 이용허락범위 제한 없음)
// 명세: https://www.data.go.kr/data/15013110/standard.do
// 응답 칸은 2026-12-07 실제 호출로 확인. 고유 번호가 없고 2024년 강좌부터 3만 건이 쌓여 있다. lctreCost=0으로 걸러 받으면 약 1만 6천 건(1000건씩 16쪽)
import { createHash } from "node:crypto";
import { z } from "zod";
import type { CategorySlug } from "../../categories";
import { isCookingClass } from "../cooking";
import { hasHiddenCost, isThinContent } from "../free-rules";
import { type Fetcher, jsonFetcher, paced, portalKey } from "../http";
import { regionByAddress } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay } from "../text";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const LIFELONG_LEARNING_ID = "lifelong-learning";
const PAGE = 1000;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const lectureRow = z.object({
  lctreNm: z.string().min(1),
  instrctrNm: text,
  edcStartDay: text,
  edcEndDay: text,
  edcStartTime: text,
  edcColseTime: text,
  lctreCo: text,
  edcTrgetType: text,
  edcMthType: text,
  operDay: text,
  edcPlace: text,
  psncpa: text,
  lctreCost: text,
  edcRdnmadr: text,
  operInstitutionNm: text,
  rceptStartDate: text,
  rceptEndDate: text,
  rceptMthType: text,
  slctnMthType: text,
  homepageUrl: text,
  insttCode: text,
  insttNm: text,
});
export type LectureRow = z.input<typeof lectureRow>;

const envelope = z.object({
  header: z.object({ resultCode: z.string(), resultMsg: z.string() }),
  body: z
    .object({
      totalCount: z.coerce.number(),
      items: z.union([z.array(z.unknown()), z.object({ item: z.array(z.unknown()) }), z.literal("")]).nullish(),
    })
    .nullish(),
});
// 실제 응답은 겉 response 없이 {header, body}(2026-12-07). 감싸 와도 받는다
const response = z.union([envelope, z.object({ response: envelope }).transform((d) => d.response)]);

/** 고유 번호가 없어 제공 기관·강좌명·교육 시작일·장소·요일·시작 시각으로 만든다(같은 강좌의 오전반·저녁반을 나눈다) */
export function lectureId(
  row: Pick<LectureRow, "insttCode" | "lctreNm" | "edcStartDay" | "edcPlace" | "operDay" | "edcStartTime">,
) {
  const key = [row.insttCode, row.lctreNm, row.edcStartDay, row.edcPlace, row.operDay, row.edcStartTime]
    .map((s) => (s ?? "").trim())
    .join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 24);
}

const isFreeCost = (cost: string) =>
  cost === "무료" || (/^[\d,]+$/.test(cost) && Number(cost.replaceAll(",", "")) === 0);
// 대상이 그 지역 주민('청도군민'·'지역주민')인 온라인 강좌는 운영 기관 지역에 붙인다(사용자 결정 2026-12-07)
const forResidents = (target: string) => /(군민|구민|시민|도민|주민)$/.test(target);

/** 온라인 → 공부, 오프라인·혼합 → 교육, 요리 수업 → 요리 */
export function lectureCategory(title: string, method: string): CategorySlug {
  if (isCookingClass(title)) return "cooking";
  return method === "온라인" ? "study" : "education";
}

/** 신청 방법이 있으면 신청 필요, 선착순은 정원(999999는 정원 없음)과 함께, 추첨 */
export function lectureConditions(row: Pick<LectureRow, "rceptMthType" | "slctnMthType" | "psncpa">) {
  const out: string[] = [];
  if (row.rceptMthType?.trim()) out.push("신청 필요");
  const how = row.slctnMthType?.trim() ?? "";
  const seats = Number(row.psncpa);
  if (how.includes("선착순"))
    out.push(Number.isInteger(seats) && seats > 0 && seats < 999999 ? `선착순 ${seats}명` : "선착순");
  else if (how.includes("추첨")) out.push("추첨");
  return out;
}

export function normalizeLecture(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = lectureRow.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const row = parsed.data;

  if (!isFreeCost(row.lctreCost)) return { rejected: "유료" };
  const endsOn = isoDay(row.edcEndDay);
  const applyEndsOn = isoDay(row.rceptEndDate);
  // 접수가 끝났으면 들어갈 수 없어 끝난 것으로 본다. 교육이 끝난 강좌도(접수 마감이 교육 끝난 뒤로 적힌 것이 있다, 2026-12-07)
  if ((applyEndsOn && applyEndsOn < ctx.today) || (endsOn && endsOn < ctx.today)) return { rejected: "끝남" };
  const online = row.edcMthType === "온라인";
  const startsOn = isoDay(row.edcStartDay);
  // 오프라인·혼합 강좌는 교육이 시작하면 중간에 들어가기 어렵다(오늘 시작은 남긴다)
  if (!online && startsOn && startsOn < ctx.today) return { rejected: "이미 시작" };
  const title = decodeEntities(row.lctreNm);
  if (isThinContent(row.lctreCo, title)) return { rejected: "정보 부족" };
  if (hasHiddenCost(title, row.lctreCo)) return { rejected: "재료비" };

  const local = !online || forResidents(row.edcTrgetType);
  const region = local ? regionByAddress(ctx, row.edcRdnmadr) : null;
  if (local && !region) return { rejected: "지역 모름" };
  const url = firstUrl(row.homepageUrl);
  if (!url) return { rejected: "링크 없음" };

  const time = [row.edcStartTime, row.edcColseTime].filter(Boolean).join("~");
  const timeText = [row.operDay, time].filter(Boolean).join(" ");
  return {
    sourceItemId: lectureId(row),
    category: lectureCategory(title, row.edcMthType),
    title,
    creatorText: null,
    startsOn,
    endsOn,
    applyEndsOn,
    timeText: timeText || null,
    placeName: (online && !local ? row.operInstitutionNm : row.edcPlace || row.operInstitutionNm) || null,
    address: local ? row.edcRdnmadr || null : null,
    sidoCode: region?.sidoCode ?? null,
    sigunguCode: region?.sigunguCode ?? null,
    isOnline: !local,
    lat: null,
    lng: null,
    targetText: row.edcTrgetType || null,
    conditions: lectureConditions(row),
    freeBasis: `lctreCost=${row.lctreCost}`,
    originalUrl: url,
    // homepageUrl은 운영 기관 누리집(collection.md 5절 original_site)
    originalSite: row.operInstitutionNm || row.insttNm || "운영 기관",
    imageUrl: null,
    imageLicense: null,
    listedOn: null,
    raw,
  };
}

export function lifelongLearningSource(apiKey: string, get: Fetcher = jsonFetcher("전국평생학습강좌")): Source {
  return {
    id: LIFELONG_LEARNING_ID,
    async *fetchPages() {
      // 공공데이터포털은 초당 10건까지(collection.md 2절)
      const wait = paced(8);
      for (let page = 1; ; page++) {
        await wait();
        const url =
          "https://api.data.go.kr/openapi/tn_pubr_public_lftm_lrn_lctre_api" +
          `?serviceKey=${portalKey(apiKey)}&type=json&pageNo=${page}&numOfRows=${PAGE}&lctreCost=0`;
        const { header, body } = response.parse(await get(url));
        // 03: 데이터 없음(마지막 쪽 다음)
        if (header.resultCode === "03") return;
        if (header.resultCode !== "00")
          throw new Error(`전국평생학습강좌 응답 ${header.resultCode} ${header.resultMsg}`);
        const items = body?.items;
        const rows = Array.isArray(items) ? items : items ? items.item : [];
        yield rows;
        if (!body || page * PAGE >= body.totalCount || rows.length === 0) return;
      }
    },
    normalize: normalizeLecture,
  };
}
