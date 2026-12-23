// 지역을 여럿 쓴 검색의 책 소장 줄(card-copy.md 책): 검색한 지역 중 그 책이 있는 지역을 모두 보인다
import { beforeEach, describe, expect, it, vi } from "vitest";
import { holdingLineByRegion } from "./feed";
import { withSearchHoldingLines } from "./feed-db";
import type { FeedItem } from "./item";
import type { Region, Sido } from "./regions";

type Lib = { name: string; homepage: string; sido: string; sigungu: string; books: string[] };
const lib = (name: string, sigungu: string, books: string[]): Lib => ({
  name,
  homepage: `https://${name}.example`,
  sido: sigungu.slice(0, 2),
  sigungu,
  books,
});
// 순위 순
const LIBS = [
  lib("대구1관", "27110", ["부산대구책", "대구책"]),
  lib("서울1관", "11110", ["모두책", "서울책"]),
  lib("부산1관", "26110", ["모두책", "부산대구책"]),
  lib("서울2관", "11440", ["모두책"]),
];
const calls = vi.hoisted(() => [] as string[]);

// DB 대신: book_holding_summary처럼 그 지역에 없으면 전국으로 바꿔 준다(20261221000000_original_check.sql)
vi.mock("./supabase/clients", () => ({
  publicDb: () => ({
    rpc: async (_: string, a: { p_item_ids: string[]; p_sido?: string; p_sigungu?: string }) => {
      calls.push("summary");
      const data = a.p_item_ids.flatMap((id) => {
        const all = LIBS.filter((l) => l.books.includes(id));
        const here = all.filter((l) => (a.p_sigungu ? l.sigungu === a.p_sigungu : !a.p_sido || l.sido === a.p_sido));
        const used = here.length > 0 ? here : all;
        return used.length > 0
          ? [{ item_id: id, name: used[0].name, homepage: used[0].homepage, total: used.length }]
          : [];
      });
      return { data, error: null };
    },
    from: () => ({
      select: () => ({
        eq: (column: string, code: string) => ({
          in: async (_: string, names: string[]) => {
            calls.push("libraries");
            const key = column === "sigungu_code" ? "sigungu" : "sido";
            return { data: LIBS.filter((l) => l[key] === code && names.includes(l.name)), error: null };
          },
        }),
      }),
    }),
  }),
}));

vi.mock("./supabase/server", () => ({ userDb: vi.fn() }));

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
  { code: "26", short: "부산", sigungu: [] },
];
const SEOUL: Region = { sido: "11", sigungu: null };
const MAPO: Region = { sido: "11", sigungu: "11440" };
const BUSAN: Region = { sido: "26", sigungu: null };
const item = (id: string, category = "book") => ({ id, category, place: "원래 장소" }) as FeedItem;
const lines = async (ids: string[], regions: Region[]) =>
  (
    await withSearchHoldingLines(
      ids.map((id) => item(id)),
      regions,
      SIDOS,
    )
  ).map((i) => i.place);

beforeEach(() => {
  calls.length = 0;
});

describe("여러 지역 소장 줄 글", () => {
  it("두 지역이면 지역마다 몇 곳인지, 한 지역이면 지금처럼 도서관 이름", () => {
    const seoul = { region: "서울", name: "서울1관", total: 3 };
    const busan = { region: "부산", name: "부산1관", total: 2 };
    expect(holdingLineByRegion([seoul, busan])).toBe("서울 3곳 · 부산 2곳 소장");
    expect(holdingLineByRegion([busan])).toBe("부산1관 외 1곳 소장");
  });
});

describe("검색 결과의 책 소장 줄", () => {
  it("두 지역에 다 있으면 검색어 순서로 둘 다", async () => {
    expect(await lines(["모두책"], [SEOUL, BUSAN])).toEqual(["서울 2곳 · 부산 1곳 소장"]);
    expect(await lines(["모두책"], [BUSAN, MAPO])).toEqual(["부산 1곳 · 마포구 1곳 소장"]);
  });
  it("뒤 지역에만 있으면 다른 지역(대구)이 아니라 그 지역 도서관", async () => {
    expect(await lines(["부산대구책", "서울책"], [SEOUL, BUSAN])).toEqual(["부산1관 소장", "서울1관 소장"]);
  });
  it("검색한 지역 어디에도 없으면 지금처럼 전국 기준", async () => {
    expect(await lines(["대구책"], [SEOUL, BUSAN])).toEqual(["대구1관 소장"]);
  });
  it("지역이 하나면 지금과 같고 DB도 한 번만 부른다", async () => {
    expect(await lines(["모두책"], [SEOUL])).toEqual(["서울1관 외 1곳 소장"]);
    expect(calls).toEqual(["summary"]);
  });
  it("책이 없으면 그대로 두고 DB를 부르지 않는다", async () => {
    const items = [item("모두책", "exhibition")];
    expect(await withSearchHoldingLines(items, [SEOUL, BUSAN], SIDOS)).toEqual(items);
    expect(calls).toEqual([]);
  });
});
