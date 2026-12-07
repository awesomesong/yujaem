// 서울시 공공서비스예약: 문화행사(OA-2269 ListPublicReservationCulture)·체육시설(OA-2266 ListPublicReservationSport)·교육(OA-2268 ListPublicReservationEducation)
// 명세: https://data.seoul.go.kr/dataList/OA-2269/S/1/datasetView.do · https://data.seoul.go.kr/dataList/OA-2266/S/1/datasetView.do · https://data.seoul.go.kr/dataList/OA-2268/S/1/datasetView.do
// 응답 칸은 2026-12-07 실제 호출로 확인: 등록일 칸이 없다, 과천·고양처럼 서울 밖 시설도 있다, DTLCONT 앞에 모든 항목에 같은 이용 안내가 붙는다
import { z } from "zod";
import type { CategorySlug } from "../../categories";
import { isCookingClass } from "../cooking";
import { hasHiddenCost } from "../free-rules";
import { type Fetcher, jsonFetcher } from "../http";
import { regionByName, regionBySigunguOnly } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay, numOrNull, plainText } from "../text";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const SEOUL_BOOKING_CULTURE_ID = "seoul-booking-culture";
export const SEOUL_BOOKING_SPORT_ID = "seoul-booking-sport";
export const SEOUL_BOOKING_EDUCATION_ID = "seoul-booking-education";
type Kind = "culture" | "sport" | "education";
const SERVICE: Record<Kind, string> = {
  culture: "ListPublicReservationCulture",
  sport: "ListPublicReservationSport",
  education: "ListPublicReservationEducation",
};
const PAGE = 1000;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const bookingRow = z.object({
  SVCID: z.string().min(1),
  SVCNM: z.string().min(1),
  MAXCLASSNM: text,
  MINCLASSNM: text,
  SVCSTATNM: text,
  PAYATNM: text,
  PLACENM: text,
  USETGTINFO: text,
  SVCURL: text,
  X: text,
  Y: text,
  SVCOPNBGNDT: text,
  SVCOPNENDDT: text,
  RCPTBGNDT: text,
  RCPTENDDT: text,
  AREANM: text,
  IMGURL: text,
  DTLCONT: text,
});
export type SeoulBookingRow = z.input<typeof bookingRow>;

const response = (service: string) =>
  z.object({
    [service]: z.object({
      list_total_count: z.number(),
      RESULT: z.object({ CODE: z.string(), MESSAGE: z.string() }),
      row: z.array(z.unknown()),
    }),
  });

// 문화행사 MINCLASSNM → 분야(사용자 결정 2026-12-07). 서울형키즈카페와 여기 없는 값은 분야 모름으로 거른다
const CULTURE_CATEGORY: Record<string, CategorySlug> = {
  공원탐방: "travel",
  산림여가: "travel",
  "전시/관람": "exhibition",
  문화행사: "exhibition",
  교육체험: "education",
};
/** 체육시설 → 운동·야외. 교육은 요리 수업이면 요리, 나머지는 소분류와 상관없이 무료 교육 */
export function seoulBookingCategory(kind: Kind, minClass: string, title = ""): CategorySlug | null {
  if (kind === "sport") return "sports";
  if (kind === "education") return isCookingClass(title) ? "cooking" : "education";
  return CULTURE_CATEGORY[minClass] ?? null;
}

/** 상세 글에서 모든 항목에 붙는 이용 안내(1·2절)를 빼고 '3. 상세내용' 뒤만 */
export function bookingDetail(dtl: string) {
  const at = dtl.indexOf("3. 상세내용");
  return plainText(at < 0 ? dtl : dtl.slice(at + "3. 상세내용".length));
}

function normalize(kind: Kind) {
  return (raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected => {
    const parsed = bookingRow.safeParse(raw);
    if (!parsed.success) return { rejected: "응답 모양" };
    const row = parsed.data;

    if (row.PAYATNM !== "무료") return { rejected: "유료" };
    const endsOn = isoDay(row.SVCOPNENDDT);
    const applyEndsOn = isoDay(row.RCPTENDDT);
    if (row.SVCSTATNM === "접수종료") return { rejected: "끝남" };
    if ((endsOn && endsOn < ctx.today) || (applyEndsOn && applyEndsOn < ctx.today)) return { rejected: "끝남" };
    const title = decodeEntities(row.SVCNM);
    const category = seoulBookingCategory(kind, row.MINCLASSNM, title);
    if (!category) return { rejected: "분야 모름" };
    if (hasHiddenCost(title, bookingDetail(row.DTLCONT))) return { rejected: "재료비" };
    const region = regionByName(ctx, "서울", row.AREANM) ?? regionBySigunguOnly(ctx, row.AREANM);
    if (!region) return { rejected: "지역 모름" };
    const url = firstUrl(row.SVCURL);
    if (!url) return { rejected: "링크 없음" };

    return {
      sourceItemId: row.SVCID,
      category,
      title,
      creatorText: null,
      startsOn: isoDay(row.SVCOPNBGNDT),
      endsOn,
      applyEndsOn,
      timeText: null,
      // '서울역사박물관>백인제가옥' → '서울역사박물관 백인제가옥'
      placeName: row.PLACENM.replace(/\s*>\s*/g, " ") || null,
      address: null,
      ...region,
      isOnline: false,
      lat: numOrNull(row.Y),
      lng: numOrNull(row.X),
      targetText: row.USETGTINFO || null,
      // 이 출처는 모두 예약해야 한다. 체육시설은 시설을 빌리는 것(collection.md 5절 conditions)
      conditions: kind === "sport" ? ["신청 필요", "시설 예약"] : ["신청 필요"],
      freeBasis: "PAYATNM=무료",
      originalUrl: url,
      originalSite: "서울시 공공서비스예약",
      imageUrl: row.IMGURL || null,
      // 서울 열린데이터광장 OA-2266·2268·2269 이용허락범위
      imageLicense: row.IMGURL ? "이용허락범위 제한 없음" : null,
      listedOn: null,
      raw,
    };
  };
}

export const normalizeSeoulBookingCulture = normalize("culture");
export const normalizeSeoulBookingSport = normalize("sport");
export const normalizeSeoulBookingEducation = normalize("education");

const IDS: Record<Kind, string> = {
  culture: SEOUL_BOOKING_CULTURE_ID,
  sport: SEOUL_BOOKING_SPORT_ID,
  education: SEOUL_BOOKING_EDUCATION_ID,
};

export function seoulBookingSource(
  kind: Kind,
  apiKey: string,
  get: Fetcher = jsonFetcher("서울 공공서비스예약"),
): Source {
  const service = SERVICE[kind];
  const schema = response(service);
  return {
    id: IDS[kind],
    async *fetchPages() {
      for (let start = 1; ; start += PAGE) {
        const url = `http://openapi.seoul.go.kr:8088/${apiKey}/json/${service}/${start}/${start + PAGE - 1}/`;
        const body = schema.parse(await get(url))[service];
        yield body.row;
        if (start + PAGE > body.list_total_count) return;
      }
    },
    normalize: normalize(kind),
  };
}
