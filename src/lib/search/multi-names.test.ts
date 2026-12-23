// ADR 0012: 검색어의 지역·분야 이름이 여러 개면 그중 어느 하나에 맞는 항목을 모두 찾는다
import { describe, expect, it } from "vitest";
import type { CategorySlug } from "../categories";
import { NATIONWIDE, type Region, type Sido } from "../regions";
import type { SearchAi } from "./ai/types";
import { memoryCache } from "./cache";
import { searchWhere } from "./conditions";
import type { DateRange } from "./dates";
import { planSearch } from "./plan";
import { type Droppable, parseDrop, resolveSearch, resolveSearchFull } from "./resolve";
import { decodeSearchState, encodeSearchState } from "./state";
import { understand } from "./understand";

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  {
    code: "11",
    short: "서울",
    sigungu: [
      { code: "11110", name: "종로구" },
      { code: "11140", name: "중구" },
      { code: "11440", name: "마포구" },
    ],
  },
  {
    code: "26",
    short: "부산",
    sigungu: [
      { code: "26110", name: "중구" },
      { code: "26350", name: "해운대구" },
    ],
  },
];
const SEOUL = { sido: "11", sigungu: null };
const BUSAN = { sido: "26", sigungu: null };
const MAPO = { sido: "11", sigungu: "11440" };
const JONGNO = { sido: "11", sigungu: "11110" };
const u = (q: string, current = NATIONWIDE) => understand(q, SIDOS, current);
const r = (q: string, drop: Droppable[] = []) =>
  resolveSearch({ q, drop, category: "book", region: MAPO, sidos: SIDOS });

describe("이름 여러 개 알아듣기", () => {
  it("'서울 부산 전시'는 서울·부산 두 지역", () => {
    const x = u("서울 부산 전시");
    expect(x.regions).toEqual([SEOUL, BUSAN]);
    expect(x.categories).toEqual(["exhibition"]);
    expect(x.words).toEqual([]);
  });
  it("'취업 교육'은 두 분야, 찾을 말 없음", () => {
    const x = u("취업 교육");
    expect(x.categories).toEqual(["job", "education"]);
    expect(x.words).toEqual([]);
  });
  it("같은 시·도의 시·군·구가 있으면 시·도는 그 시·군·구에 흡수('서울 마포 전시' → 마포구)", () => {
    expect(u("서울 마포 전시").regions).toEqual([MAPO]);
  });
  it("시·군·구 두 개('마포구 종로구 전시')", () => {
    expect(u("마포구 종로구 전시").regions).toEqual([MAPO, JONGNO]);
  });
  it("다른 시·도의 시·군·구는 따로('부산 마포')", () => {
    expect(u("부산 마포").regions).toEqual([BUSAN, MAPO]);
  });
  it("여러 시·도에 있는 같은 이름('중구')은 고른 시·도에 없으면 지역이 아니고 낱말", () => {
    const x = u("중구 전시");
    expect(x.regions).toEqual([]);
    expect(x.words).toEqual(["중구"]);
  });
  it("'서울 부산 중구'의 중구는 두 시·도에 다 있어 낱말, 서울·부산은 지역", () => {
    const x = u("서울 부산 중구");
    expect(x.regions).toEqual([SEOUL, BUSAN]);
    expect(x.words).toEqual(["중구"]);
  });
});

describe("이름마다 딱지, 딱지 X는 그 이름 하나만", () => {
  it("딱지 [서울][부산][전시·공연], 뺄 이름은 이름마다", () => {
    const s = r("서울 부산 전시");
    expect(s.regions).toEqual([SEOUL, BUSAN]);
    expect(s.categories).toEqual(["exhibition"]);
    expect(s.conditions.map((c) => c.condition)).toEqual([
      { kind: "region", label: "서울" },
      { kind: "region", label: "부산" },
      { kind: "category", slug: "exhibition" },
    ]);
    expect(s.conditions.map((c) => c.drop)).toEqual(["region:11", "region:26", "category"]);
  });
  it("[부산]을 빼면 서울만, 둘 다 빼면 전국", () => {
    const one = r("서울 부산 전시", ["region:26"]);
    expect(one.regions).toEqual([SEOUL]);
    expect(one.conditions.map((c) => c.drop)).toEqual(["region:11", "category"]);
    const both = r("서울 부산 전시", ["region:11", "region:26"]);
    expect(both.regions).toEqual([NATIONWIDE]);
    expect(both.conditions.map((c) => c.drop)).toEqual(["category"]);
  });
  it("'region'은 지역을 모두 뺀다('전국 보기' 링크)", () => {
    expect(r("서울 부산 전시", ["region"]).regions).toEqual([NATIONWIDE]);
  });
  it("두 분야 중 하나를 빼면 남은 분야, 둘 다 빼면 모든 분야", () => {
    expect(r("취업 교육", ["category:job"]).categories).toEqual(["education"]);
    expect(r("취업 교육", ["category:job", "category:education"]).categories).toEqual([]);
  });
  it("이름이 하나면 지금처럼 'region'·'category'", () => {
    const s = r("부산 전시");
    expect(s.regions).toEqual([BUSAN]);
    expect(s.conditions.map((c) => c.drop)).toEqual(["region", "category"]);
  });
  it("검색어에 이름이 없으면 고른 지역·분야", () => {
    const s = r("사진전");
    expect(s.regions).toEqual([MAPO]);
    expect(s.categories).toEqual(["book"]);
  });
});

