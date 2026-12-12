import { describe, expect, it } from "vitest";
import { fitWords } from "./fit-words";

// 규칙: DESIGN.md FeedCardTextCover. 표지 제목은 단어 단위로 3줄까지, 넘으면 마지막 단어 뒤 "…"
const upTo = (max: number) => (text: string) => [...text].length <= max;

describe("fitWords", () => {
  it("들어가면 그대로", () => {
    expect(fitWords("겨울 골목 사진전", upTo(20))).toBe("겨울 골목 사진전");
  });
  it("넘으면 단어를 뒤에서부터 빼고 …", () => {
    expect(fitWords("서울문화재단 예술창작지원 프로그램", upTo(16))).toBe("서울문화재단 예술창작지원…");
    expect(fitWords("서울문화재단 예술창작지원 프로그램", upTo(13))).toBe("서울문화재단…");
  });
  it("끝에 남은 이음표(- , ( 등)는 지우고 …", () => {
    expect(fitWords("명사초청 특별 강연 - 사람과 도시", upTo(12))).toBe("명사초청 특별 강연…");
  });
  it("첫 단어도 안 들어가면 그대로 둔다(줄 수 제한이 글자로 자른다)", () => {
    expect(fitWords("아주아주긴한단어 둘", upTo(3))).toBe("아주아주긴한단어 둘");
  });
});
