import { describe, expect, it } from "vitest";
import { hasHiddenCost } from "./free-rules";
import { collect, type ItemStore, stableJson } from "./run";
import { seoulCultureFakeRows, seoulCultureFakeSource } from "./sources/seoul-culture.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (_s, gu) =>
  ({ 마포구: { sidoCode: "11", sigunguCode: "11440" }, 종로구: { sidoCode: "11", sigunguCode: "11110" } })[gu] ?? null;
const NOON = () => new Date("2026-12-07T03:00:00Z");

// Postgres jsonb처럼 키 순서를 바꿔 돌려주는 저장소
function reorderingStore(): ItemStore {
  const { store } = memoryStore();
  const reverseKeys = (v: unknown) =>
    v && typeof v === "object" ? Object.fromEntries(Object.entries(v as object).reverse()) : v;
  return {
    ...store,
    async existing(sourceId) {
      const map = await store.existing(sourceId);
      return new Map([...map].map(([k, raw]) => [k, reverseKeys(raw)]));
    },
  };
}

describe("저장된 원본 비교", () => {
  it("키 순서만 다른 원본은 같은 것으로 본다", () => {
    expect(stableJson({ a: 1, b: [{ y: 2, x: 1 }] })).toBe(stableJson({ b: [{ x: 1, y: 2 }], a: 1 }));
    expect(stableJson({ a: 1 })).not.toBe(stableJson({ a: 2 }));
  });

  it("같은 응답을 다시 받으면 저장소가 키 순서를 바꿔도 고친 수는 0", async () => {
    const store = reorderingStore();
    const rows = seoulCultureFakeRows("2026-12-07");
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const run = await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    expect(run).toMatchObject({ inserted: 0, updated: 0 });
  });
});

describe("'실비'는 요금 말로 쓰인 것만", () => {
  it("금액·괄호·부담이 붙으면 걸린다", () => {
    expect(hasHiddenCost("실비 5,000원")).toBe(true);
    expect(hasHiddenCost("실비(재료) 있음")).toBe(true);
    expect(hasHiddenCost("실비 부담")).toBe(true);
  });
  it("이름 속 '실비'는 걸리지 않는다", () => {
    expect(hasHiddenCost(null, "실비아 플라스 낭독회")).toBe(false);
  });
});
