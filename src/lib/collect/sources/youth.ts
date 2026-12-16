// 온통청년 청년정책 getPlcy. 취업 분야
// 명세: https://www.youthcenter.go.kr/cmnFooter/openapiIntro/oaiDoc
// 고르기 규칙: docs/tech/collection.md 3절, 실제 응답 4,000건으로 센 결과: research/job-support-sources/report.md
import { z } from "zod";
import { hasHiddenCost } from "../free-rules";
import { type Fetcher, jsonFetcher } from "../http";
import { AGE, JOB_ITSELF, JOB_WORDS, MAY_COST, OTHER_TARGET, UNEMPLOYMENT_PAY } from "../job-rules";
import { regionByAddress, regionByCode, sidoCodeOf, sidoShort, sidoShortByCode } from "../region-resolve";
import { decodeEntities, isoDay, plainText } from "../text";
import type { ItemDraft, NormalizeContext, Rejected, Source } from "../types";

export const YOUTH_ID = "youth-policy";
const PAGE = 100;
const API = "https://www.youthcenter.go.kr/go/ythip/getPlcy";
const DETAIL = "https://www.youthcenter.go.kr/youthPolicy/ythPlcyTotalSearch/ythPlcyDetail";

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");

// 원본(raw)에도 이 칸만 담는다: 조회수(inqCnt)가 들어가면 모든 항목이 날마다 '수정됨'이 된다
const youthRow = z.object({
  plcyNo: z.string().regex(/^\d+$/),
  plcyNm: z.string().trim().min(1),
  plcyExplnCn: text,
  plcySprtCn: text,
  plcyAplyMthdCn: text,
  /** 중분류. 쉼표로 여럿 */
  mclsfNm: text,
  /** 취업 요건 코드. 쉼표로 여럿 */
  jobCd: text,
  sprtTrgtMinAge: text,
  sprtTrgtMaxAge: text,
  /** 신청 기간 구분과 'YYYYMMDD ~ YYYYMMDD'(여러 번이면 \N으로 이어짐) */
  aplyPrdSeCd: text,
  aplyYmd: text,
  bizPrdEndYmd: text,
  /** 시·군·구 5자리. 쉼표로 여럿 */
  zipCd: text,
  pvsnInstGroupCd: text,
  sprvsnInstCdNm: text,
  frstRegDt: text,
});
export type YouthRow = z.input<typeof youthRow>;
type Row = z.output<typeof youthRow>;

const page = z.object({
  resultCode: z.literal(200),
  result: z.object({ pagging: z.object({ totCount: z.number() }), youthPolicyList: z.array(z.unknown()) }),
});

const JOB_OPEN = ["0013003", "0013010"]; // 미취업자, 제한 없음
const PERIOD = { dated: "0057001", always: "0057002", closed: "0057003" };
const CENTRAL = "0054001"; // 제공 기관이 중앙부처

// 분류는 '취업'이지만 신청하는 쪽이 기업·기관인 사업
const FOR_COMPANY =
  /도약장려금|취업장려금|(고용|청끌|강소) ?(우수)?기업|청끌|관광기업|게임사|벤처기업|고용의무제|고용촉진|고용안심|근로환경|혁신프로젝트|자치단체 지원|지역인재 ?(추천|채용)|돌봄보조|청년사업단|연수단원|무대기술|프로스포츠|채용정보/;
// 대학·고등학교가 신청하거나 그 학교 학생만 받는 사업
const FOR_SCHOOL =
  /대학일자리|대학별|대학-|대학지원체계|\[[가-힣]+대\]|인재양성체계|얼라이언스|영커리언스|특성화고|고교|고졸자|계약학과|엔지니어 육성|아르바이트/;
// 구직 지원이 아닌 산업·정착 사업
const NOT_JOB_SUPPORT =
  /어촌|농부|농촌|농지|스마트팜|도시근로자|보증|이스포츠|해커톤|산단|지식산업|메이커|창조기업|드림카페|전문인력|기술 ?인력|혁신인재|에너지 플러스|귀환|웰컴/;
// 하루 열리는 행사. 출처가 '상시'로 적어도 상시라고 보이지 않는다
const ONE_DAY = /박람회|설명회|매칭데이/;
const SELF_PAY = /(신청자|본인|참여자|자비) ?부담(?!금? ?없)/;

const list = (s: string) =>
  s
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

function forJobSeeker(row: Row, title: string) {
  if (!list(row.mclsfNm).includes("취업") || !list(row.jobCd).some((c) => JOB_OPEN.includes(c))) return false;
  const max = Number(row.sprtTrgtMaxAge) || 999; // 0은 제한 없음
  if ((Number(row.sprtTrgtMinAge) || 0) > AGE.to || max < AGE.from) return false;
  // 정부24의 '구직활동비'는 실업급여류지만 '청년 구직활동비'는 지자체가 구직자에게 주는 지원금이다
  const named = title.replace(/청년 ?구직활동비/, "");
  if (
    [OTHER_TARGET, JOB_ITSELF, UNEMPLOYMENT_PAY, FOR_COMPANY, FOR_SCHOOL, NOT_JOB_SUPPORT].some((re) => re.test(named))
  )
    return false;
  return JOB_WORDS.test(`${title} ${row.plcyExplnCn} ${row.plcySprtCn}`);
}

