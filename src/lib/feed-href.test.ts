import { describe, expect, it } from "vitest";
import { feedHref } from "./feed-href";
import { NATIONWIDE } from "./regions";

const mapo = { sido: "11", sigungu: "11440" };

describe("피드 주소", () => {
  it("지역은 늘 붙인다", () => {
    expect(feedHref({ region: NATIONWIDE, category: null })).toBe("/?region=all");
  });
  it("분야는 고른 때만 붙인다", () => {
    expect(feedHref({ region: mapo, category: "book" })).toBe("/?region=11440&category=book");
  });
  it("검색어는 있을 때만 맨 뒤에 붙이고 인코딩한다", () => {
    expect(feedHref({ region: mapo, category: "book", q: "전시 회" })).toBe(
      `/?region=11440&category=book&q=${encodeURIComponent("전시").replace(/%20/g, "+")}+${encodeURIComponent("회")}`,
    );
    expect(feedHref({ region: mapo, category: null, q: "" })).toBe("/?region=11440");
    expect(feedHref({ region: mapo, category: null, q: null })).toBe("/?region=11440");
  });
});
