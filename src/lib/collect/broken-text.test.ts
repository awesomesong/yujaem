import { describe, expect, it } from "vitest";
import { slackAlert } from "./alert";
import { collect } from "./run";
import { seoulCultureFakeRows, seoulCultureFakeSource } from "./sources/seoul-culture.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (_s, gu) =>
  ({ 마포구: { sidoCode: "11", sigunguCode: "11440" }, 종로구: { sidoCode: "11", sigunguCode: "11110" } })[gu] ?? null;
const NOON = () => new Date("2026-12-07T03:00:00Z");
const rows = seoulCultureFakeRows("2026-12-07");
// decodeEntities가 모르는 이름이라 풀리지 않고 남는다
const broken = rows.map((r, i) => (i === 0 ? { ...r, TITLE: "겨울 &zwnj;음악회" } : r));

describe("깨진 글자 알림", () => {
  it("깨진 제목이 남으면 그대로 저장하고 수집 끝에 알림을 한 번 보낸다", async () => {
    const { store, items } = memoryStore();
    const sent: string[] = [];
    const run = await collect(seoulCultureFakeSource(broken), store, {
      region,
      now: NOON,
      alert: async (text) => void sent.push(text),
    });
    expect(run.error).toBeNull();
    expect(items.get("seoul-culture/900000")?.title).toBe("겨울 &zwnj;음악회");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("깨진 글자 1건");
    expect(sent[0]).toContain("겨울 &zwnj;음악회");
  });

  it("깨진 글자가 없으면 알림을 보내지 않는다", async () => {
    const { store } = memoryStore();
    const sent: string[] = [];
    await collect(seoulCultureFakeSource(rows), store, { region, now: NOON, alert: async (t) => void sent.push(t) });
    expect(sent).toHaveLength(0);
  });

  it("알림이 실패해도 수집은 성공으로 끝난다", async () => {
    const { store, runs } = memoryStore();
    const run = await collect(seoulCultureFakeSource(broken), store, {
      region,
      now: NOON,
      alert: async () => {
        throw new Error("슬랙 연결 실패");
      },
    });
    expect(run.error).toBeNull();
    expect(runs).toHaveLength(1);
  });
});

describe("슬랙 웹훅", () => {
  it("글자를 슬랙 규칙대로 바꿔 JSON으로 보낸다", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response("ok", { status: 200 });
    }) as typeof fetch;
    await slackAlert("https://hooks.slack.com/services/T/B/X", fakeFetch)("<!channel> 겨울 &zwnj;음악회");
    expect(calls).toHaveLength(1);
    expect(calls[0].init.method).toBe("POST");
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ text: "&lt;!channel&gt; 겨울 &amp;zwnj;음악회" });
  });

  it("슬랙이 오류를 돌려주면 실패로 알린다", async () => {
    const fakeFetch = (async () => new Response("invalid_payload", { status: 400 })) as unknown as typeof fetch;
    await expect(slackAlert("https://hooks.slack.com/services/T/B/X", fakeFetch)("x")).rejects.toThrow("400");
  });
});
