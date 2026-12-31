// '문장으로 더 찾기' 줄: 조건을 하나라도 뺐으면 보이지 않는다(DESIGN.md 검색).
// 검색어는 실제로 화면에서 확인한 것만 쓴다. 단어 검색이라 AI와 검색 기억을 쓰지 않는다(deps는 둘 다 없음)
import { describe, expect, it } from "vitest";
import { buildSidoList, NATIONWIDE, type RegionRow } from "../regions";
import { planSearch } from "./plan";
import type { Droppable } from "./resolve";

const row = (sigungu_code: string, sido_name: string, sigungu_name: string): RegionRow => ({
  sido_code: sigungu_code.slice(0, 2),
  sido_name,
  sigungu_name,
  sigungu_code,
});
const sidos = buildSidoList([row("11440", "서울", "마포구")]);

const mode = async (q: string, category: "book" | null, drop: Droppable[]) =>
  (
    await planSearch({
      q,
      drop,
      category,
      region: NATIONWIDE,
      sidos,
      today: "2026-12-31",
      deps: { ai: null, cache: null },
    })
  ).suggestions.mode;

describe("문장으로 더 찾기 줄", () => {
  it("단어 검색은 결과 뒤에 받는다", async () => {
    expect(await mode("고양이 전시", null, [])).toBe("deferred");
  });

  it("분야 막대에서 다른 분야를 누르면 없다", async () => {
    expect(await mode("고양이 전시", "book", ["category"])).toBe("none");
    expect(await mode("전시", "book", ["category"])).toBe("none");
  });

  it("분야 딱지 하나를 빼도 없다", async () => {
    expect(await mode("전시 책", "book", ["category:book"])).toBe("none");
  });

  it("지역을 빼도(전국 보기) 없다", async () => {
    expect(await mode("마포 전시", null, ["region"])).toBe("none");
  });
});
