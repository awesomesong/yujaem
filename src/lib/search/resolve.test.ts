// 검색 중에 분야 막대를 누르면 검색어는 그대로 두고 누른 분야로 찾는다(DESIGN.md 검색).
// 검색어는 실제로 화면에서 확인한 것만 쓴다: '홍대 전시', '고양이 전시', '전시', '전시 책'
import { describe, expect, it } from "vitest";
import { feedHref } from "../feed-href";
import { buildSidoList, NATIONWIDE, type RegionRow } from "../regions";
import { type Droppable, resolveByCode, withPickedCategory } from "./resolve";

const row = (sigungu_code: string, sido_name: string, sigungu_name: string): RegionRow => ({
  sido_code: sigungu_code.slice(0, 2),
  sido_name,
  sigungu_name,
  sigungu_code,
});
const sidos = buildSidoList([row("11440", "서울", "마포구")]);

const resolve = (q: string, category: "book" | null, drop: Droppable[]) =>
  resolveByCode({ q, drop, category, region: NATIONWIDE, sidos, today: "2026-12-31" });

describe("분야 막대에서 누른 분야", () => {
  it("누르기 전에는 검색어의 분야로 찾는다", () => {
    const found = resolve("홍대 전시", null, []);
    expect(found.categories).toEqual(["exhibition"]);
    expect(found.terms).toEqual(["홍대"]);
  });

  it("책을 누르면 검색어의 분야 대신 책으로 찾고 찾을 말은 그대로다", () => {
    const found = resolve("홍대 전시", "book", ["category"]);
    expect(found.categories).toEqual(["book"]);
    expect(found.terms).toEqual(["홍대"]);
  });

  it("전체를 누르면 모든 분야에서 찾는다", () => {
    const found = resolve("홍대 전시", null, ["category"]);
    expect(found.categories).toEqual([]);
    expect(found.terms).toEqual(["홍대"]);
  });

  it("검색어가 분야 이름뿐이면 누른 분야 전체가 된다", () => {
    const found = resolve("전시", "book", ["category"]);
    expect(found.categories).toEqual(["book"]);
    expect(found.terms).toEqual([]);
  });

  it("분야 이름 둘 중 하나만 빼면 남은 분야로 찾는다", () => {
    expect(resolve("전시 책", "book", ["category:book"]).categories).toEqual(["exhibition"]);
  });
});

describe("분야를 누른 뒤의 주소", () => {
  it("검색어는 그대로 두고 검색어의 분야를 통째로 뺀다", () => {
    expect(feedHref({ region: NATIONWIDE, category: "book", q: "홍대 전시", drop: withPickedCategory([]) })).toBe(
      `/?region=all&category=book&q=${encodeURIComponent("홍대")}+${encodeURIComponent("전시")}&drop=category`,
    );
  });

  it("이름 하나씩 뺀 분야는 지우고 다른 뺀 조건은 남긴다", () => {
    expect(withPickedCategory(["date", "category:book"])).toEqual(["date", "category"]);
    expect(withPickedCategory(["category"])).toEqual(["category"]);
  });
});
