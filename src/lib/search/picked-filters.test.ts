import { expect, it } from "vitest";
import { feedHref } from "../feed-href";
import { NATIONWIDE } from "../regions";
import { planSearch } from "./plan";
import { parseDrop, prepareSearch, withPickedCategory, withPickedRegion } from "./resolve";

const seoul = { sido: "11", sigungu: null };
const args = {
  q: "부산 전시",
  category: null,
  region: seoul,
  urlRegion: seoul,
  sidos: [
    { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
    { code: "26", short: "부산", sigungu: [] },
  ],
  today: "2026-12-31",
  deps: { ai: null, cache: null },
};

it("지역과 분야를 차례로 바꾸면 원문을 유지하고 두 선택을 복원하며 추천을 숨긴다", async () => {
  const drop = withPickedRegion(["region:26"]);
  expect(drop).toEqual(["region"]);
  const plan = await planSearch({ ...args, drop });
  expect(plan.search.regions).toEqual([seoul]);
  expect(plan.search.categories).toEqual(["exhibition"]);
  expect(plan.suggestions.mode).toBe("none");
  const href = feedHref({ ...args, category: "book", drop: withPickedCategory(drop) });
  const params = new URL(href, "https://example.org").searchParams;
  expect(params.get("q")).toBe(args.q);
  expect(params.get("drop")).toBe("region,category");
  const both = await planSearch({ ...args, category: "book", drop: parseDrop(params.get("drop"), seoul) });
  expect(both.search.regions).toEqual([seoul]);
  expect(both.search.categories).toEqual(["book"]);
});

it("머리줄에서 해석한 단어 검색 결과를 재사용하고 같은 지역·분야 딱지를 숨긴다", async () => {
  const prepared = prepareSearch({ ...args, drop: [] });
  const plan = await planSearch({ ...prepared, deps: args.deps });
  expect(plan.search).toBe(prepared.code);
  expect(plan.visibleConditions).toEqual([]);
  expect(plan.empty.widen?.href).toContain("drop=region");
});

it("여러 지역과 분야 중 하나씩 뺀 뒤에도 마지막 딱지는 각각 남긴다", async () => {
  const plan = await planSearch({ ...args, q: "서울 부산 전시 책", drop: ["region:26", "category:book"] });
  expect(plan.visibleConditions.map((c) => c.drop)).toEqual(["region:11", "category:exhibition"]);
});

it("문장 해석으로 지역이 더 좁아지면 머리줄과 다른 지역 딱지만 표시한다", async () => {
  const prepared = prepareSearch({ ...args, q: "이번 주말 서울 홍대 전시", drop: [] });
  const plan = await planSearch({
    ...prepared,
    deps: {
      cache: null,
      ai: async () => ({
        ok: true,
        value: {
          conditions: { category: null, sido_code: "11", sigungu_code: "11440", date: null, keywords: [] },
          suggestions: [],
        },
      }),
    },
  });
  expect(plan.search.regions).toEqual([{ sido: "11", sigungu: "11440" }]);
  expect(plan.visibleConditions.map((c) => c.drop)).toEqual(["region"]);
});

it("직접 선택은 같은 종류의 이전 조건만 정리한다", () => {
  const drop = parseDrop("picked,category:book,date,kw:공원", seoul);
  expect(withPickedRegion(drop)).toEqual(["date", "category:book", "kw:공원", "region"]);
  expect(withPickedCategory(drop)).toEqual(["date", "kw:공원", "picked", "category"]);
});

it("전국 보기와 주소에 선택 지역이 없는 지역 제거는 이전 지역을 되살리지 않는다", async () => {
  const plan = await planSearch({ ...args, drop: [] });
  expect(plan.search.regions).toEqual([{ sido: "26", sigungu: null }]);
  expect(plan.empty.widen?.href).toContain("region=all");
  for (const urlRegion of [null, NATIONWIDE]) {
    const next = await planSearch({ ...args, urlRegion, drop: ["region"] });
    expect(next.search.regions).toEqual([NATIONWIDE]);
    expect(next.suggestions.mode).toBe("none");
  }
});
