import { describe, expect, it } from "vitest";
import { collect } from "./run";
import { seoulCultureFakeRows, seoulCultureFakeSource } from "./sources/seoul-culture.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup, Source } from "./types";

const region: RegionLookup = (_s, gu) =>
  ({ 마포구: { sidoCode: "11", sigunguCode: "11440" }, 종로구: { sidoCode: "11", sigunguCode: "11110" } })[gu] ?? null;
// 한국 시간 2026-12-07 12:00
const at = (iso: string) => () => new Date(iso);
const NOON = at("2026-12-07T03:00:00Z");
const rows = seoulCultureFakeRows("2026-12-07");

describe("수집 한 번", () => {
  it("무료만 넣고 거른 이유별 수를 남긴다", async () => {
    const { store, items, runs } = memoryStore();
    const run = await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    expect(run).toMatchObject({ received: 36, free: 31, inserted: 31, updated: 0, error: null });
    expect(run.rejected).toEqual({ 유료: 1, 끝남: 1, "분야 모름": 1, 재료비: 1, "지역 모름": 1 });
    expect(items.size).toBe(31);
    expect(runs).toHaveLength(1);
  });

  it("두 번 돌려도 겹치지 않고, 바뀐 것만 고친다", async () => {
    const { store, items } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const changed = rows.map((r, i) => (i === 0 ? { ...r, PLACE: "옮긴 미술관" } : r));
    const run = await collect(seoulCultureFakeSource(changed), store, { region, now: NOON });
    expect(run).toMatchObject({ inserted: 0, updated: 1 });
    expect(items.size).toBe(31);
    expect(items.get("seoul-culture/900000")?.placeName).toBe("옮긴 미술관");
  });

  it("사람이 숨긴 항목은 다시 수집해도 숨긴 채로 둔다", async () => {
    const { store, items } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const item = items.get("seoul-culture/900000");
    if (item) item.status = "hidden";
    const changed = rows.map((r, i) => (i === 0 ? { ...r, PLACE: "옮긴 미술관" } : r));
    await collect(seoulCultureFakeSource(changed), store, { region, now: NOON });
    expect(items.get("seoul-culture/900000")?.status).toBe("hidden");
  });

  it("날짜가 지나면 끝난 항목을 내린다(한국 날짜 기준)", async () => {
    const { store, items } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    // 첫 무료 전시는 2026-12-17에 끝난다. 한국 12-18 00:30 = UTC 12-17 15:30
    await collect(seoulCultureFakeSource([]), store, { region, now: at("2026-12-17T15:30:00Z") });
    expect(items.get("seoul-culture/900000")?.status).toBe("ended");
    // 한국 12-17 23:30 = UTC 12-17 14:30: 아직 오늘 끝나는 날이라 남는다
    const { store: s2, items: i2 } = memoryStore();
    await collect(seoulCultureFakeSource(rows), s2, { region, now: NOON });
    await collect(seoulCultureFakeSource(rows), s2, { region, now: at("2026-12-17T14:30:00Z") });
    expect(i2.get("seoul-culture/900000")?.status).toBe("visible");
  });

  it("출처에서 사라진 항목은 gone으로 내리고, 다시 나오면 되살린다", async () => {
    const { store, items } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const without = rows.filter((r) => r.TITLE !== "가짜 무료 전시 01");
    const run = await collect(seoulCultureFakeSource(without), store, { region, now: at("2026-12-07T04:00:00Z") });
    expect(run.markedGone).toBe(1);
    expect(items.get("seoul-culture/900000")?.status).toBe("gone");
    await collect(seoulCultureFakeSource(rows), store, { region, now: at("2026-12-07T05:00:00Z") });
    expect(items.get("seoul-culture/900000")?.status).toBe("visible");
  });

  it("받은 수가 지난 성공의 절반 아래면 출처 장애로 보고 사라진 것 내리기를 건너뛴다", async () => {
    const { store, items, runs } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const run = await collect(seoulCultureFakeSource(rows.slice(0, 5)), store, {
      region,
      now: at("2026-12-07T04:00:00Z"),
    });
    expect(run.markedGone).toBe(0);
    expect(run.error).toContain("절반");
    expect([...items.values()].every((i) => i.status === "visible")).toBe(true);
    expect(runs).toHaveLength(2);
  });

  it("출처 호출이 실패하면 그 출처만 오류로 기록하고 항목은 그대로 둔다", async () => {
    const { store, items, runs } = memoryStore();
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON });
    const broken: Source = {
      ...seoulCultureFakeSource(),
      // biome-ignore lint/correctness/useYield: 첫 페이지에서 실패하는 출처
      async *fetchPages() {
        throw new Error("응답 모양이 다름");
      },
    };
    const run = await collect(broken, store, { region, now: at("2026-12-07T04:00:00Z") });
    expect(run.error).toBe("응답 모양이 다름");
    expect([...items.values()].every((i) => i.status === "visible")).toBe(true);
    expect(runs.at(-1)?.error).toBe("응답 모양이 다름");
  });

  it("출처가 등록일을 주지 않으면 처음 받은 한국 날짜가 등록일이 된다", async () => {
    const { store, items } = memoryStore();
    const noDate = rows.slice(0, 1).map((r) => ({ ...r, RGSTDATE: "" }));
    // 한국 12-08 00:30
    await collect(seoulCultureFakeSource(noDate), store, { region, now: at("2026-12-07T15:30:00Z") });
    expect(items.get("seoul-culture/900000")?.listedOn).toBe("2026-12-08");
  });
});
