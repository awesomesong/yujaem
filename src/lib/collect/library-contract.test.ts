// 도서관 정보나루 실제 응답에 맞춘 규칙(L1 계약 점검 2026-12-13, research/real-data-volume-check/report.md)
// libSrch는 pageSize 100 이상이면 본문 없이 200을 주고, 주소 칸이 빈 도서관이 든 쪽은 JSON이 본문 없이 온다(XML은 온다).
// 처음 부르는 쪽도 가끔 본문 없이 오고, 몇 초 뒤 다시 부르면 온다
import { describe, expect, it } from "vitest";
import { parseFlatXml } from "./http";
import { collect } from "./run";
import { libSrchFromXml } from "./sources/library";
import { FAKE_LIBRARIES, fakeLibraryFetcher, libraryFakeSource } from "./sources/library.fake";
import { memoryStore } from "./store-memory";
import type { RegionLookup } from "./types";

const region: RegionLookup = (sido, gu) =>
  sido === "서울" && gu === "마포구" ? { sidoCode: "11", sigunguCode: "11440" } : null;
const now = () => new Date("2026-12-13T03:00:00Z");
const LIB = { item: "lib", list: "libs" };

// 실제 XML 응답(2026-12-13)에서 줄 둘을 줄인 것. 두 번째 줄은 주소·누리집 칸이 아예 없다
const LIBS_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="no"?><response><request><pageNo>4</pageNo><pageSize>50</pageSize></request>' +
  "<pageNo>4</pageNo><pageSize>50</pageSize><numFound>1641</numFound><resultNum>2</resultNum><libs>" +
  "<lib><libCode>127058</libCode><libName><![CDATA[2.28도서관]]></libName><address><![CDATA[대구광역시 중구 2&middot;28길 9]]></address>" +
  "<homepage><![CDATA[http://library.daegu.go.kr/228lib/index.do]]></homepage><BookCount>59789</BookCount></lib>" +
  "<lib><libCode>141073</libCode><libName><![CDATA[고양시립백석도서관]]></libName><fax><![CDATA[031-901-4621]]></fax>" +
  "<closed><![CDATA[2026. 3. 까지 휴관(2026.3. 재개관 예정)]]></closed><BookCount>-</BookCount></lib>" +
  "</libs></response>";

describe("도서관 목록(libSrch) 실제 응답", () => {
  it("XML 목록을 JSON과 같은 모양으로 바꾸고, 칸이 없는 도서관도 줄로 남긴다", () => {
    const { response } = libSrchFromXml(parseFlatXml(LIBS_XML, LIB)) as {
      response: { numFound: string; libs: { lib: Record<string, string> }[] };
    };
    expect(response.numFound).toBe("1641");
    expect(response.libs.map((l) => l.lib.libCode)).toEqual(["127058", "141073"]);
    expect(response.libs[0].lib.homepage).toBe("http://library.daegu.go.kr/228lib/index.do");
    expect(response.libs[1].lib.address).toBeUndefined();
  });

  it("XML 오류는 { response: { error } }로", () => {
    const xml =
      '<?xml version="1.0"?><response><errCode>authErr</errCode><error>인증정보가 일치하지 않습니다.</error></response>';
    expect(libSrchFromXml(parseFlatXml(xml, LIB))).toEqual({ response: { error: "인증정보가 일치하지 않습니다." } });
  });

  it("본문 없는 응답은 실패로", () => {
    expect(() => libSrchFromXml(parseFlatXml("", LIB))).toThrow("본문이 없음");
  });

  it("가짜 출처도 pageSize 100 이상이면 본문 없음 오류를 낸다", async () => {
    const get = fakeLibraryFetcher();
    await expect(get("http://data4library.kr/api/libSrch?pageNo=1&pageSize=100")).rejects.toThrow();
  });

  it("100보다 작은 쪽으로 불러 수집이 끝난다", async () => {
    const get = fakeLibraryFetcher();
    const result = await collect(libraryFakeSource(undefined, get), memoryStore().store, { region, now });
    expect(result.error).toBeNull();
    const pages = get.calls.map((c) => new URL(c)).filter((u) => u.pathname.endsWith("/libSrch"));
    expect(pages.length).toBeGreaterThan(0);
    for (const u of pages) expect(Number(u.searchParams.get("pageSize"))).toBeLessThan(100);
  });

  it("목록 한 쪽이 본문 없이 오면 다시 불러 이어 받는다", async () => {
    const ok = fakeLibraryFetcher();
    let failed = 0;
    const flaky = async (url: string) => {
      if (url.includes("/libSrch") && failed < 3) {
        failed++;
        throw new Error("도서관 정보나루 도서관 목록 응답에 본문이 없음");
      }
      return ok(url);
    };
    const memory = memoryStore();
    const result = await collect(libraryFakeSource(undefined, flaky), memory.store, { region, now });
    expect(result.error).toBeNull();
    expect(failed).toBe(3);
    expect(memory.libraries.size).toBeGreaterThan(0);
    expect(memory.libraries.size).toBeLessThan(FAKE_LIBRARIES.length);
  });

  it("네 번 불러도 본문이 없으면 실패로 남긴다", async () => {
    const always = async () => {
      throw new Error("도서관 정보나루 도서관 목록 응답에 본문이 없음");
    };
    const result = await collect(libraryFakeSource(undefined, always), memoryStore().store, { region, now });
    expect(result.error).toContain("본문이 없음");
  });
});
