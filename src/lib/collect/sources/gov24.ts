// 정부24 공공서비스(혜택): serviceList + supportConditions를 서비스ID로 잇는다. 취업 분야
// 명세: https://www.data.go.kr/data/15113968/openapi.do (Swagger: https://infuser.odcloud.kr/api/stages/44436/api-docs)
// 고르기 규칙: docs/tech/collection.md 3절, 실제 응답 10,870건으로 센 결과: research/job-support-sources/report.md
import { z } from "zod";
import { hasHiddenCost } from "../free-rules";
import { type Fetcher, jsonFetcher, portalKey } from "../http";
import { regionByAddress, sidoCodeOf, sidoShort } from "../region-resolve";
import { decodeEntities, firstUrl, isoDay } from "../text";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const GOV24_ID = "gov24";
const PAGE = 1000;
const API = "https://api.odcloud.kr/api/gov24/v3";
// 피드 대상 나이(04-spec.md 수용 조건 1 취업)
const AGE = { from: 20, to: 39 };

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

const serviceRow = z.object({
  서비스ID: z.string().min(1),
  서비스명: z.string().min(1),
  서비스목적요약: text,
  사용자구분: text,
  지원유형: text,
  지원내용: text,
  신청기한: text,
  소관기관명: text,
  소관기관유형: text,
  상세조회URL: text,
  등록일시: text,
});
const conditionRow = z.object({
  서비스ID: z.string().min(1),
  /** 대상 나이 시작·끝 */
  JA0110: z.number().nullish(),
  JA0111: z.number().nullish(),
  /** 구직자/실업자 'Y' */
  JA0327: z.string().nullish(),
});
// 원본(raw)에도 이 칸만 담는다: 조회수처럼 매일 바뀌는 칸이 있으면 모든 항목이 날마다 '수정됨'이 된다
const gov24Row = serviceRow.extend(conditionRow.shape);
export type Gov24Row = z.input<typeof gov24Row>;

const page = z.object({ totalCount: z.number(), data: z.array(z.unknown()) });

// 제목으로 가른다. 칸(JA…)만으로는 다른 대상이 함께 표시돼 섞인다
const OTHER_TARGET =
  /창업|재직|농업|어업|귀농|귀어|소상공인|사업주|장애인|노인|어르신|중장년|신중년|경력단절|경력보유|고령|제대군인|보훈|북한이탈|결혼이(민|주)|다문화|외국인|외국 ?국적|자활|장기근속|폐업|산재|퇴직자|여성|우먼|새일|학교 ?밖|꿈드림|청소년|한부모|취약계층|간호사|응시수수료 ?(면제|감면)|숙소/;
const JOB_ITSELF =
  /조사원|공공근로|공공일자리|공동체 ?일자리|동행일자리|예방단|진화대|감시원|일자리 제공|채용 우대|가산점|희망근로|일자리 ?사업/;
const UNEMPLOYMENT_PAY = /급여|실업크레딧|국민연금|고용보험|조기재취업|구직활동비|이주비|체불|생계비|직업능력개발수당/;
const JOB_WORDS =
  /취업|구직|면접|자격증|자격시험|응시|인턴|일경험|일 경험|이력서|자기소개|직업훈련|직업심리|직무|취준|미취업|행정체험/;
// 사람에 따라 본인 부담금이 생길 수 있는 훈련(사용자 결정: 싣지 않는다)
const MAY_COST = /내일배움카드|K-?디지털|국가기간.?전략산업/i;

function forJobSeeker(row: z.output<typeof gov24Row>, title: string) {
  if (!row.사용자구분.split("||").includes("개인") || row.JA0327 !== "Y") return false;
  if ((row.JA0110 ?? 0) > AGE.to || (row.JA0111 ?? 999) < AGE.from) return false;
  if (OTHER_TARGET.test(title) || JOB_ITSELF.test(title) || UNEMPLOYMENT_PAY.test(title)) return false;
  return JOB_WORDS.test(`${title} ${row.서비스목적요약}`);
}

