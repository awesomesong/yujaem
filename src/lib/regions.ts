// 시·도 > 시·군·구. 목록의 원본은 DB `regions` 표(행정표준코드 법정동 5자리)이고, 여기는 모양과 규칙만
// 고른 지역은 주소 `?region=`(all·시·도 2자리·시·군·구 5자리) → 쿠키 `region` → 전국 순으로 정한다

type Sigungu = { code: string; name: string };
export type Sido = { code: string; short: string; sigungu: Sigungu[] };

/** 고른 지역(코드). sido가 'all'이면 전국, sigungu가 null이면 시·도 전체 */
export type Region = { sido: string; sigungu: string | null };

export const NATIONWIDE: Region = { sido: "all", sigungu: null };
export const REGION_COOKIE = "region";

// 시·도 순서: 서울·전남광주·광역시·세종, 그다음 도(경기·강원·충북·충남·전북·경북·경남·제주). 광주·전남은 2026-07-01 전남광주(12)로 합쳐졌다
const SIDO_ORDER = ["11", "12", "26", "27", "28", "30", "31", "36", "41", "51", "43", "44", "52", "47", "48", "50"];
// 시·군·구 없이 시·도 전체만 고르는 곳
const SIDO_ONLY = new Set(["36"]);

export type RegionRow = { sido_code: string; sido_name: string; sigungu_code: string; sigungu_name: string };

/** DB 줄 → 고르기 목록. 맨 앞 전국, 시·군·구는 가나다순 */
export function buildSidoList(rows: RegionRow[]): Sido[] {
  const bySido = new Map<string, Sido>();
  for (const r of rows) {
    const code = r.sido_code.trim();
    const sido = bySido.get(code) ?? { code, short: r.sido_name, sigungu: [] };
    if (!SIDO_ONLY.has(code)) sido.sigungu.push({ code: r.sigungu_code.trim(), name: r.sigungu_name });
    bySido.set(code, sido);
  }
  const rank = (code: string) => {
    const i = SIDO_ORDER.indexOf(code);
    return i < 0 ? SIDO_ORDER.length : i;
  };
  const sidos = [...bySido.values()].sort((a, b) => rank(a.code) - rank(b.code));
  for (const s of sidos) s.sigungu.sort((a, b) => a.name.localeCompare(b.name, "ko"));
  return [{ code: "all", short: "전국", sigungu: [] }, ...sidos];
}

/**
 * 지역 목록을 불러오되, 실패해도 화면을 멈추지 않는다: 못 읽으면 '전국' 한 줄(드롭다운이 비지 않게)과 loaded: false.
 * 지역은 머리줄 드롭다운에만 쓰여, 그것 때문에 약관·탈퇴·상세 화면 전체가 오류가 나면 안 된다
 */
export async function sidosOrNationwide(load: () => Promise<Sido[]>): Promise<{ sidos: Sido[]; loaded: boolean }> {
  try {
    return { sidos: await load(), loaded: true };
  } catch {
    return { sidos: buildSidoList([]), loaded: false };
  }
}

/** 지역 코드 모양인가(시·도 2자리, 시·군·구 5자리). 목록에 있는지는 parseRegion이 본다 */
export const isRegionCode = (value: string) => /^\d{2}(\d{3})?$/.test(value);

/** 주소·쿠키 값 → 목록에 있는 지역. 없거나 모르는 값이면 null */
export function parseRegion(value: string | null | undefined, sidos: Sido[]): Region | null {
  if (value === "all") return NATIONWIDE;
  if (!value || !isRegionCode(value)) return null;
  const sido = sidos.find((s) => s.code === value.slice(0, 2));
  if (!sido) return null;
  if (value.length === 2) return { sido: sido.code, sigungu: null };
  return sido.sigungu.some((g) => g.code === value) ? { sido: sido.code, sigungu: value } : null;
}

export const pickRegion = (url: string | null | undefined, cookie: string | null | undefined, sidos: Sido[]) =>
  parseRegion(url, sidos) ?? parseRegion(cookie, sidos) ?? NATIONWIDE;

export const regionValue = (r: Region) => r.sigungu ?? r.sido;

/** 검색 중에는 여러 지역을 주소에 함께 둔다. 하나만 기억할 때는 복수 지역을 전국으로 바꾼다. */
export type SearchRegion = Region | Region[];
export const singleRegion = (r: SearchRegion) => (Array.isArray(r) ? (r.length === 1 ? r[0] : NATIONWIDE) : r);
export const regionValues = (r: SearchRegion) => (Array.isArray(r) ? r.map(regionValue).join(",") : regionValue(r));

export function parseSearchRegion(value: string | null | undefined, sidos: Sido[]): SearchRegion | null {
  if (!value?.includes(",")) return parseRegion(value, sidos);
  // 검색어 100자 안에서 나올 수 있는 이름보다 긴 목록이나 부분적으로 잘못된 주소는 통째로 무시한다.
  const codes = value.split(",", 51);
  if (codes.length > 50 || codes.includes("all") || new Set(codes).size !== codes.length) return null;
  const regions = codes.map((code) => parseRegion(code, sidos));
  return regions.every((r): r is Region => r !== null) ? regions : null;
}

function names(r: Region, sidos: Sido[]) {
  const sido = sidos.find((s) => s.code === r.sido);
  const sigungu = sido?.sigungu.find((g) => g.code === r.sigungu);
  return { sido: sido && sido.code !== "all" ? sido.short : null, sigungu: sigungu?.name ?? null };
}

/** 지역 버튼 글: 휴대폰 '마포구'·'서울'·'전국', PC '서울 마포구'·'서울 전체'·'전국' */
export function regionLabel(r: Region, sidos: Sido[], desktop: boolean) {
  const n = names(r, sidos);
  if (!n.sido) return "전국";
  if (!n.sigungu) return desktop ? `${n.sido} 전체` : n.sido;
  return desktop ? `${n.sido} ${n.sigungu}` : n.sigungu;
}

/** 제목·빈 화면에 넣는 지역 이름: '마포구'·'서울'·'전국' */
export const placeName = (r: Region, sidos: Sido[]) => regionLabel(r, sidos, false);

/** 한 단계 넓힌 지역: 시·군·구 → 시·도 전체 → 전국 → 없음 */
export function widen(r: Region): Region | null {
  if (r.sigungu) return { sido: r.sido, sigungu: null };
  if (r.sido !== "all") return NATIONWIDE;
  return null;
}

/** 넓힌 지역 버튼 글: '서울 전체 보기'·'전국 보기' */
export const widenLabel = (r: Region, sidos: Sido[]) => `${regionLabel(r, sidos, true)} 보기`;
