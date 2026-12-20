import { describe, expect, it } from "vitest";
import { cacheKey, memoryCache, normalizeQuery } from "./cache";

describe("캐시 키 정규화", () => {
  it("띄어쓰기·문장부호·영문 대소문자만 다르면 같다", () => {
    const k = normalizeQuery("이번 주말 홍대!");
    expect(normalizeQuery("이번주말 홍대")).toBe(k);
    expect(normalizeQuery("  이번 주말,  홍대.  ")).toBe(k);
    expect(normalizeQuery("Seoul 전시")).toBe(normalizeQuery("seoul전시"));
  });
  it("숫자 사이의 구분은 남긴다('1/12'와 '11/2'는 다르다)", () => {
    expect(normalizeQuery("1/12 서울 전시")).not.toBe(normalizeQuery("11/2 서울 전시"));
    expect(normalizeQuery("1/12 서울")).toBe(normalizeQuery("1 12 서울"));
  });
  it("전각 문자를 맞춘다", () => {
    expect(normalizeQuery("ＡＢＣ 전시")).toBe(normalizeQuery("abc 전시"));
  });
  it("키는 정규화한 문장마다 다르다", () => {
    expect(cacheKey("a")).not.toBe(cacheKey("b"));
    expect(cacheKey("a")).toHaveLength(64);
  });
});

describe("메모리 캐시", () => {
  it("이미 있는 키는 덮어쓰지 않는다", async () => {
    const c = memoryCache();
    const a = {
      useConditions: true,
      conditions: { category: "book" as const, sido_code: null, sigungu_code: null, date: null, keywords: [] },
      suggestions: [],
    };
    const b = { ...a, conditions: { ...a.conditions, category: "movie" as const } };
    await c.put("k", "n", a);
    await c.put("k", "n", b);
    expect(await c.get("k")).toEqual(a);
  });
});
