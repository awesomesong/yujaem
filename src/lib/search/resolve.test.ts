import { describe, expect, it } from "vitest";
import { NATIONWIDE, type Sido } from "../regions";
import { parseDrop, resolveSearch } from "./resolve";

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
  { code: "26", short: "부산", sigungu: [{ code: "26350", name: "해운대구" }] },
];
const MAPO = { sido: "11", sigungu: "11440" };
const r = (q: string, drop: ("region" | "category")[] = [], category: "book" | null = null, region = MAPO) =>
  resolveSearch({ q, drop, category, region, sidos: SIDOS });

describe("검색 조건 정하기", () => {
  it("검색어의 지역·분야가 지금 고른 것보다 앞서고 딱지로 보인다", () => {
    const s = r("부산 전시", [], "book");
    expect(s.regions).toEqual([{ sido: "26", sigungu: null }]);
    expect(s.categories).toEqual(["exhibition"]);
    expect(s.terms).toEqual([]);
    expect(s.conditions.map((c) => c.drop)).toEqual(["region", "category"]);
    expect(s.conditions[0].condition).toEqual({ kind: "region", label: "부산" });
  });
  it("검색어에 없는 조건은 지금 고른 것을 따르고 딱지가 없다", () => {
    const s = r("사진전", [], "book");
    expect(s.regions).toEqual([MAPO]);
    expect(s.categories).toEqual(["book"]);
    expect(s.terms).toEqual(["사진전"]);
    expect(s.conditions).toEqual([]);
  });
  it("딱지 X로 지역을 빼면 전국, 분야를 빼면 모든 분야", () => {
    const s = r("부산 전시", ["region", "category"], "book");
    expect(s.regions).toEqual([NATIONWIDE]);
    expect(s.categories).toEqual([]);
    expect(s.conditions).toEqual([]);
  });
  it("낱말은 조사를 뗀 꼴과 함께 넘긴다", () => {
    expect(r("전시회를").terms).toEqual(["전시회를|전시회"]);
  });
});

describe("뺀 조건 읽기", () => {
  it("아는 값만 남긴다", () => {
    expect(parseDrop("region,category")).toEqual(["region", "category"]);
    expect(parseDrop("category,x,region")).toEqual(["region", "category"]);
    expect(parseDrop(undefined)).toEqual([]);
    expect(parseDrop(["region"])).toEqual(["region"]);
  });
});
