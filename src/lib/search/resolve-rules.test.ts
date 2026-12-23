// 검색 조건 정하기를 정리해도 바뀌면 안 되는 규칙(Codex 구조 검토 reviewer-201359): 기본값·딱지·뺄 이름, 검색어 해석은 한 번
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NATIONWIDE, parseRegion, type Region, type Sido } from "../regions";
import type { SearchAi } from "./ai/types";
import { memoryCache } from "./cache";
import { type Droppable, parseDrop, resolveSearch, resolveSearchFull } from "./resolve";
import { understand } from "./understand";

vi.mock("./understand", async (load) => {
  const real = await load<typeof import("./understand")>();
  return { ...real, understand: vi.fn(real.understand) };
});

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
  { code: "26", short: "부산", sigungu: [] },
  { code: "27", short: "대구", sigungu: [] },
];
const BUSAN: Region = { sido: "26", sigungu: null };
const base = { category: "book", region: BUSAN, sidos: SIDOS } as const;
const r = (q: string, drop: Droppable[] = []) => resolveSearch({ ...base, q, drop });
const drops = (q: string, drop: Droppable[] = []) => r(q, drop).conditions.map((c) => c.drop);

describe("지역·분야의 기본값과 딱지", () => {
  it("검색어에 이름이 없으면 고른 지역·분야, 딱지 없음", () => {
    const s = r("사진전");
    expect([s.regions, s.categories, s.conditions]).toEqual([[BUSAN], ["book"], []]);
  });
  it("검색어에 이름이 없어도 'region'·'category'를 뺐으면 전국·모든 분야, 딱지 없음", () => {
    const s = r("사진전", ["region", "category"]);
    expect([s.regions, s.categories, s.conditions]).toEqual([[NATIONWIDE], [], []]);
  });
  it("이름을 하나씩 다 빼면 고른 지역·분야로 돌아가지 않고 전국·모든 분야", () => {
    expect(r("서울 대구", ["region:11", "region:27"]).regions).toEqual([NATIONWIDE]);
    expect(r("취업 교육", ["category:job", "category:education"]).categories).toEqual([]);
  });
  it("여럿 중 하나를 빼도 남은 딱지의 뺄 이름은 그대로", () => {
    expect(drops("서울 대구", ["region:11"])).toEqual(["region:27"]);
    expect(drops("취업 교육", ["category:job"])).toEqual(["category:education"]);
  });
});

describe("지역 코드 모양", () => {
  it("drop은 모양만 본다: 2자리·5자리만 받고 'region:all'은 무시, 목록에 없는 코드도 모양이 맞으면 받는다", () => {
    expect(parseDrop("region:11,region:11440,region:99")).toEqual(["region:11", "region:11440", "region:99"]);
    expect(parseDrop("region:all,region:1,region:111,region:111111,region:")).toEqual([]);
  });
  it("지역 읽기는 목록까지 본다: 'all'은 전국, 목록에 없으면 null", () => {
    expect(parseRegion("all", SIDOS)).toEqual(NATIONWIDE);
    expect(parseRegion("99", SIDOS)).toBeNull();
  });
  it("뺀 조건은 정해진 순서로, 겹치지 않게", () => {
    expect(parseDrop("kw:책,region:11,region:11,date")).toEqual(["date", "region:11", "kw:책"]);
  });
});

describe("검색어 해석은 한 번만", () => {
  beforeEach(() => {
    vi.mocked(understand).mockClear();
  });
  const full = (q: string, ai: SearchAi | null) =>
    resolveSearchFull({ ...base, q, drop: [], today: "2026-12-21", deps: { ai, cache: memoryCache() } });

  it("단어 검색: AI를 부르지 않고 한 번 해석해 resolveSearch와 같은 결과", async () => {
    const ai = vi.fn<SearchAi>();
    const s = await full("서울 영화", ai);
    expect(understand).toHaveBeenCalledTimes(1);
    expect(ai).not.toHaveBeenCalled();
    expect(s).toEqual(r("서울 영화"));
  });
  it("AI가 실패한 문장 검색: 한 번 해석해 resolveSearch와 같은 결과", async () => {
    const q = "오늘 서울 대구 사진전";
    const s = await full(q, async () => ({ ok: false, reason: "timeout" }));
    expect(understand).toHaveBeenCalledTimes(1);
    expect(s).toEqual(r(q));
  });
});