type Period = { kind: "always" | "ended" | "unclear" } | { kind: "date"; startsOn: string | null; endsOn: string };

const pad = (n: string) => n.padStart(2, "0");
/** 달력에 있는 날짜만. Date.parse는 2026-02-30을 3월로 넘기므로 되돌려 견준다 */
function realDay(y: string, m: string, d: string) {
  const day = `${y}-${pad(m)}-${pad(d)}`;
  const time = Date.parse(`${day}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day) ? day : null;
}
const SEP = "\\s*[.\\-/년월]\\s*";
// 연·월·일 / 붙여 쓴 여덟 자리 / 물결·'부터' 뒤의 월·일(앞 날짜의 연도를 따른다)
const DAYS = new RegExp(
  `(?<!\\d)(20\\d\\d)${SEP}(\\d{1,2})${SEP}(\\d{1,2})(?!\\d)|(?<!\\d)(20\\d\\d)(\\d\\d)(\\d\\d)(?!\\d)|(?:[~～∼]|부터)\\s*(\\d{1,2})${SEP}(\\d{1,2})(?!\\d)`,
  "g",
);
// 날 없이 '2026. 2. ~ 2026. 11.'처럼 끝나는 달만 적은 것
const END_MONTH = /[~～∼]\s*(?:(20\d\d)\s*[.\-/년]\s*)?(\d{1,2})\s*(?:월|\.|$)/;

/** 사람이 쓴 신청 기한 글. 확실히 읽히는 것만 날짜·상시로 보고 나머지는 unclear */
export function gov24Period(raw: string | null | undefined, today: string): Period {
  const t = (raw ?? "").replace(/\s+/g, " ").trim();
  if (/^(연중 ?)?상시|^연중 ?신청/.test(t)) return { kind: "always" };
  if (/마감 ?완료/.test(t)) return { kind: "ended" };

  const days: string[] = [];
  let year: string | null = null;
  let unreadable = false;
  for (const m of t.matchAll(DAYS)) {
    year = m[1] ?? m[4] ?? year;
    if (!year) continue;
    const day = realDay(year, m[2] ?? m[5] ?? m[7], m[3] ?? m[6] ?? m[8]);
    if (day) days.push(day);
    else unreadable = true;
  }
  if (unreadable) return { kind: "unclear" };
  if (days.length > 0) {
    days.sort();
    const endsOn = days[days.length - 1];
    if (endsOn < today) return { kind: "ended" };
    return { kind: "date", startsOn: days.length > 1 ? days[0] : null, endsOn };
  }

  const years = [...t.matchAll(/(?<!\d)20\d\d(?!\d)/g)].map((m) => m[0]);
  if (years.length === 0) return { kind: "unclear" };
  const last = years.sort()[years.length - 1];
  if (last < today.slice(0, 4)) return { kind: "ended" };
  const month = END_MONTH.exec(t);
  if (month && `${month[1] ?? last}-${pad(month[2])}` < today.slice(0, 7)) return { kind: "ended" };
  return { kind: "unclear" };
}

type Place = Pick<ItemDraft, "sidoCode" | "sigunguCode" | "placeName" | "isNationwide">;

/** 시·도 이름으로 시작하는 지역 재단: '재단법인충남경제진흥원', '(재)대전일자리경제진흥원' */
const foundationSido = (name: string) =>
  /^(?:재단법인|\(재\)|사단법인)?\s*(서울|부산|대구|인천|전남광주|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)/.exec(
    name,
  )?.[1] ?? null;

function gov24Place(row: z.output<typeof gov24Row>, ctx: NormalizeContext): Place | null {
  const type = row.소관기관유형;
  const name = decodeEntities(row.소관기관명);
  if (type === "중앙행정기관" || type === "공공기관")
    return { sidoCode: null, sigunguCode: null, placeName: "전국", isNationwide: true };
  if (type === "시군구") {
    const hit = regionByAddress(ctx, name);
    return hit && { ...hit, placeName: null, isNationwide: false };
  }
  const short = sidoShort(type === "광역시도" ? name : (foundationSido(name) ?? ""));
  const sidoCode = short && sidoCodeOf(short);
  return sidoCode ? { sidoCode, sigunguCode: null, placeName: short, isNationwide: false } : null;
}

export function normalizeGov24(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = gov24Row.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const row = parsed.data;
  const title = decodeEntities(row.서비스명);

  if (!forJobSeeker(row, title)) return { rejected: "대상 아님" };
  if (row.지원유형.includes("융자") || MAY_COST.test(title)) return { rejected: "유료" };
  // 지원 내용의 '응시료 실비(10만원 한도)'는 내는 돈이 아니라 받는 돈이다. '재료 실비'만 비용으로 본다
  if (hasHiddenCost(title, row.지원내용.replace(/(?<!재료 ?)실비/g, ""))) return { rejected: "재료비" };
  const period = gov24Period(row.신청기한, ctx.today);
  if (period.kind === "ended") return { rejected: "끝남" };
  const place = gov24Place(row, ctx);
  if (!place) return { rejected: "지역 모름" };
  const url = /^https?:\/\//i.test(row.상세조회URL) ? firstUrl(row.상세조회URL) : null;
  if (!url) return { rejected: "링크 없음" };

  const dated = period.kind === "date" ? period : null;
  return {
    sourceItemId: row.서비스ID,
    category: "job",
    title,
    creatorText: null,
    startsOn: dated?.startsOn ?? null,
    endsOn: dated?.endsOn ?? null,
    applyEndsOn: dated?.endsOn ?? null,
    // 끝날만 읽힌 것은 날짜 하나짜리 행사처럼 보이지 않게 기간을 원문에 맡긴다
    periodUnclear: period.kind === "unclear" || (dated !== null && dated.startsOn === null),
    timeText: null,
    address: null,
    ...place,
    isOnline: false,
    lat: null,
    lng: null,
    // 지원 대상은 긴 본문이라 옮기지 않는다(04-spec.md 수용 조건 8)
    targetText: null,
    conditions: ["신청 필요"],
    freeBasis: "구직자가 받는 지원(JA0327=Y, 융자·본인 부담 사업 제외)",
    originalUrl: url,
    originalSite: "정부24",
    imageUrl: null,
    imageLicense: null,
    listedOn: isoDay(row.등록일시),
    raw: row,
  };
}

export function gov24Source(apiKey: string, get: Fetcher = jsonFetcher("정부24 공공서비스"), perPage = PAGE): Source {
  async function* pages(service: "serviceList" | "supportConditions") {
    for (let n = 1; ; n++) {
      const body = page.parse(
        await get(`${API}/${service}?page=${n}&perPage=${perPage}&serviceKey=${portalKey(apiKey)}`),
      );
      yield body.data;
      if (n * perPage >= body.totalCount) return;
      if (body.data.length === 0) throw new Error(`정부24 ${service} ${n}쪽이 비어 있음`);
    }
  }
  return {
    id: GOV24_ID,
    async *fetchPages() {
      const conditions = new Map<string, z.output<typeof conditionRow>>();
      for await (const rows of pages("supportConditions"))
        for (const raw of rows) {
          const row = conditionRow.safeParse(raw);
          if (row.success) conditions.set(row.data.서비스ID, row.data);
        }
      // 조건이 통째로 비면 모두 '대상 아님'이 되어 보이던 항목이 전부 내려간다. 실패로 남긴다
      if (conditions.size === 0) throw new Error("정부24 supportConditions 응답이 비어 있음");
      for await (const rows of pages("serviceList"))
        yield rows.map((raw) => {
          const row = serviceRow.safeParse(raw);
          return row.success ? { ...row.data, ...conditions.get(row.data.서비스ID) } : raw;
        });
    },
    normalize: normalizeGov24,
  };
}
