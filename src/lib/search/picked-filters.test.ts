import { expect, it } from "vitest";
import { feedHref } from "../feed-href";
import { NATIONWIDE } from "../regions";
import { planSearch } from "./plan";
import { parseDrop, withPickedCategory, withPickedRegion } from "./resolve";

const seoul = { sido: "11", sigungu: null };
const args = {
  q: "부산 전시",
  category: null,
  region: seoul,
  urlRegion: seoul,
  sidos: [
    { code: "11", short: "서울", sigungu: [] },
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
