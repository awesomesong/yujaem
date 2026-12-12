// 책 피드는 20~30대가 읽는 책만: 아동·청소년·학습참고서(ISBN 부가기호 첫 자리 4·5·6·7)와 토익·자격증 같은 수험서는 뺀다.
// 도서관마다 인기 대출 30권을 받아 거른 뒤 상위 10권을 보인다(사용자 결정 2026-12-13, docs/tech/collection.md 3절)
// 국내 ISBN(978-89·979-11) 책만 남긴다: 부가기호가 없는 외국 원서와 DVD·LP·보드게임이 섞여 와서(사용자 결정 2026-12-13)
// 부가기호 독자대상기호: https://nl.go.kr/seoji/contents/S20101050000.do (ISBN 구조)
import { describe, expect, it } from "vitest";
import { collect } from "./run";
import { type BookDoc, isExcludedBook, type LibRow } from "./sources/library";
import { fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구" ? { sidoCode: "11", sigunguCode: "11440" } : null;
const now = () => new Date("2026-12-13T03:00:00Z");

const doc = (i: number, over: Partial<BookDoc> = {}): BookDoc => ({
  ranking: String(i),
  bookname: `가짜 책 ${i}`,
  authors: "가짜 작가",
  publisher: "가짜 출판사",
  publication_year: "2024",
  isbn13: String(9791100000000 + i),
  class_nm: "문학 > 한국문학 > 소설",
  bookImageURL: "",
  addition_symbol: "03810",
  ...over,
});

describe("뺄 책 고르기", () => {
  it.each([
    ["74800", true],
    ["77810", true],
    ["53410", true],
    ["63710", true],
    ["43810", true],
    ["03810", false],
    ["13320", false],
    ["93000", false],
    ["", false],
  ])("부가기호 %s → 빼기 %s", (addition_symbol, out) => {
    expect(isExcludedBook(doc(1, { addition_symbol }))).toBe(out);
  });

  it.each([
    ["해커스 토익 기출 보카", "해커스어학연구소"],
    ["2026 에듀윌 공인중개사 1차 기본서", "에듀윌"],
    ["이기적 컴퓨터활용능력 1급 필기", "영진닷컴"],
    ["TOEIC 실전 모의고사 1000제", "가짜 출판사"],
    ["시나공 정보처리기사 실기", "길벗"],
    ["2026 한국사능력검정시험 심화", "가짜 출판사"],
  ])("수험서: %s", (bookname, publisher) => {
    expect(isExcludedBook(doc(1, { bookname, publisher, addition_symbol: "13320" }))).toBe(true);
  });

  it.each([
    ["9788936434120", false],
    ["9791190090018", false],
    ["9780545930703", true],
    ["8809255783025", true],
    ["9791000000000", true],
  ])("ISBN %s → 빼기 %s", (isbn13, out) => {
    expect(isExcludedBook(doc(1, { isbn13 }))).toBe(out);
  });

  it.each([["소년이 온다"], ["필경사 바틀비"], ["합격보다 중요한 것"], ["기사단장 죽이기"]])(
    "수험서가 아닌 책은 남긴다: %s",
    (bookname) => {
      expect(isExcludedBook(doc(1, { bookname }))).toBe(false);
    },
  );
});

describe("도서관마다 거르고 상위 10권", () => {
  const lib: LibRow = {
    libCode: "111001",
    libName: "가짜 마포중앙도서관",
    address: "서울특별시 마포구 성산로 128",
    homepage: "https://mplib.example.org",
  };

  it("인기 대출 30권을 받아 아동 책·수험서를 빼고 남은 책 중 순위 높은 10권을 넣는다", async () => {
    // 1~15위는 홀수가 아동 책, 3·6위는 수험서
    const docs = Array.from({ length: 30 }, (_, k) => {
      const i = k + 1;
      if (i <= 15 && i % 2 === 1) return doc(i, { addition_symbol: "77810" });
      if (i === 6) return doc(i, { bookname: "해커스 토익 기출 VOCA", publisher: "해커스어학연구소" });
      return doc(i);
    });
    const get = fakeLibraryFetcher([lib], { [lib.libCode]: docs });
    const m = memoryStore();
    const result = await collect(libraryFakeSource(undefined, get), m.store, { region, now });

    expect(result.error).toBeNull();
    const loan = new URL(get.calls.find((u) => u.includes("loanItemSrchByLib")) ?? "");
    expect(loan.searchParams.get("pageSize")).toBe("30");
    const titles = [...m.items.values()]
      .map((i) => i.title)
      .sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
    expect(titles).toEqual([2, 4, 8, 10, 12, 14, 16, 17, 18, 19].map((i) => `가짜 책 ${i}`));
    expect(result.rejected).toMatchObject({ 어린이·수험서: 9 });
  });
});
