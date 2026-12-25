// 요금이 애매해 뺀 행사 알림은 깨진 글자 알림과 다른 채널로 간다(docs/tech/collection.md 1절 7·8단계)
import { describe, expect, it } from "vitest";
import { collect } from "./run";
import { tourFestivalFakeRaws, tourFestivalFakeSource } from "./sources/tour-festival.fake";
import { memoryStore } from "./store-memory";

const now = new Date("2026-12-07T03:00:00Z");
const hit = { sidoCode: "41", sigunguCode: "41110" };

const [base] = tourFestivalFakeRaws("2026-12-07");
const festival = (title: string, usetimefestival: string) => ({
  ...base,
  list: { ...base.list, title, contentid: title },
  intro: { ...base.intro, usetimefestival },
});
const raws = [festival("깨진 &zzz; 축제", "무료"), festival("애매한 축제", "입장료 무료 (일부 좌석 유료)")];

async function run(split: boolean) {
  const alerts: string[] = [];
  const feeAlerts: string[] = [];
  await collect(tourFestivalFakeSource(raws), memoryStore().store, {
    region: () => hit,
    regionCode: () => hit,
    now: () => now,
    alert: async (t) => void alerts.push(t),
    ...(split ? { feeAlert: async (t: string) => void feeAlerts.push(t) } : {}),
  });
  return { alerts, feeAlerts };
}

describe("수집 알림 채널", () => {
  it("애매한 요금은 feeAlert로만, 깨진 글자는 alert로만 보낸다", async () => {
    const { alerts, feeAlerts } = await run(true);
    expect(alerts).toEqual([expect.stringContaining("깨진 글자 1건")]);
    expect(feeAlerts).toEqual([expect.stringContaining("요금이 애매해서 뺀 행사 1건")]);
  });

  it("feeAlert가 없으면 둘 다 alert로 보낸다", async () => {
    const { alerts } = await run(false);
    expect(alerts).toHaveLength(2);
  });
});
