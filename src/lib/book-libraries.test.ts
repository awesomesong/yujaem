// 책 상세의 소장 도서관 목록(DESIGN.md LibraryList): 시·도로 묶고, 고른 지역 먼저, 이름은 가나다순
import { describe, expect, it } from "vitest";
import { groupLibraries } from "./book-libraries";
import { NATIONWIDE, type Sido } from "./regions";

// buildSidoList가 준 순서(서울·부산·세종)
const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  {
    code: "11",
    short: "서울",
    sigungu: [
      { code: "11440", name: "마포구" },
      { code: "11680", name: "강남구" },
    ],
  },
  { code: "26", short: "부산", sigungu: [{ code: "26350", name: "해운대구" }] },
  { code: "36", short: "세종", sigungu: [] },
];
const row = (lib_code: string, name: string, sigungu_code: string) => ({
  lib_code,
  name,
  sido_code: sigungu_code.slice(0, 2),
  sigungu_code,
});
const ROWS = [
  row("1", "해운대도서관", "26350"),
  row("2", "마포도서관", "11440"),
  row("3", "강남도서관", "11680"),
  row("4", "세종도서관", "36110"),
];
const order = (region = NATIONWIDE) => groupLibraries(ROWS, SIDOS, region).map((g) => g.name);

describe("소장 도서관 묶기", () => {
  it("시·도로 묶고 시·도는 지역 고르기 순서, 도서관은 가나다순", () => {
    expect(groupLibraries(ROWS, SIDOS, NATIONWIDE)).toEqual([
      {
        code: "11",
        name: "서울",
        libraries: [
          { code: "3", name: "강남도서관", area: "서울 강남구" },
          { code: "2", name: "마포도서관", area: "서울 마포구" },
        ],
      },
      { code: "26", name: "부산", libraries: [{ code: "1", name: "해운대도서관", area: "부산 해운대구" }] },
      { code: "36", name: "세종", libraries: [{ code: "4", name: "세종도서관", area: "세종" }] },
    ]);
  });
  it("고른 지역의 시·도가 맨 앞이고 나머지 순서는 그대로", () => {
    expect(order({ sido: "26", sigungu: null })).toEqual(["부산", "서울", "세종"]);
    expect(order({ sido: "36", sigungu: null })).toEqual(["세종", "서울", "부산"]);
    expect(order({ sido: "11", sigungu: "11440" })).toEqual(["서울", "부산", "세종"]);
  });
  it("그 책이 없는 시·도는 만들지 않고, 도서관이 없으면 빈 목록", () => {
    expect(groupLibraries([ROWS[0]], SIDOS, NATIONWIDE).map((g) => g.name)).toEqual(["부산"]);
    expect(groupLibraries([], SIDOS, NATIONWIDE)).toEqual([]);
  });
  it("이름이 같은 도서관도 따로 센다", () => {
    const same = [row("7", "중앙도서관", "11440"), row("8", "중앙도서관", "11680")];
    expect(groupLibraries(same, SIDOS, NATIONWIDE)[0].libraries.map((l) => l.code)).toEqual(["7", "8"]);
  });
});
