// 조각 5 책: 도서관 정보나루 인기 대출 → 책 한 권 = 항목 하나, 소장 도서관으로 지역을 거른다
import { describe, expect, it } from "vitest";
import { feedRegionFilter, holdingLine } from "../feed";
import { collect } from "./run";
import { cleanAuthors, nextBatch, normalizeBook } from "./sources/library";
import { FAKE_LIBRARIES, FAKE_LOANS, fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { Library, RegionLookup } from "./types";

const TODAY = "2026-12-08";
const at = (day: string) => new Date(`${day}T03:00:00Z`);
const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구"
    ? { sidoCode: "11", sigunguCode: "11440" }
    : sido === "서울" && gu === "강남구"
      ? { sidoCode: "11", sigunguCode: "11680" }
      : null;

function harness() {
  const memory = memoryStore();
  const run = (source = libraryFakeSource(), day = TODAY) =>
    collect(source, memory.store, { region, now: () => at(day) });
  const byTitle = (title: string) => [...memory.items.values()].find((i) => i.title === title);
  const holders = (isbn: string) => [...(memory.holdings.get(isbn)?.keys() ?? [])].sort();
  return { ...memory, run, byTitle, holders };
}

describe("내 지역 도서관 소장", () => {
  it("같은 책을 여러 도서관이 가지면 항목은 하나, 소장 도서관은 모두", async () => {
    const { run, items, byTitle, holders } = harness();
    const result = await run();
    expect(result.error).toBeNull();
    expect([...items.values()].filter((i) => i.title === "가짜 함께 읽는 소설")).toHaveLength(1);
    expect(holders("9780000000011")).toEqual(["111001", "111002", "111003"]);
    expect(byTitle("가짜 함께 읽는 소설")?.holdingSigunguCodes).toEqual(["11440", "11680"]);
  });

  it("마포 도서관만 가진 책은 마포에만 붙는다", async () => {
    const { run, byTitle } = harness();
    await run();
    expect(byTitle("가짜 마포에서 빌리는 에세이")?.holdingSigunguCodes).toEqual(["11440"]);
    expect(byTitle("가짜 강남 투자 입문")?.holdingSigunguCodes).toEqual(["11680"]);
  });

  it("누리집이 없거나 주소를 모르는 도서관은 부르지 않고 이유별로 센다", async () => {
    const get = fakeLibraryFetcher();
    const { run } = harness();
    const result = await run(libraryFakeSource(undefined, get));
    expect(result.rejected).toMatchObject({ "링크 없음": 1, "지역 모름": 1 });
    expect(get.calls.some((u) => u.includes("libCode=111004") || u.includes("libCode=111005"))).toBe(false);
  });

  it("20~39세 지난 30일 대출, 도서관마다 30권을 받는다", async () => {
    const get = fakeLibraryFetcher();
    await harness().run(libraryFakeSource(undefined, get));
    const loan = new URL(get.calls.find((u) => u.includes("loanItemSrchByLib")) ?? "");
    expect(loan.searchParams.get("from_age")).toBe("20");
    expect(loan.searchParams.get("to_age")).toBe("39");
    expect(loan.searchParams.get("pageSize")).toBe("30");
    expect(loan.searchParams.get("startDt")).toBe("2026-11-08");
    expect(loan.searchParams.get("endDt")).toBe("2026-12-07");
  });

  it("책 항목: 저자·출판사, 원문은 도서관 누리집, 표지는 허용 목록 전까지 비운다", async () => {
    const { run, byTitle } = harness();
    await run();
    const essay = byTitle("가짜 마포에서 빌리는 에세이");
    expect(essay).toMatchObject({
      category: "book",
      creatorText: "가짜 수필가 ; 가짜 번역가 · 가짜 출판사",
      originalUrl: "https://mplib.example.org/",
      originalSite: "가짜 마포중앙도서관",
      imageUrl: null,
      endsOn: null,
      status: "visible",
    });
  });
});

describe("한 번에 일부 도서관만 부르고 이어 받는다", () => {
  it("perRun만큼 부르고 다음 자리를 남긴다", async () => {
    const get = fakeLibraryFetcher();
    const { run, cursors, byTitle } = harness();
    await run(libraryFakeSource(2, get));
    expect(get.calls.filter((u) => u.includes("loanItemSrchByLib"))).toHaveLength(2);
    expect(cursors.get("library")).toBe("111002");
    expect(byTitle("가짜 강남 투자 입문")).toBeUndefined();

    await run(libraryFakeSource(2, get), "2026-12-09");
    expect(byTitle("가짜 강남 투자 입문")?.status).toBe("visible");
    // 한 바퀴를 다 돌았다 → 다음은 처음부터
    expect(cursors.get("library")).toBeNull();
  });

  it("바퀴 중간에는 이번에 안 부른 도서관의 책을 내리지 않는다", async () => {
    const { run, byTitle } = harness();
    await run();
    await run(libraryFakeSource(1), "2026-12-09");
    expect(byTitle("가짜 강남 투자 입문")?.status).toBe("visible");
    expect(byTitle("가짜 망원 산책 안내서")?.status).toBe("visible");
  });

  it("도서관을 다시 불렀을 때 빠진 책은 소장 0곳이 되면 gone, 다시 나오면 visible", async () => {
    const { run, byTitle } = harness();
    await run();
    const loans = { ...FAKE_LOANS, "111002": [FAKE_LOANS["111002"][0]] };
    const result = await run(libraryFakeSource(undefined, fakeLibraryFetcher(FAKE_LIBRARIES, loans)), "2026-12-09");
    expect(result.markedGone).toBe(1);
    expect(byTitle("가짜 망원 산책 안내서")?.status).toBe("gone");
    expect(byTitle("가짜 함께 읽는 소설")?.status).toBe("visible");

    await run(libraryFakeSource(), "2026-12-10");
    expect(byTitle("가짜 망원 산책 안내서")?.status).toBe("visible");
  });

  it("목록에서 빠진 도서관의 소장 줄은 지운다", async () => {
    const { run, byTitle, holders } = harness();
    await run();
    const without = FAKE_LIBRARIES.filter((l) => l.libCode !== "111003");
    await run(libraryFakeSource(undefined, fakeLibraryFetcher(without)), "2026-12-09");
    expect(holders("9780000000011")).toEqual(["111001", "111002"]);
    expect(byTitle("가짜 강남 투자 입문")?.status).toBe("gone");
  });

  it("도서관 목록이 비면 아무것도 지우지 않고 실패로 남긴다", async () => {
    const { run, byTitle } = harness();
    await run();
    const result = await run(libraryFakeSource(undefined, fakeLibraryFetcher([])), "2026-12-09");
    expect(result.error).toContain("비었음");
    expect(byTitle("가짜 함께 읽는 소설")?.status).toBe("visible");
  });

  it("정보나루 오류 응답은 실패로 남긴다", async () => {
    const { run } = harness();
    const result = await run(
      libraryFakeSource(undefined, async () => ({ response: { error: "API 활성화 상태가아닙니다." } })),
    );
    expect(result.error).toContain("API 활성화 상태가아닙니다.");
  });

  it("도서관 하나가 오류면 그 도서관만 건너뛰고 지난 소장 줄은 남긴다", async () => {
    const { run, holders, cursors } = harness();
    await run();
    const ok = fakeLibraryFetcher();
    const flaky = async (url: string) =>
      url.includes("libCode=111002") ? { response: { error: "데이터 없음" } } : ok(url);
    const result = await run(libraryFakeSource(undefined, flaky), "2026-12-09");
    expect(result.error).toBeNull();
    expect(result.rejected).toMatchObject({ "응답 모양": 1 });
    expect(holders("9780000000035")).toEqual(["111002"]);
    expect(cursors.get("library")).toBeNull();
  });

  it("도서관 목록 한 쪽이 pageSize보다 적게 와도 numFound까지 넘긴다", async () => {
    const libsOnly = fakeLibraryFetcher();
    const capped = async (url: string) => {
      const u = new URL(url);
      if (!u.pathname.endsWith("/libSrch")) return libsOnly(url);
      const page = Number(u.searchParams.get("pageNo"));
      const libs = FAKE_LIBRARIES.slice((page - 1) * 2, page * 2).map((lib) => ({ lib }));
      return { response: { numFound: FAKE_LIBRARIES.length, libs } };
    };
    const { run, byTitle } = harness();
    await run(libraryFakeSource(undefined, capped));
    expect(byTitle("가짜 강남 투자 입문")?.status).toBe("visible");
  });
});

describe("표지", () => {
  it("허용 목록에 없는 표지 서버면 원본에 표시만 남긴다(허용되면 원본이 바뀌어 다시 저장된다)", () => {
    const lib = { libCode: "1", name: "1", sidoCode: "11", sigunguCode: "11440", homepage: "https://x.example" };
    const draft = normalizeBook({ lib, doc: FAKE_LOANS["111001"][0] });
    expect(draft).toMatchObject({
      imageUrl: "https://image.example.org/cover/9780000000011.jpg",
      raw: { coverAllowed: false },
    });
  });
});

describe("작은 규칙", () => {
  const libs = ["1", "2", "3"].map(
    (c): Library => ({
      libCode: c,
      name: c,
      sidoCode: "11",
      sigunguCode: "11440",
      homepage: "https://x.example",
    }),
  );
  it("nextBatch: 자리 다음부터, 끝에 닿으면 null", () => {
    expect(nextBatch(libs, null, 2)).toMatchObject({ next: "2" });
    expect(nextBatch(libs, "2", 2).batch.map((l) => l.libCode)).toEqual(["3"]);
    expect(nextBatch(libs, "2", 2).next).toBeNull();
    // 자리의 도서관이 목록에서 빠져도 그다음부터
    expect(nextBatch(libs, "15", 5).batch.map((l) => l.libCode)).toEqual(["2", "3"]);
  });
  it("저자 역할 이름을 뺀다", () => {
    expect(cleanAuthors("지은이: 한강")).toBe("한강");
    expect(cleanAuthors("글: 가 ; 그림: 나")).toBe("가 ; 나");
  });
  it("순위가 숫자가 아니면 응답 모양으로 거른다", () => {
    expect(normalizeBook({ lib: libs[0], doc: { ...FAKE_LOANS["111001"][0], ranking: "N/A" } })).toEqual({
      rejected: "응답 모양",
    });
  });
  it("ISBN13이 아니면 응답 모양으로 거른다", () => {
    const lib = libs[0];
    expect(normalizeBook({ lib, doc: { ...FAKE_LOANS["111001"][0], isbn13: "123" } })).toEqual({
      rejected: "응답 모양",
    });
  });
});

describe("소장 줄(card-copy.md 책)", () => {
  it("한 곳이면 '○○ 소장', 여러 곳이면 '○○ 외 N곳 소장'", () => {
    expect(holdingLine("마포중앙도서관", 1)).toBe("마포중앙도서관 소장");
    expect(holdingLine("마포중앙도서관", 4)).toBe("마포중앙도서관 외 3곳 소장");
  });

  it("피드 지역 조건에 그 지역 도서관이 가진 책을 더한다", () => {
    expect(feedRegionFilter({ sido: "11", sigungu: "11440" })).toBe(
      "sigungu_code.eq.11440,is_online.is.true,holding_sigungu_codes.cs.{11440}",
    );
    expect(feedRegionFilter({ sido: "11", sigungu: null })).toBe(
      "sido_code.eq.11,is_online.is.true,holding_sido_codes.cs.{11}",
    );
    expect(feedRegionFilter({ sido: "all", sigungu: null })).toBeNull();
  });
});
