import { describe, expect, it } from "vitest";
import { parseQuery } from "./search";

describe("검색어 읽기", () => {
  it("앞뒤 공백을 빼고, 빈 값은 없음", () => {
    expect(parseQuery("  전시 ")).toBe("전시");
    expect(parseQuery("   ")).toBeNull();
    expect(parseQuery(undefined)).toBeNull();
    expect(parseQuery(["책", "전시"])).toBe("책");
  });
  it("너무 긴 검색어는 100자로 자른다", () => {
    expect(parseQuery("가".repeat(150))?.length).toBe(100);
  });
});
