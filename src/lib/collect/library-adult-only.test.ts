// 책 피드에는 독자 대상이 확인된 일반 책(ISBN 부가기호 첫 자리 0 교양·1 실용·9 전문)만 넣는다(사용자 결정 2026-12-24).
// 정보나루가 부가기호를 비워 보낸 그림책('숲속 재봉사와 바느질 가게' 등)이 들어온 일 때문에. 규칙: docs/tech/collection.md 3절
import { describe, expect, it } from "vitest";
import { collect } from "./run";
import { type BookDoc, isExcludedBook, type LibRow } from "./sources/library";
import { fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구" ? { sidoCode: "11", sigunguCode: "11440" } : null;
const day = (n: number) => () => new Date(Date.UTC(2026, 11, n, 3));

const doc = (i: number, addition_symbol?: string | null): BookDoc => ({
  ranking: String((i % 30) + 1),
  bookname: `가짜 책 ${i}`,
  authors: "가짜 작가",
  publisher: "가짜 출판사",
  publication_year: "2026",
  isbn13: String(9791100000000 + i),
  class_nm: "",
  bookImageURL: "",
  addition_symbol,
});
const libs = (n: number): LibRow[] =>
  Array.from({ length: n }, (_, i) => ({
    libCode: String(200000 + i),
    libName: `가짜 도서관 ${i}`,
    address: `서울특별시 마포구 가짜로 ${i}`,
    homepage: `https://lib${i}.example.org`,
  }));
/** 도서관마다 자기 책 한 권 */
const loans = (rows: LibRow[], symbol: (i: number) => string) =>
  Object.fromEntries(rows.map((l, i) => [String(l.libCode), [doc(i, symbol(i))]]));

describe("독자 대상이 확인된 일반 책만", () => {
  it.each([
    ["03810", false],
    ["13320", false],
    ["93000", false],
    ["77810", true],
    ["43810", true],
    ["", true],
    [" ", true],
    [null, true],
    [undefined, true],
    ["미상", true],
  ])("부가기호 %j → 빼기 %s", (symbol, out) => {
    expect(isExcludedBook(doc(1, symbol))).toBe(out);
  });

  it("정보나루에 교양·실용·전문 책만 달라고 한다", async () => {
    const get = fakeLibraryFetcher();
    await collect(libraryFakeSource(undefined, get), memoryStore().store, { region, now: day(24) });
    const loan = get.calls.map((c) => new URL(c)).filter((u) => u.pathname.endsWith("/loanItemSrchByLib"));
    expect(loan.length).toBeGreaterThan(0);
    for (const u of loan) expect(u.searchParams.get("addCode")).toBe("0;1;9");
  });

  it("부가기호가 빈 책은 아동 책과 따로 센다", async () => {
    const rows = libs(1);
    const get = fakeLibraryFetcher(rows, { "200000": [doc(1, ""), doc(2, "77810"), doc(3, "03810")] });
    const m = memoryStore();
    const run = await collect(libraryFakeSource(undefined, get), m.store, { region, now: day(24) });
    expect([...m.items.values()].map((i) => i.title)).toEqual(["가짜 책 3"]);
    expect(run.rejected).toMatchObject({ "독자 대상 모름": 1, 어린이·수험서: 1 });
  });

  it("전에 들어온 책도 도서관을 다시 부를 때 뺄 책이면 내려간다", async () => {
    const rows = libs(1);
    const m = memoryStore();
    const before = fakeLibraryFetcher(rows, { "200000": [doc(1, "03810"), doc(2, "03810")] });
    await collect(libraryFakeSource(undefined, before), m.store, { region, now: day(23) });
    const after = fakeLibraryFetcher(rows, { "200000": [doc(1, ""), doc(2, "03810")] });
    await collect(libraryFakeSource(undefined, after), m.store, { region, now: day(24) });
    expect(m.items.get("library/9791100000001")?.status).toBe("gone");
    expect(m.items.get("library/9791100000002")?.status).toBe("visible");
  });
});

describe("책이 갑자기 거의 안 오면 지난 책을 그대로 둔다", () => {
  const rows = libs(20);

  /** 첫날 모두 정상으로 받은 뒤, 둘째 날 빈 부가기호로 온 도서관이 bad곳 */
  async function secondDay(bad: number, alert?: (t: string) => Promise<void>) {
    const m = memoryStore();
    const good = fakeLibraryFetcher(
      rows,
      loans(rows, () => "03810"),
    );
    await collect(libraryFakeSource(undefined, good), m.store, { region, now: day(23) });
    const get = fakeLibraryFetcher(
      rows,
      loans(rows, (i) => (i < bad ? "" : "03810")),
    );
    const run = await collect(libraryFakeSource(undefined, get), m.store, { region, now: day(24), alert });
    const visible = [...m.items.values()].filter((i) => i.status === "visible").length;
    return { m, run, visible };
  }

  it("부른 도서관의 절반 넘게 0권이면 아무것도 바꾸지 않고 실패로 남기며 슬랙으로 알린다", async () => {
    const sent: string[] = [];
    const { m, run, visible } = await secondDay(11, async (t) => void sent.push(t));
    expect(run.error).toContain("20곳 중 11곳");
    expect(visible).toBe(20);
    expect([...m.holdings.values()].filter((h) => h.size > 0)).toHaveLength(20);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("지난 책을 그대로");
    expect(sent[0]).toContain("20곳 중 11곳");
  });

  it("왜 빠졌는지 이유별 수를 오류에 남긴다", async () => {
    const { run } = await secondDay(11);
    expect(run.error).toContain("독자 대상 모름 11");
  });

  it("부가기호는 멀쩡해도 다른 칸이 깨져 와서 쓸 수 있는 책이 없으면 지난 책을 그대로 둔다", async () => {
    const m = memoryStore();
    const ok = loans(rows, () => "03810");
    await collect(libraryFakeSource(undefined, fakeLibraryFetcher(rows, ok)), m.store, { region, now: day(23) });
    const broken = Object.fromEntries(
      Object.entries(ok).map(([code, docs]) => [code, docs.map((d) => ({ ...d, ranking: "순위 없음" }))]),
    );
    const get = fakeLibraryFetcher(rows, broken);
    const run = await collect(libraryFakeSource(undefined, get), m.store, { region, now: day(24) });
    expect(run.error).toContain("20곳 중 20곳");
    expect([...m.items.values()].filter((i) => i.status === "visible")).toHaveLength(20);
  });

  it("절반까지는 그대로 받아들인다", async () => {
    const sent: string[] = [];
    const { run, visible } = await secondDay(10, async (t) => void sent.push(t));
    expect(run.error).toBeNull();
    expect(visible).toBe(10);
    expect(sent).toEqual([]);
  });

  it("알림이 실패해도 지난 책은 그대로다", async () => {
    const { run, visible } = await secondDay(20, async () => {
      throw new Error("슬랙 장애");
    });
    expect(run.error).toContain("20곳 중 20곳");
    expect(visible).toBe(20);
  });

  it("도서관을 몇 곳만 부른 날은 0권이 많아도 멈추지 않는다(바퀴의 마지막 자투리가 걸려 멈춰 있지 않게)", async () => {
    const few = libs(3);
    const get = fakeLibraryFetcher(
      few,
      loans(few, () => ""),
    );
    const run = await collect(libraryFakeSource(undefined, get), memoryStore().store, { region, now: day(24) });
    expect(run.error).toBeNull();
  });
});
