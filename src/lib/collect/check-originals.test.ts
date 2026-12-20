// 원문 점검: 가짜 원문 서버(fetcher)로. 규칙은 docs/tech/collection.md 1절 '원문 점검'
import { describe, expect, it } from "vitest";
import { type CheckStore, type CheckTarget, checkOriginals, type FlagReason, readOriginal } from "./check-originals";

const page = (title: string, body = "") =>
  new Response(`<html><head><title>${title} | 문화포털</title></head><body><h3>${title}</h3>${body}</body></html>`, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
const status = (code: number) => new Response("오류", { status: code, headers: { "content-type": "text/html" } });
const netError = (code: string) => Object.assign(new TypeError("fetch failed"), { cause: { code } });

const target = (over: Partial<CheckTarget> = {}): CheckTarget => ({
  kind: "item",
  id: "a",
  title: "겨울 음악회",
  url: "https://a.example/1",
  flagged: false,
  hasTitle: false,
  failures: 0,
  ...over,
});

/** 점검 결과를 다음 날 대상에 그대로 반영하는 메모리 저장소 */
function memory(targets: CheckTarget[]) {
  const state = new Map(targets.map((t) => [t.id, { ...t, reason: null as FlagReason | null }]));
  const calls = { save: 0, finish: 0, runs: [] as unknown[] };
  const store: CheckStore = {
    targets: async () => [...state.values()].map((t) => ({ ...t })),
    save: async (t, r) => {
      calls.save++;
      state.set(t.id, { ...t, ...r });
    },
    finish: async () => {
      calls.finish++;
      return 0;
    },
    saveRun: async (run) => void calls.runs.push(run),
  };
  return { store, state, calls };
}

const run = (
  store: CheckStore,
  answer: (url: string) => Response | Error,
  over: Partial<Parameters<typeof checkOriginals>[1]> = {},
) =>
  checkOriginals(store, {
    fetcher: (async (url: string) => {
      const r = answer(url);
      if (r instanceof Error) throw r;
      return r;
    }) as unknown as typeof fetch,
    gapMs: 0,
    ...over,
  });

describe("원문 읽기", () => {
  const read = (r: Response | Error) =>
    readOriginal("https://a.example/1", (async () => {
      if (r instanceof Error) throw r;
      return r;
    }) as unknown as typeof fetch);

  it.each([404, 410])("%i는 죽은 링크", async (code) => {
    expect((await read(status(code))).state).toBe("dead");
  });
  it("주소를 찾지 못하면 죽은 링크", async () => {
    expect((await read(netError("ENOTFOUND"))).state).toBe("dead");
  });
  it.each([400, 403, 429, 500, 503])("%i는 판정하지 않는다", async (code) => {
    expect((await read(status(code))).state).toBe("unknown");
  });
  it.each(["ECONNREFUSED", "ECONNRESET", "EAI_AGAIN"])("%s는 판정하지 않는다", async (code) => {
    expect((await read(netError(code))).state).toBe("unknown");
  });
  it("EUC-KR 원문도 읽는다", async () => {
    // '무료'의 EUC-KR 바이트
    const bytes = Uint8Array.from([0x3c, 0x62, 0x3e, 0xb9, 0xab, 0xb7, 0xe1, 0x3c, 0x2f, 0x62, 0x3e]);
    const r = await read(new Response(bytes, { headers: { "content-type": "text/html; charset=euc-kr" } }));
    expect(r.state === "ok" && r.html).toContain("무료");
  });
});

describe("원문 점검", () => {
  it("404면 그날 바로 숨기고, 다음 날 200이면 다시 보인다", async () => {
    const { store, state } = memory([target({ hasTitle: true })]);
    const first = await run(store, () => status(404));
    expect(state.get("a")).toMatchObject({ flagged: true, reason: "링크 죽음" });
    expect(first.flagged).toHaveLength(1);
    const second = await run(store, () => page("겨울 음악회"));
    expect(state.get("a")).toMatchObject({ flagged: false, reason: null });
    expect(second.restored).toHaveLength(1);
  });

  it("숨긴 항목은 200이어도 있던 제목이 없으면 그대로 숨긴다", async () => {
    const { store, state } = memory([target({ flagged: true, hasTitle: true })]);
    await run(store, () => page("페이지를 찾을 수 없습니다"));
    expect(state.get("a")?.flagged).toBe(true);
  });

  it("원래 제목이 없던 원문은 200이면 다시 보인다", async () => {
    const { store, state } = memory([target({ flagged: true, hasTitle: false })]);
    await run(store, () => page("군산예술의전당"));
    expect(state.get("a")?.flagged).toBe(false);
  });

  it.each([
    "교육비 : 무료(입장료 1천원 개인 부담)",
    "참가보증금: 최종 선정자 5만 원 납부",
    "관람료 <b>10,000원</b>",
    "재료비 3,000원 현장 납부",
  ])("대표 제목이 맞고 요금이 적혀 있으면 숨긴다: %s", async (text) => {
    const { store, state } = memory([target()]);
    await run(store, () => page("겨울 음악회", `<p>${text}</p>`));
    expect(state.get("a")).toMatchObject({ flagged: true, reason: "유료 문구", hasTitle: true });
  });

  it.each([
    "관람료 무료 (정가 10,000원)",
    "수강료 0원",
    "재료비 등은 홈페이지에서 확인",
    "재료비 없음, 주차 1,000원",
    "<script>const t = '입장료 5,000원'</script>",
  ])("요금이 아니면 그대로 둔다: %s", async (text) => {
    const { store, state } = memory([target()]);
    await run(store, () => page("겨울 음악회", `<p>${text}</p>`));
    expect(state.get("a")?.flagged).toBe(false);
  });

  it("여러 항목이 섞인 목록에 적힌 다른 항목의 요금은 보지 않는다", async () => {
    const { store, state } = memory([target()]);
    await run(store, () => page("평생학습 포털", "<li>겨울 음악회</li><li>꽃꽂이 수강료 : 250원</li>"));
    expect(state.get("a")?.flagged).toBe(false);
  });

  it("띄어쓰기·문장부호·HTML 문자가 달라도 같은 제목으로 본다", async () => {
    const { store, state } = memory([target({ title: "<겨울> 음악회 & 이야기" })]);
    await run(store, () => page("&lt;겨울&gt;음악회 &amp; 이야기", "입장료 5,000원"));
    expect(state.get("a")?.flagged).toBe(true);
  });

  it("요금이 사라지면 다시 보인다", async () => {
    const { store, state } = memory([target({ flagged: true, hasTitle: true })]);
    await run(store, () => page("겨울 음악회", "전석 무료"));
    expect(state.get("a")?.flagged).toBe(false);
  });

  it("판정하지 못하면 상태를 바꾸지 않고, 3번 이어진 날에만 알린다", async () => {
    const { store, state } = memory([target(), target({ id: "b", url: "https://b.example/1", flagged: true })]);
    const sent: string[] = [];
    for (let day = 0; day < 4; day++) {
      await run(store, () => status(503), { alert: async (t) => void sent.push(t) });
    }
    expect(state.get("a")).toMatchObject({ flagged: false, failures: 4 });
    expect(state.get("b")).toMatchObject({ flagged: true, failures: 4 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("3번 이어서 열지 못함");
  });

  it("도서관은 링크만 본다", async () => {
    const lib = target({ kind: "library", title: "가 도서관" });
    const { store, state } = memory([lib]);
    await run(store, () => page("가 도서관", "이용료 5,000원"));
    expect(state.get("a")?.flagged).toBe(false);
    await run(store, () => status(404));
    expect(state.get("a")?.flagged).toBe(true);
    await run(store, () => page("새 누리집"));
    expect(state.get("a")?.flagged).toBe(false);
  });

  it("주소가 같으면 한 번만 부른다", async () => {
    const { store } = memory([target(), target({ id: "b" })]);
    let n = 0;
    const result = await run(store, () => {
      n++;
      return page("겨울 음악회");
    });
    expect(n).toBe(1);
    expect(result.checked).toBe(2);
  });

  it("시간이 다 되면 멈추고 나머지는 다음에 본다", async () => {
    const { store, calls } = memory([target(), target({ id: "b", url: "https://a.example/2" })]);
    let t = 0;
    const result = await run(store, () => page("겨울 음악회"), { clock: () => (t += 100), budgetMs: 150 });
    expect(result.checked).toBe(1);
    expect(calls.save).toBe(1);
  });

  it("http가 아닌 주소는 부르지 않고 판정하지 않는다", async () => {
    const { store, state } = memory([target({ url: "file:///etc/passwd" })]);
    let n = 0;
    await run(store, () => {
      n++;
      return page("x");
    });
    expect(n).toBe(0);
    expect(state.get("a")).toMatchObject({ flagged: false, failures: 1 });
  });

  it("dry면 결과만 돌려주고 아무것도 바꾸거나 알리지 않는다", async () => {
    const { store, calls } = memory([target()]);
    const sent: string[] = [];
    const result = await run(store, () => status(404), { dry: true, alert: async (t) => void sent.push(t) });
    expect(result.flagged).toHaveLength(1);
    expect(calls).toEqual({ save: 0, finish: 0, runs: [] });
    expect(sent).toHaveLength(0);
  });

  it("새로 숨긴 것을 누리집별 수와 함께 한 번 알리고, 알림이 실패해도 끝난다", async () => {
    const { store, calls } = memory([target(), target({ id: "b", title: "새해 전시", url: "https://a.example/2" })]);
    const sent: string[] = [];
    await run(store, () => status(404), {
      alert: async (t) => {
        sent.push(t);
        throw new Error("슬랙 연결 실패");
      },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("a.example 2건");
    expect(sent[0]).toContain("새해 전시");
    expect(calls.runs).toHaveLength(1);
    // 이미 숨긴 항목은 다음 날 다시 알리지 않는다
    await run(store, () => status(404), { alert: async (t) => void sent.push(t) });
    expect(sent).toHaveLength(1);
  });
});
