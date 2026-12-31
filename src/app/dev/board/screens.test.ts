import { expect, it } from "vitest";
import { screens } from "./screens";

// 원본 HTML의 page_order와 각 iframe의 크기. 36~47은 순서·기기를 두고 로딩만 B로 통일한다.
it("원본의 47개 화면 크기와 로딩 순서를 유지한다", () => {
  expect(screens).toHaveLength(47);
  expect(screens.flatMap(({ width }, i) => (width === 1440 ? [i + 1] : []))).toEqual([
    1, 3, 8, 14, 15, 16, 17, 18, 20, 22, 26, 34, 35, 42, 43, 44, 45, 46, 47,
  ]);
  for (const [i, screen] of screens.entries()) {
    const tall: Record<number, number> = { 1: 1470, 3: 2720, 8: 1000, 34: 1400 };
    expect(screen.height).toBe(tall[i + 1] ?? (screen.width === 390 ? 844 : 900));
  }
  expect(screens.slice(35).map(({ kind }) => kind)).toEqual(Array(6).fill(["feed-loading", "saved-loading"]).flat());
});
