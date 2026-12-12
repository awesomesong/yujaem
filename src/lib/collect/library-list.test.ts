// 도서관 목록은 DB에 두고 실행마다 몇 쪽씩만 새로 받는다(docs/tech/collection.md 2절).
// 정보나루 libSrch는 처음 부르는 쪽을 1분쯤 늦게 줘서 한 번 실행에 1,641곳을 다 받지 못한다(2026-12-13)
import { describe, expect, it } from "vitest";
import { collect } from "./run";
import type { BookDoc, LibRow } from "./sources/library";
import { fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구" ? { sidoCode: "11", sigunguCode: "11440" } : null;
const day = (n: number) => new Date(Date.UTC(2026, 11, 10 + n, 3));

/** 마포구 도서관 n곳(목록 50곳씩 n/50쪽). 도서관마다 자기 책 한 권 */
function many(n: number) {
  const libs: LibRow[] = Array.from({ length: n }, (_, i) => ({
    libCode: String(200000 + i),
    libName: `가짜 도서관 ${i}`,
    address: `서울특별시 마포구 가짜로 ${i}`,
    homepage: `https://lib${i}.example.org`,
  }));
  const loans: Record<string, BookDoc[]> = Object.fromEntries(
    libs.map((l, i) => [
      l.libCode,
      [
        {
          ranking: "1",
          bookname: `가짜 책 ${i}`,
          authors: "가짜 작가",
          publisher: "가짜 출판사",
          publication_year: "2024",
          isbn13: String(9791100000000 + i),
          class_nm: "",
          bookImageURL: "",
        },
      ],
    ]),
  );
  return { libs, loans };
}

const listPages = (calls: string[]) =>
  calls
    .map((c) => new URL(c))
    .filter((u) => u.pathname.endsWith("/libSrch"))
    .map((u) => Number(u.searchParams.get("pageNo")));
const loanCalls = (calls: string[]) => calls.filter((c) => c.includes("/loanItemSrchByLib")).length;
const noList = (get: (url: string) => Promise<unknown>) => async (url: string) => {
  if (url.includes("/libSrch")) throw new Error("도서관 정보나루 도서관 목록 응답에 본문이 없음");
  return get(url);
};

describe("도서관 목록을 며칠에 나눠 받기", () => {
  it("한 번에 정한 쪽 수만 목록을 받고, 다음 실행이 다음 쪽을 이어 받는다", async () => {
    const { libs, loans } = many(120);
    const m = memoryStore();
    const get = fakeLibraryFetcher(libs, loans);
    const run = (n: number) =>
      collect(libraryFakeSource(1000, get, { listPagesPerRun: 1 }), m.store, { region, now: () => day(n) });

    expect((await run(0)).error).toBeNull();
    expect(listPages(get.calls)).toEqual([1]);
    expect(m.libraries.size).toBe(50);
    expect(loanCalls(get.calls)).toBe(50);

    get.calls.length = 0;
    expect((await run(1)).error).toBeNull();
    expect(listPages(get.calls)).toEqual([2]);
    expect(m.libraries.size).toBe(100);
    // 인기 대출은 저장해 둔 도서관 전체에서 부른다
    expect(loanCalls(get.calls)).toBe(100);
  });

  it("목록을 못 받은 날에도 저장해 둔 도서관으로 인기 대출을 받고, 도서관을 지우지 않는다", async () => {
    const m = memoryStore();
    const ok = fakeLibraryFetcher();
    await collect(libraryFakeSource(undefined, ok), m.store, { region, now: () => day(0) });
    const before = m.libraries.size;

    ok.calls.length = 0;
    const result = await collect(libraryFakeSource(undefined, noList(ok)), m.store, { region, now: () => day(1) });
    expect(result.error).toBeNull();
    expect(loanCalls(ok.calls)).toBe(before);
    expect(m.libraries.size).toBe(before);
    expect([...m.items.values()].filter((i) => i.status === "visible").length).toBeGreaterThan(0);
  });

  it("저장해 둔 도서관이 없는데 목록을 못 받으면 실패로 남긴다", async () => {
    const result = await collect(libraryFakeSource(undefined, noList(fakeLibraryFetcher())), memoryStore().store, {
      region,
      now: () => day(0),
    });
    expect(result.error).toContain("본문이 없음");
  });

  it("여러 날에 걸친 바퀴에서는 두 바퀴 연속 안 나온 도서관만 지운다", async () => {
    const { libs, loans } = many(120);
    const m = memoryStore();
    let list = libs;
    const run = (n: number) =>
      collect(libraryFakeSource(1000, fakeLibraryFetcher(list, loans), { listPagesPerRun: 1 }), m.store, {
        region,
        now: () => day(n),
      });

    // 첫 바퀴: 1·2·3쪽(3쪽에서 numFound에 닿아 끝)
    for (let n = 0; n < 3; n++) expect((await run(n)).error).toBeNull();
    expect(m.libraries.size).toBe(120);

    // 둘째 바퀴: 도서관 하나가 목록에서 빠졌다. 한 바퀴 안 나온 것만으로는 지우지 않는다
    list = libs.filter((l) => l.libCode !== "200010");
    for (let n = 3; n < 6; n++) expect((await run(n)).error).toBeNull();
    expect(m.libraries.has("200010")).toBe(true);

    // 셋째 바퀴 끝: 두 바퀴 연속 안 나왔으니 지운다. 그 도서관만 가진 책은 소장 0곳이라 gone
    for (let n = 6; n < 9; n++) expect((await run(n)).error).toBeNull();
    expect(m.libraries.has("200010")).toBe(false);
    expect(m.libraries.size).toBe(119);
    expect([...m.items.values()].find((i) => i.title === "가짜 책 10")?.status).toBe("gone");
  });

  it("바퀴 도중 앞 순서 도서관이 빠져 쪽이 당겨져도, 그 바람에 못 본 도서관을 지우지 않는다", async () => {
    const { libs, loans } = many(120);
    const m = memoryStore();
    let list = libs;
    const run = (n: number) =>
      collect(libraryFakeSource(1000, fakeLibraryFetcher(list, loans), { listPagesPerRun: 1 }), m.store, {
        region,
        now: () => day(n),
      });
    for (let n = 0; n < 3; n++) await run(n);

    // 둘째 바퀴 1쪽을 받은 뒤 1쪽 안의 도서관이 빠지면 200050이 1쪽 끝으로 당겨져 이 바퀴에 안 나온다
    await run(3);
    list = libs.filter((l) => l.libCode !== "200005");
    await run(4);
    await run(5);
    expect(m.libraries.has("200050")).toBe(true);
    expect([...m.items.values()].find((i) => i.title === "가짜 책 50")?.status).toBe("visible");
  });

  it("바퀴 중간 쪽이 도서관 없이 오면 바퀴를 끝내지 않고 그 쪽을 다음에 다시 부른다", async () => {
    const { libs, loans } = many(120);
    const m = memoryStore();
    const ok = fakeLibraryFetcher(libs, loans);
    const hole = async (url: string) => {
      const u = new URL(url);
      if (u.pathname.endsWith("/libSrch") && u.searchParams.get("pageNo") === "2")
        return { response: { numFound: 120, libs: [] } };
      return ok(url);
    };
    const run = (n: number, get: (url: string) => Promise<unknown>) =>
      collect(libraryFakeSource(1000, get, { listPagesPerRun: 5 }), m.store, { region, now: () => day(n) });

    expect((await run(0, hole)).error).toBeNull();
    expect(m.libraries.size).toBe(50);
    ok.calls.length = 0;
    expect((await run(1, ok)).error).toBeNull();
    expect(listPages(ok.calls)[0]).toBe(2);
    expect(m.libraries.size).toBe(120);
  });

  it("시간 한도에 닿으면 인기 대출을 거기서 멈추고 다음 실행이 이어 부른다", async () => {
    const { libs, loans } = many(40);
    const m = memoryStore();
    let t = 0;
    const get = fakeLibraryFetcher(libs, loans);
    const slow = async (url: string) => {
      t += 1000;
      return get(url);
    };
    const result = await collect(libraryFakeSource(1000, slow, { deadlineMs: 10_500, clock: () => t }), m.store, {
      region,
      now: () => day(0),
    });
    expect(result.error).toBeNull();
    // 목록 1번 + 인기 대출 9곳에서 10초를 넘긴다
    expect(loanCalls(get.calls)).toBe(10);
    expect(m.cursors.get("library")).toBe("200009");
  });
});
