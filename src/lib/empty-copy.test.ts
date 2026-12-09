import { describe, expect, it } from "vitest";
import { searchNoResults } from "./empty-copy";

describe("검색 결과 0개 문구", () => {
  it("검색어를 제목에 보이고, 주 버튼은 검색어 지우기", () => {
    const copy = searchNoResults("공연장", "서울 전체 보기");
    expect(copy.kind).toBe("no-results");
    expect(copy.title).toBe("'공연장'에 맞는 무료 항목이 없어요");
    expect(copy.primary).toBe("검색어 지우기");
    expect(copy.secondary).toBe("서울 전체 보기");
  });

  it("더 넓힐 지역이 없으면(전국) 글 버튼이 없다", () => {
    expect(searchNoResults("공연장", "").secondary).toBeUndefined();
  });
});
