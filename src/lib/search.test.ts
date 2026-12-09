import { describe, expect, it } from "vitest";
import { keywordFilter, parseQuery } from "./search";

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

describe("단어 검색 조건", () => {
  it("제목이나 장소에 들어 있으면 찾는다", () => {
    expect(keywordFilter("전시")).toBe("title.ilike.*전시*,place_name.ilike.*전시*");
  });
  it("조건 문법을 깨는 글자는 빼고, 남는 게 없으면 조건 없음", () => {
    expect(keywordFilter('a,b(c)*%\\"')).toBe("title.ilike.*abc*,place_name.ilike.*abc*");
    expect(keywordFilter("(),*")).toBeNull();
    expect(keywordFilter(null)).toBeNull();
  });
});
