import { describe, expect, it } from "vitest";
import { searchNoResults } from "./empty-copy";

describe("검색 결과 0개 문구", () => {
  it("검색어를 제목에 보이고, 주 버튼은 검색어 지우기", () => {
    const copy = searchNoResults("공연장", "서울 전체 보기");
    expect(copy.kind).toBe("no-results");
    expect(copy.title).toBe("'공연장'으로 찾은 무료 프로그램이 없어요");
    expect(copy.primary).toBe("검색어 지우기");
    expect(copy.secondary).toBe("서울 전체 보기");
  });

  it("더 넓힐 지역이 없으면(전국) 글 버튼이 없다", () => {
    expect(searchNoResults("공연장", "").secondary).toBeUndefined();
  });

  it("조사 '로/으로'는 검색어 끝 글자의 받침을 따른다", () => {
    const title = (q: string) => searchNoResults(q, "").title;
    expect(title("요가")).toBe("'요가'로 찾은 무료 프로그램이 없어요"); // 받침 없음
    expect(title("전시회 일정")).toBe("'전시회 일정'으로 찾은 무료 프로그램이 없어요"); // 받침 ㅇ
    expect(title("서울")).toBe("'서울'로 찾은 무료 프로그램이 없어요"); // 받침 ㄹ은 '로'
    expect(title("yoga")).toBe("'yoga'(으)로 찾은 무료 프로그램이 없어요"); // 한글이 아니면 읽는 소리를 몰라 둘 다
  });
});
