// 끝난 항목의 기간을 출처가 늘리면 다시 보인다(collection.md 1절 3단계)
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "../../../supabase/database.types";
import { collect } from "./run";
import { cultureInfoSource } from "./sources/culture-info";
import { cultureInfoFakeRaws } from "./sources/culture-info.fake";
import { seoulCultureFakeRows, seoulCultureFakeSource } from "./sources/seoul-culture.fake";
import { tourFestivalSource } from "./sources/tour-festival";
import { tourFestivalFakeRaws } from "./sources/tour-festival.fake";
import { type MemoryItem, memoryStore } from "./store-memory";
import { supabaseStore } from "./store-supabase";
import type { RegionLookup } from "./types";

const region: RegionLookup = () => ({ sidoCode: "11", sigunguCode: "11440" });
const ID = "seoul-culture/900000";
// 첫 무료 전시 한 건. 2026-12-17에 끝난다
const [row] = seoulCultureFakeRows("2026-12-07");
const extended = { ...row, END_DATE: "2026-12-31 00:00:00.0" };

const BEFORE = "2026-12-07T03:00:00Z";
const AFTER_END = "2026-12-18T03:00:00Z";
const NEXT_DAY = "2026-12-19T03:00:00Z";

/** 한 번 받아 두고 정한 상태로 바꾼 저장소 */
async function stored(status: MemoryItem["status"]) {
  const memory = memoryStore();
  const run = (rows: unknown[], iso: string) =>
    collect(seoulCultureFakeSource(rows), memory.store, { region, now: () => new Date(iso) });
  await run([row], BEFORE);
  const item = memory.items.get(ID);
  if (!item) throw new Error("가짜 전시가 저장되지 않음");
  item.status = status;
  return { run, item: () => memory.items.get(ID) };
}

describe("끝난 항목 되살리기", () => {
  it("끝난 뒤 출처가 기간을 늘리면 다음 수집에서 다시 보인다", async () => {
    const { run, item } = await stored("visible");
    await run([row], AFTER_END);
    expect(item()?.status).toBe("ended");
    await run([extended], NEXT_DAY);
    expect(item()).toMatchObject({ status: "visible", endsOn: "2026-12-31" });
  });

  it("날짜는 이미 고쳤는데 ended로 남아 있던 항목도 원본이 그대로여도 다시 보인다", async () => {
    const { run, item } = await stored("ended");
    await run([row], "2026-12-08T03:00:00Z");
    expect(item()?.status).toBe("visible");
  });

  it("사람이 숨긴 항목은 기간이 늘어나도 숨긴 채로 둔다", async () => {
    const { run, item } = await stored("hidden");
    await run([extended], NEXT_DAY);
    expect(item()).toMatchObject({ status: "hidden", endsOn: "2026-12-31" });
  });

  it("출처가 다시 보내지 않은 끝난 항목은 끝난 채로 둔다", async () => {
    const { run, item } = await stored("ended");
    await run([], "2026-12-08T03:00:00Z");
    expect(item()?.status).toBe("ended");
  });

  // 거르지 않고 지난 날짜를 그대로 저장하는 출처가 있어도 되살렸다 내리기를 되풀이하지 않게
  it("다시 받아도 끝난 날이 지났으면 끝난 채로 둔다", async () => {
    const { store, items } = memoryStore();
    const source = seoulCultureFakeSource([row]);
    const loose = { ...source, normalize: (raw: unknown) => source.normalize(raw, { today: "2026-12-07", region }) };
    const run = (iso: string) => collect(loose, store, { region, now: () => new Date(iso) });
    await run(BEFORE);
    await run(AFTER_END);
    expect(items.get(ID)?.status).toBe("ended");
    expect((await run(NEXT_DAY)).markedEnded).toBe(0);
    expect(items.get(ID)?.status).toBe("ended");
  });
});

// 두 출처는 처음 본 항목만 상세(요금)를 부른다. 기간이 바뀐 항목은 요금도 바뀌었을 수 있어 옛 '무료'로 되살리지 않는다
describe("기간이 바뀐 항목은 상세를 다시 받는다", () => {
  const TODAY = "2026-12-07";
  async function details(source: ReturnType<typeof tourFestivalSource>, existing: Map<string, unknown>) {
    const rows: unknown[] = [];
    for await (const page of source.fetchPages({ today: TODAY, existing })) rows.push(...page);
    return rows[0];
  }

  it("관광공사 축제", async () => {
    const [known] = tourFestivalFakeRaws(TODAY);
    const existing = new Map([[known.list.contentid, known]]);
    const paid = { ...known.intro, usetimefestival: "유료(10,000원)" };
    const fetchWith = (list: typeof known.list) =>
      details(
        tourFestivalSource("k", async (url) => ({
          response: {
            header: { resultCode: "0000", resultMsg: "OK" },
            body: { totalCount: 1, items: { item: [url.includes("searchFestival2") ? list : paid] } },
          },
        })),
        existing,
      );
    expect(await fetchWith(known.list)).toMatchObject({ intro: known.intro });
    expect(await fetchWith({ ...known.list, eventenddate: "20271231" })).toMatchObject({ intro: paid });
  });

  it("한눈에보는문화정보", async () => {
    const [known] = cultureInfoFakeRaws(TODAY);
    const existing = new Map([[known.list.seq, known]]);
    const paid = { ...known.detail, price: "10,000원" };
    const fetchWith = (list: typeof known.list) =>
      details(
        cultureInfoSource("k", async (url) => ({
          header: { resultCode: "00", resultMsg: "OK", totalCount: 1 },
          items: [url.includes("/period2") ? list : paid],
        })),
        existing,
      );
    expect(await fetchWith(known.list)).toMatchObject({ detail: known.detail });
    expect(await fetchWith({ ...known.list, endDate: "20271231" })).toMatchObject({ detail: paid });
  });
});

describe("Supabase 저장소", () => {
  it("status를 visible로 바꾸는 요청은 gone과 기간이 남은 ended만 고른다", async () => {
    const reopened: URLSearchParams[] = [];
    const db = createClient<Database>("http://db.test", "k", {
      global: {
        fetch: async (input, init) => {
          if (init?.method === "PATCH" && JSON.parse(String(init.body)).status === "visible")
            reopened.push(new URL(String(input)).searchParams);
          return new Response(null, { status: 204 });
        },
      },
    });
    await supabaseStore(db).write("s", { insert: [], update: [], seen: ["1"] }, new Date(BEFORE), "2026-12-07");
    expect(reopened.map((q) => [q.get("status"), q.get("or"), q.get("source_id"), q.get("source_item_id")])).toEqual([
      ["eq.gone", null, "eq.s", "in.(1)"],
      ["eq.ended", "(ends_on.is.null,ends_on.gte.2026-12-07)", "eq.s", "in.(1)"],
    ]);
  });
});