type Period = { startsOn: string | null; endsOn: string | null; unclear: boolean };
const UNCLEAR: Period = { startsOn: null, endsOn: null, unclear: true };

/** 달력에 있는 날짜만. Date.parse는 2026-02-30을 3월로 넘기므로 되돌려 견준다 */
function realDay(s: string) {
  const day = isoDay(s);
  return day && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day) ? day : null;
}

const ymd = (y: string, m: string, d: string) => realDay(`${y}${m.padStart(2, "0")}${d.padStart(2, "0")}`);

/** 본문의 '신청기간: 2026. 7. 27. ~ 12. 18.' 끝 해를 생략하면 시작 해 */
function writtenPeriod(body: string): Period | null {
  const m =
    /신청 ?기간\s*[:：]\s*(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\s*\.?\s*~\s*(?:(20\d\d)\s*\.\s*)?(\d{1,2})\s*\.\s*(\d{1,2})/.exec(
      body,
    );
  if (!m) return null;
  const startsOn = ymd(m[1], m[2], m[3]);
  const endsOn = ymd(m[4] ?? m[1], m[5], m[6]);
  return startsOn && endsOn && startsOn <= endsOn ? { startsOn, endsOn, unclear: false } : null;
}

/** 신청 기간. 끝났으면 null */
function youthPeriod(row: Row, title: string, today: string): Period | null {
  if (row.aplyPrdSeCd === PERIOD.closed) return null;
  if (row.aplyPrdSeCd === PERIOD.dated) {
    const ranges = [...row.aplyYmd.matchAll(/(\d{8})\s*~\s*(\d{8})/g)]
      .map((m) => ({ startsOn: realDay(m[1]), endsOn: realDay(m[2]), unclear: false }))
      .filter((r) => r.startsOn && r.endsOn && r.startsOn <= r.endsOn)
      .sort((a, b) => ((a.endsOn ?? "") < (b.endsOn ?? "") ? -1 : 1));
    if (ranges.length === 0) return UNCLEAR;
    return ranges.find((r) => (r.endsOn ?? "") >= today) ?? null;
  }
  // 상시로 적고 내리지 않은 것: 사업 기간, 행사 날짜, 제목의 해로 가린다
  const bizEnd = realDay(row.bizPrdEndYmd);
  if (bizEnd && bizEnd < today) return null;
  const held = /일\s*시\s*[:：]\s*(20\d\d)\s*[.년]\s*(\d{1,2})\s*[.월]\s*(\d{1,2})/.exec(
    `${row.plcyExplnCn} ${row.plcySprtCn}`,
  );
  if (held && `${held[1]}-${held[2].padStart(2, "0")}-${held[3].padStart(2, "0")}` < today) return null;
  const planned = ONE_DAY.test(title) && /(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*예정/.exec(row.plcySprtCn);
  if (planned && `${planned[1]}-${planned[2].padStart(2, "0")}` < today.slice(0, 7)) return null;
  const year = /(?<!\d)(20\d\d)(?!\d)/.exec(title)?.[1];
  if (year && year < today.slice(0, 4)) return null;
  const written = writtenPeriod(`${row.plcyExplnCn}\n${row.plcySprtCn}\n${row.plcyAplyMthdCn}`);
  if (written) return (written.endsOn ?? "") < today ? null : written;
  if (row.aplyPrdSeCd !== PERIOD.always || ONE_DAY.test(title)) return UNCLEAR;
  return { startsOn: null, endsOn: null, unclear: false };
}

type Place = Pick<ItemDraft, "sidoCode" | "sigunguCode" | "placeName" | "isNationwide">;
const GWANGJU = "12210,12240,12270,12300,12330";
// 시·도 대부분에 열려 있으면 전국. 지역 코드 몇 개를 빠뜨린 사업이 있어 전부를 요구하지 않는다
const NATIONWIDE_SIDO = 12;
// 한 시·도의 이만큼이면 시·도 전체로 본다. 제주는 시가 둘뿐
const SIDO_WIDE = 5;

const sidoPlace = (short: string | null): Place | null => {
  const sidoCode = short && sidoCodeOf(short);
  return sidoCode ? { sidoCode, sigunguCode: null, placeName: short, isNationwide: false } : null;
};

/** 주관 기관 이름 '전남광주통합특별시 광양시 …과' → 그 시·군·구, 시·도 부서면 시·도 */
function organizerPlace(name: string, ctx: NormalizeContext): Place | null {
  const short = sidoShort(name.split(/\s+/)[0]);
  if (short === "세종") return sidoPlace(short);
  const hit = regionByAddress(ctx, name);
  return hit ? { ...hit, placeName: null, isNationwide: false } : sidoPlace(short);
}

function youthPlace(row: Row, title: string, ctx: NormalizeContext): Place | null {
  const hits = new Map<string, string>();
  for (const code of list(row.zipCd)) {
    const hit = regionByCode(ctx, code);
    if (hit) hits.set(hit.sigunguCode, hit.sidoCode);
  }
  const sidos = new Set(hits.values());
  if (sidos.size > 1) {
    if (row.pvsnInstGroupCd !== CENTRAL) return organizerPlace(row.sprvsnInstCdNm, ctx);
    return sidos.size >= NATIONWIDE_SIDO
      ? { sidoCode: null, sigunguCode: null, placeName: "전국", isNationwide: true }
      : null;
  }
  const [sidoCode] = sidos;
  if (!sidoCode) return organizerPlace(row.sprvsnInstCdNm, ctx);
  const short = sidoShortByCode(sidoCode);
  if (short === "세종") return sidoPlace(short);
  const [sigunguCode] = hits.keys();
  // '서산시 일자리종합센터 …'에 태안군 코드처럼 제목과 어긋나면 제목을 따른다
  const named = hits.size === 1 ? regionByAddress(ctx, `${short} ${title}`) : null;
  if (named) return { ...named, placeName: null, isNationwide: false };
  if (hits.size === 1) return { sidoCode, sigunguCode, placeName: null, isNationwide: false };
  if (hits.size < SIDO_WIDE && short !== "제주") return null;
  const place = sidoPlace(short);
  // 옛 광주광역시 다섯 구만 받는 사업: 지역은 전남광주로 걸리지만 장소 줄은 사실대로
  return place && [...hits.keys()].sort().join() === GWANGJU ? { ...place, placeName: "광주" } : place;
}

export function normalizeYouth(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected {
  const parsed = youthRow.safeParse(raw);
  if (!parsed.success) return { rejected: "응답 모양" };
  const row = parsed.data;
  const title = decodeEntities(row.plcyNm);

  if (!forJobSeeker(row, title)) return { rejected: "대상 아님" };
  if (MAY_COST.test(title)) return { rejected: "유료" };
  // '응시료 실비'는 돌려받는 돈이다(정부24와 같음). '재료 실비'만 비용으로 본다
  let support = plainText(row.plcySprtCn);
  // 월급을 주는 사업의 '자부담'은 채용 기관 몫, '본인부담금'은 4대보험이라 신청자가 내는 돈이 아니다
  if (/인건비|임금|급여|시급/.test(support)) support = support.replace(/자부담|본인 ?부담/g, "");
  if (SELF_PAY.test(support) || hasHiddenCost(title, support.replace(/(?<!재료 ?)실비/g, "")))
    return { rejected: "재료비" };
  const period = youthPeriod(row, title, ctx.today);
  if (!period) return { rejected: "끝남" };
  const place = youthPlace(row, title, ctx);
  if (!place) return { rejected: "지역 모름" };

  return {
    sourceItemId: row.plcyNo,
    category: "job",
    title,
    creatorText: null,
    startsOn: period.startsOn,
    endsOn: period.endsOn,
    applyEndsOn: period.endsOn,
    periodUnclear: period.unclear,
    timeText: null,
    address: null,
    ...place,
    isOnline: false,
    lat: null,
    lng: null,
    // 지원 대상은 긴 본문이라 옮기지 않는다(04-spec.md 수용 조건 8)
    targetText: null,
    conditions: ["신청 필요"],
    freeBasis: "구직자가 받는 지원(중분류 취업, 미취업자·제한 없음, 본인 부담 사업 제외)",
    originalUrl: `${DETAIL}/${row.plcyNo}`,
    originalSite: "온통청년",
    imageUrl: null,
    imageLicense: null,
    listedOn: isoDay(row.frstRegDt),
    // 고른 기간도 담는다: 여러 번 받는 사업은 응답이 그대로여도 날이 지나면 다음 기간으로 고쳐야 한다
    raw: { ...row, period: [period.startsOn, period.endsOn] },
  };
}

export function youthSource(apiKey: string, get: Fetcher = jsonFetcher("온통청년 청년정책"), pageSize = PAGE): Source {
  return {
    id: YOUTH_ID,
    async *fetchPages() {
      for (let n = 1; ; n++) {
        const query = new URLSearchParams({
          apiKeyNm: apiKey,
          pageNum: `${n}`,
          pageSize: `${pageSize}`,
          rtnType: "json",
        });
        const { result } = page.parse(await get(`${API}?${query}`));
        yield result.youthPolicyList;
        if (n * pageSize >= result.pagging.totCount) return;
        if (result.youthPolicyList.length === 0) throw new Error(`온통청년 ${n}쪽이 비어 있음`);
      }
    },
    normalize: normalizeYouth,
  };
}
