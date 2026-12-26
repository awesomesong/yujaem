// 서울 문화행사 정보(서울 열린데이터광장 OA-15486, 공공누리 1유형, 원천 서울문화포털)
// 명세: https://data.seoul.go.kr/dataList/openApiView.do?infId=OA-15486&srvType=S
// 응답 칸은 2026-12-07 실제 호출로 확인(research/auto-collection-sources/notes/public-events.md 6절)
import { z } from "zod";
import type { CategorySlug } from "../../categories";
import { hasHiddenCost } from "../free-rules";
import { fetchSource } from "../raw-data";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const SEOUL_CULTURE_ID = "seoul-culture";
const PAGE = 1000;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const seoulCultureRow = z.object({
  CODENAME: text,
  GUNAME: text,
  TITLE: z.string().min(1),
  DATE: text,
  PLACE: text,
  ORG_NAME: text,
  USE_TRGT: text,
  USE_FEE: text,
  PLAYER: text,
  PROGRAM: text,
  ETC_DESC: text,
  ORG_LINK: text,
  MAIN_IMG: text,
  RGSTDATE: text,
  STRTDATE: text,
  END_DATE: text,
  LOT: text,
  LAT: text,
  IS_FREE: text,
  HMPG_ADDR: z.string().min(1),
  PRO_TIME: text,
});
export type SeoulCultureRow = z.input<typeof seoulCultureRow>;

const seoulCultureResponse = z.object({
  culturalEventInfo: z.object({
    list_total_count: z.number(),
    RESULT: z.object({ CODE: z.string(), MESSAGE: z.string() }),
    row: z.array(z.unknown()),
  }),
});

// CODENAME → 분야(사용자 결정 2026-12-07). 여기 없는 값('기타' 포함)은 분야 모름으로 거른다
const SHOW = ["전시/미술", "클래식", "콘서트", "국악", "무용", "연극", "뮤지컬/오페라", "독주/독창회"];
export function seoulCategory(codename: string): CategorySlug | null {
  if (SHOW.includes(codename)) return "exhibition";
  if (codename === "교육/체험") return "education";
  if (codename.startsWith("축제")) return "travel";
  if (codename === "영화") return "movie";
  return null;
}

const day = (s: string) => (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);
const num = (s: string) => (s && Number.isFinite(Number(s)) ? Number(s) : null);

// 원문 링크 문서 id: 서울문화포털 주소의 cultcode. 없으면 주소 전체
function sourceItemId(row: z.output<typeof seoulCultureRow>) {
  return new URL(row.HMPG_ADDR).searchParams.get("cultcode") ?? row.HMPG_ADDR;
}

export function normalizeSeoulCulture(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = seoulCultureRow.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const row = parsed.data;

  if (row.IS_FREE !== "무료") return { rejected: "유료" };
  const endsOn = day(row.END_DATE);
  if (endsOn && endsOn < ctx.today) return { rejected: "끝남" };
  if (hasHiddenCost(row.USE_FEE, row.TITLE, row.PROGRAM, row.ETC_DESC)) return { rejected: "재료비" };
  const category = seoulCategory(row.CODENAME);
  if (!category) return { rejected: "분야 모름" };
  const region = ctx.region("서울", row.GUNAME);
  if (!region) return { rejected: "지역 모름" };

  return {
    sourceItemId: sourceItemId(row),
    category,
    title: row.TITLE.trim(),
    creatorText: null,
    startsOn: day(row.STRTDATE),
    endsOn,
    applyEndsOn: null,
    timeText: row.PRO_TIME || null,
    placeName: row.PLACE || null,
    address: null,
    ...region,
    isOnline: false,
    lat: num(row.LAT),
    lng: num(row.LOT),
    targetText: row.USE_TRGT || null,
    // 이 출처에는 신청·선착순을 밝히는 칸이 없다
    conditions: [],
    freeBasis: "IS_FREE=무료",
    originalUrl: row.HMPG_ADDR,
    originalSite: "서울문화포털",
    imageUrl: row.MAIN_IMG || null,
    imageLicense: row.MAIN_IMG ? "공공누리 제1유형" : null,
    listedOn: day(row.RGSTDATE),
    raw,
  };
}

type Fetcher = (url: string) => Promise<unknown>;

/** 실제 출처. 누적 데이터라 전체를 1000건씩 받고 끝난 것은 normalize에서 거른다 */
export function seoulCultureSource(apiKey: string, get: Fetcher = defaultGet): Source {
  return {
    id: SEOUL_CULTURE_ID,
    async *fetchPages() {
      for (let start = 1; ; start += PAGE) {
        const url = `http://openapi.seoul.go.kr:8088/${apiKey}/json/culturalEventInfo/${start}/${start + PAGE - 1}/`;
        const body = seoulCultureResponse.parse(await get(url)).culturalEventInfo;
        yield body.row;
        if (start + PAGE > body.list_total_count) return;
      }
    },
    normalize: normalizeSeoulCulture,
  };
}

async function defaultGet(url: string) {
  const res = await fetchSource(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`서울 문화행사 응답 ${res.status}`);
  return res.json();
}