describe("AI는 코드가 알아낸 여러 이름을 덮지 않는다", () => {
  const ai: SearchAi = async () => ({
    ok: true,
    value: {
      conditions: { category: "education", sido_code: "11", sigungu_code: "11440", date: null, keywords: [] },
      suggestions: [],
    },
  });
  const full = (q: string) =>
    resolveSearchFull({
      q,
      drop: [],
      category: null,
      region: NATIONWIDE,
      sidos: SIDOS,
      today: "2026-12-21",
      deps: { ai, cache: memoryCache() },
    });
  it("'오늘 취업 교육'은 두 분야 그대로", async () => {
    const s = await full("오늘 취업 교육");
    expect(s.categories).toEqual(["job", "education"]);
    expect(s.terms).toEqual([]);
  });
  it("'오늘 서울 부산 전시'는 두 지역 그대로(AI의 마포구로 좁히지 않는다)", async () => {
    expect((await full("오늘 서울 부산 전시")).regions).toEqual([SEOUL, BUSAN]);
  });
});

describe("뺀 이름 읽기", () => {
  it("이름마다 뺀 값을 받고, 목록 밖 값은 버린다", () => {
    expect(parseDrop("region:11,category:book,category:nope,region:x,region:123")).toEqual([
      "region:11",
      "category:book",
    ]);
    expect(parseDrop("region,region:11440")).toEqual(["region", "region:11440"]);
  });
});

describe("'전국 보기'는 지역을 모두 뺀다", () => {
  it("'서울 부산 전시' 0개 화면의 넓혀 보기", async () => {
    const p = await planSearch({
      q: "서울 부산 전시",
      drop: [],
      category: null,
      region: MAPO,
      sidos: SIDOS,
      today: "2026-12-21",
      deps: { ai: null, cache: null },
    });
    expect(p.empty.widen?.label).toBe("전국 보기");
    expect(new URL(p.empty.widen?.href ?? "", "http://x").searchParams.get("drop")).toBe("region");
  });
});

describe("DB 조건 만들기", () => {
  const where = (categories: CategorySlug[], regions: Region[], date: DateRange | null = null) =>
    searchWhere({ categories, regions, date });
  it("분야 하나는 eq, 여럿은 in, 없으면 조건 없음", () => {
    expect(where(["book"], [NATIONWIDE])).toEqual(["category.eq.book"]);
    expect(where(["job", "education"], [NATIONWIDE])).toEqual(["category.in.(job,education)"]);
    expect(where([], [NATIONWIDE])).toEqual([]);
  });
  it("지역 여럿은 각 지역 조건을 OR 하나로, 전국이 섞이면 지역 조건 없음", () => {
    const [seoul] = where([], [SEOUL]);
    const [busan] = where([], [BUSAN]);
    expect(where([], [SEOUL, BUSAN])).toEqual([`${seoul},${busan}`]);
    expect(seoul).toContain("sido_code.eq.11");
    expect(where([], [SEOUL, NATIONWIDE])).toEqual([]);
  });
  it("날짜는 기간이 겹치는 두 조건", () => {
    expect(where([], [NATIONWIDE], { from: "2026-12-26", to: "2026-12-27" })).toEqual([
      "starts_on.is.null,starts_on.lte.2026-12-27",
      "ends_on.is.null,ends_on.gte.2026-12-26",
    ]);
  });
});

describe("다음 쪽 조건 싸기", () => {
  it("여러 분야·지역이 오간다", () => {
    const f = { categories: ["job", "education"] as const, regions: [SEOUL, BUSAN], terms: ["사진"], date: null };
    const back = decodeSearchState(encodeSearchState({ ...f, categories: [...f.categories] }), SIDOS);
    expect(back).toEqual({ ...f, categories: [...f.categories] });
  });
  it("목록 밖 값·옛 모양은 null", () => {
    const bad = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    expect(decodeSearchState(bad({ c: null, r: "11", t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: ["nope"], r: ["11"], t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: [], r: ["99999"], t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: [], r: [], t: [], d: null }), SIDOS)).toBeNull();
  });
});
