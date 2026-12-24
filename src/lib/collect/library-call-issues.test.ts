// 정보나루 호출이 실패하거나 오래 걸리면 어느 호출이 왜 그랬는지 실행 기록에 남긴다(collection.md 1절 6단계)
import { afterEach, describe, expect, it, vi } from "vitest";
import { collect } from "./run";
import { librarySource } from "./sources/library";
import { FAKE_LIBRARIES, fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구"
    ? { sidoCode: "11", sigunguCode: "11440" }
    : sido === "서울" && gu === "강남구"
      ? { sidoCode: "11", sigunguCode: "11680" }
      : null;
const now = () => new Date("2026-12-16T21:41:00Z");
const KEY = "secret+key/1=";

/** 진짜 fetcher를 거치게 fetch만 바꾼다 */
function stubFetch(reply: (url: URL) => Response | Promise<Response>) {
  vi.stubGlobal("fetch", async (url: string) => reply(new URL(url)));
}
const xmlList = () =>
  new Response(
    `<response><numFound>${FAKE_LIBRARIES.length}</numFound><libs>${FAKE_LIBRARIES.map(
      (l) =>
        `<lib><libCode>${l.libCode}</libCode><libName>${l.libName}</libName><address>${l.address}</address><homepage>${l.homepage}</homepage></lib>`,
    ).join("")}</libs></response>`,
  );
const loans = async (url: URL) => Response.json(await fakeLibraryFetcher()(url.href));
const run = (slowMs?: number) =>
  collect(librarySource(KEY, { perSecond: Number.POSITIVE_INFINITY, retryPauseMs: 0, slowMs }), memoryStore().store, {
    region,
    now,
  });

afterEach(() => vi.unstubAllGlobals());

describe("정보나루 호출 기록", () => {
  it("빈 응답·시간 초과·응답 코드·출처 오류를 도서관마다 나눠 남긴다", async () => {
    stubFetch((url) => {
      if (url.pathname.endsWith("/libSrch")) return xmlList();
      const lib = url.searchParams.get("libCode");
      if (lib === "111001") return new Response("");
      if (lib === "111002") throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      return loans(url);
    });
    const result = await run();
    expect(result.error).toBeNull();
    expect(result.callIssues).toMatchObject([
      { target: "인기 대출 111001", kind: "빈 응답", tries: 1 },
      { target: "인기 대출 111002", kind: "시간 초과", tries: 1 },
    ]);
    for (const issue of result.callIssues) {
      expect(issue.ms).toBeGreaterThanOrEqual(0);
      expect(Number.isNaN(Date.parse(issue.at))).toBe(false);
    }
    // 거른 이유별 수는 그대로
    expect(result.rejected["응답 모양"]).toBe(2);
  });

  it("응답 코드와 출처가 준 오류 글을 남긴다", async () => {
    stubFetch((url) => {
      if (url.pathname.endsWith("/libSrch")) return xmlList();
      const lib = url.searchParams.get("libCode");
      if (lib === "111001") return new Response("bad", { status: 503 });
      if (lib === "111002") return Response.json({ response: { error: "하루 호출 한도를 넘었습니다." } });
      return loans(url);
    });
    const result = await run();
    expect(result.callIssues).toMatchObject([
      { target: "인기 대출 111001", kind: "그 밖의 오류", detail: expect.stringContaining("503") },
      { target: "인기 대출 111002", kind: "그 밖의 오류", detail: expect.stringContaining("하루 호출 한도") },
    ]);
  });

  it("목록은 다시 부른 것까지 몇 번째였는지 남기고, 실행이 실패해도 기록은 남는다", async () => {
    stubFetch(() => new Response(""));
    const result = await run();
    expect(result.error).toContain("본문이 없음");
    expect(result.callIssues.map((i) => [i.target, i.kind, i.tries])).toEqual(
      [1, 2, 3, 4].map((n) => ["도서관 목록 1쪽", "빈 응답", n]),
    );
  });

  it("성공했지만 오래 걸린 호출은 느림으로 남긴다", async () => {
    stubFetch((url) => (url.pathname.endsWith("/libSrch") ? xmlList() : loans(url)));
    const result = await run(0);
    expect(new Set(result.callIssues.map((i) => i.kind))).toEqual(new Set(["느림"]));
    expect(result.callIssues.map((i) => i.target)).toContain("인기 대출 111003");
  });

  it("오류 글에 API 키를 남기지 않는다", async () => {
    stubFetch((url) => {
      if (url.pathname.endsWith("/libSrch")) return xmlList();
      if (url.searchParams.get("libCode") === "111001")
        throw new Error(`fetch failed ${url.href} ${KEY}`, { cause: { code: "ECONNRESET" } });
      return loans(url);
    });
    const result = await run();
    expect(result.callIssues).toHaveLength(1);
    expect(result.callIssues[0].detail).toContain("ECONNRESET");
    expect(result.callIssues[0].detail).not.toContain(KEY);
    expect(result.callIssues[0].detail).not.toContain(encodeURIComponent(KEY));
  });

  it("모두 제때 오면 빈 목록", async () => {
    const result = await collect(libraryFakeSource(), memoryStore().store, { region, now });
    expect(result.callIssues).toEqual([]);
  });
});
