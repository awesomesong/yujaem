import { describe, expect, it } from "vitest";
import type { FeedItem } from "./item";
import { parseSort, type SavedEntry, safeNext, splitSaved, withParam } from "./saved";

const entry = (id: string, endsOn: string | null, savedAt: string, gone = false): SavedEntry => ({
  item: {
    id,
    category: "exhibition",
    title: id,
    imageUrl: null,
    startsOn: "2026-12-01",
    endsOn,
    place: "",
    tags: [],
  } as FeedItem,
  savedAt,
  gone,
});

const TODAY = "2026-12-08";
const entries = [
  entry("상시", null, "2026-12-05T00:00:00Z"),
  entry("늦게끝", "2026-12-30", "2026-12-04T00:00:00Z"),
  entry("곧끝", "2026-12-10", "2026-12-01T00:00:00Z"),
  entry("오늘끝", TODAY, "2026-12-03T00:00:00Z"),
  entry("어제끝", "2026-12-07", "2026-12-06T00:00:00Z"),
  entry("사라짐", "2026-12-31", "2026-12-02T00:00:00Z", true),
];
const ids = (items: FeedItem[]) => items.map((i) => i.id);

describe("저장함 나누기·정렬", () => {
  it("종료 임박순: 끝나는 날 가까운 순, 상시는 맨 뒤, 오늘 끝나는 항목은 진행 중", () => {
    const { ongoing } = splitSaved(entries, TODAY, "ending");
    expect(ids(ongoing)).toEqual(["오늘끝", "곧끝", "늦게끝", "상시"]);
  });

  it("최근 저장순", () => {
    expect(ids(splitSaved(entries, TODAY, "recent").ongoing)).toEqual(["상시", "늦게끝", "오늘끝", "곧끝"]);
  });

  it("어제 끝난 항목과 출처에서 사라진 항목은 끝난 구역(최근 저장순)", () => {
    expect(ids(splitSaved(entries, TODAY, "ending").ended)).toEqual(["어제끝", "사라짐"]);
  });

  it("정렬 값은 recent만 받고 나머지는 종료 임박순", () => {
    expect(parseSort("recent")).toBe("recent");
    expect(parseSort("x")).toBe("ending");
    expect(parseSort(undefined)).toBe("ending");
  });
});

describe("로그인 뒤 돌아갈 주소", () => {
  it("우리 사이트 안 경로만 받는다", () => {
    expect(safeNext("/saved")).toBe("/saved");
    expect(safeNext("/?region=11")).toBe("/?region=11");
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "", null, 3]) {
      expect(safeNext(bad)).toBe("/");
    }
  });

  it("쿼리를 붙이거나 바꾼다", () => {
    expect(withParam("/?region=11", "saved", "1")).toBe("/?region=11&saved=1");
    expect(withParam("/saved", "login", "failed")).toBe("/saved?login=failed");
  });
});
