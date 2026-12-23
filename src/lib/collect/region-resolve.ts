// 출처의 지역 글·코드 → regions 표의 시·군·구. 규칙은 docs/tech/collection.md 5절 regions
import type { NormalizeContext, RegionHit } from "./types";

// 출처가 쓰는 시·도 이름 → regions.sido_name(짧은 이름). 광주·전남은 2026-07-01 전남광주로 합쳐졌다
const SIDO_NAMES: Record<string, string[]> = {
  서울: ["서울특별시", "서울시"],
  부산: ["부산광역시", "부산시"],
  대구: ["대구광역시", "대구시"],
  인천: ["인천광역시", "인천시"],
  전남광주: ["전남광주통합특별시", "전남광주통합", "광주광역시", "광주", "전라남도", "전남"],
  대전: ["대전광역시", "대전시"],
  울산: ["울산광역시", "울산시"],
  세종: ["세종특별자치시", "세종시"],
  경기: ["경기도"],
  강원: ["강원특별자치도", "강원도"],
  충북: ["충청북도"],
  충남: ["충청남도"],
  전북: ["전북특별자치도", "전라북도"],
  경북: ["경상북도"],
  경남: ["경상남도"],
  제주: ["제주특별자치도", "제주도"],
};
const SIDO_SHORT = new Map<string, string>();
for (const [short, others] of Object.entries(SIDO_NAMES)) {
  SIDO_SHORT.set(short, short);
  for (const name of others) SIDO_SHORT.set(name, short);
}

/** 시·도 이름 → 짧은 이름. 모르면 null */
export const sidoShort = (name: string) => SIDO_SHORT.get(name.trim()) ?? null;

// 짧은 이름 → regions.sido_code(행정표준코드 시·도 2자리). 시·도 전체 사업처럼 시·군·구가 없는 항목에 쓴다
const SIDO_CODES: Record<string, string> = {
  서울: "11",
  전남광주: "12",
  부산: "26",
  대구: "27",
  인천: "28",
  대전: "30",
  울산: "31",
  세종: "36",
  경기: "41",
  충북: "43",
  충남: "44",
  경북: "47",
  경남: "48",
  제주: "50",
  강원: "51",
  전북: "52",
};
export const sidoCodeOf = (short: string) => SIDO_CODES[short] ?? null;
const SIDO_BY_CODE = new Map(Object.entries(SIDO_CODES).map(([short, code]) => [code, short]));
export const sidoShortByCode = (code: string) => SIDO_BY_CODE.get(code) ?? null;

/** 시·도 + 시·군·구 이름. 일반구('수원시 장안구'·'장안구')는 시로, 세종은 시·군·구 없이 */
export function regionByName(ctx: NormalizeContext, sido: string, sigungu: string): RegionHit | null {
  const short = sidoShort(sido);
  if (!short) return null;
  if (short === "세종") return ctx.region("세종", "세종시");
  const name = sigungu.trim();
  if (!name) return null;
  return ctx.region(short, name) ?? ctx.region(short, name.split(/\s+/)[0]);
}

/** 주소 글: 앞 낱말이 시·도, 다음 낱말이 시·군·구('경기도 수원시 장안구 …' → 수원시) */
export function regionByAddress(ctx: NormalizeContext, address: string | null | undefined): RegionHit | null {
  const words = (address ?? "").trim().split(/\s+/);
  if (words.length < 2 && sidoShort(words[0] ?? "") !== "세종") return null;
  return regionByName(ctx, words[0], words[1] ?? "");
}

/** 법정동 시·군·구 5자리. 일반구 코드(41111 수원시 장안구)는 시 코드(41110)로 */
export function regionByCode(ctx: NormalizeContext, code: string | null | undefined): RegionHit | null {
  if (!code || !/^\d{5}$/.test(code) || !ctx.regionCode) return null;
  return ctx.regionCode(code) ?? ctx.regionCode(`${code.slice(0, 4)}0`);
}

/** 시·도 없이 시·군·구 이름만 올 때('과천시'): 전국에서 하나로 정해지면 그것. '중구'처럼 여럿이면 null */
export function regionBySigunguOnly(ctx: NormalizeContext, sigungu: string): RegionHit | null {
  const hits = Object.keys(SIDO_NAMES)
    .map((short) => (short === "세종" ? null : ctx.region(short, sigungu.trim())))
    .filter((h): h is RegionHit => h !== null);
  return hits.length === 1 ? hits[0] : null;
}
