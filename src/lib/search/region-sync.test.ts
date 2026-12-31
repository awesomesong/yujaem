import { expect, it } from "vitest";
import { feedHref } from "../feed-href";
import { NATIONWIDE, parseSearchRegion, type Sido } from "../regions";
import type { SearchAi } from "./ai/types";
import { planSearch } from "./plan";
import { parseDrop } from "./resolve";

const seoul = { sido: "11", sigungu: null };
const busan = { sido: "26", sigungu: null };
const mapo = { sido: "11", sigungu: "11440" };
const sidos: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
  { code: "26", short: "부산", sigungu: [] },
];
const plan = (q: string, drop = "", ai: SearchAi | null = null) =>
  planSearch({
    q,
    region: seoul,
    category: null,
    sidos,
    drop: parseDrop(drop, seoul),
    today: "2026-12-25",
    deps: { ai, cache: null },
  });

it("충돌 링크는 검색어가 우선이고 검색을 지워도 그 지역이다", async () => {
  const p = await plan("부산 전시");
  expect(p.search.regions).toEqual([busan]);
  expect(p.empty.clearHref).toBe("/?region=26");
  expect(p.empty.widen?.href).toContain("region=all");
});

it("직접 선택은 검색어의 지역만 대체하고 이미 뺀 분야는 살리지 않는다", async () => {
  const p = await plan("부산 전시", "category,picked");
  expect(p.search.regions).toEqual([seoul]);
  expect(p.search.conditions).toEqual([]);
  expect(p.search.terms).toEqual([]);
  expect(p.empty.widen?.href).toContain("picked");
  expect((await plan("부산 전시", "picked")).search.categories).toEqual(["exhibition"]);
});

it("목록에 없는 지역·중복·전국이 섞인 복수 주소는 일부만 적용하지 않는다", () => {
  for (const value of ["11,99", "11,11", "11,all", "11,", "11,11999", "11,26,foo"]) {
    expect(parseSearchRegion(value, sidos)).toBeNull();
  }
  expect(parseSearchRegion("11,26", sidos)).toEqual([seoul, busan]);
  expect(parseDrop("picked", parseSearchRegion("11,26", sidos))).toEqual([]);
});

it("지역을 말하지 않은 다음 검색은 복수 지역을 유지한다", async () => {
  const p = await planSearch({
    q: "전시",
    region: [seoul, busan],
    sidos,
    category: null,
    drop: [],
    today: "2026-12-25",
    deps: { ai: null, cache: null },
  });
  expect(p.filter.regions).toEqual([seoul, busan]);
  expect(p.empty.clearHref).toBe("/?region=all");
});

it("유효한 단일 주소 지역 없이 직접 선택을 주장할 수 없다", () => {
  expect(parseDrop("picked,category", null)).toEqual(["category"]);
  expect(parseDrop("picked:11,pickedx", seoul)).toEqual([]);
});

it("여러 지역은 주소에 모두 남기되 검색을 지우면 전국, 하나 남으면 그 지역, 마지막을 빼면 전국", async () => {
  const q = "서울 부산 전시";
  const p = await plan(q);
  expect(p.empty.clearHref).toBe("/?region=all");
  expect(feedHref({ region: p.search.regions, category: null, q })).toContain("region=11%2C26");
  expect((await plan(q, "region:11")).empty.clearHref).toBe("/?region=26");
  expect((await plan(q, "region:11,region:26")).empty.clearHref).toBe("/?region=all");
  expect((await plan("마포구 전시", "region")).search.regions).toEqual([NATIONWIDE]);
});

it("AI가 알아낸 구도 유지하고 직접 선택하면 지역 딱지를 뺀다", async () => {
  const ai: SearchAi = async () => ({
    ok: true,
    value: {
      conditions: { category: null, sido_code: "11", sigungu_code: "11440", date: null, keywords: [] },
      suggestions: [],
    },
  });
  const q = "이번 주말 홍대 근처 전시";
  const p = await plan(q, "", ai);
  expect(p.search.regions).toEqual([mapo]);
  expect(p.empty.clearHref).toBe("/?region=11440");
  expect((await plan(q, "picked", ai)).search.regions).toEqual([seoul]);
});
