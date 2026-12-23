// Codex 검토(review-codex-235634) P2: 첫 쪽이 만든 지역 목록은 다음 쪽 조건(s)에서도 그대로 읽혀야 한다
import { describe, expect, it } from "vitest";
import type { Sido } from "../regions";
import { decodeSearchState, encodeSearchState } from "./state";

// 검색어는 100글자까지라 2글자 이름을 띄어 쓰면 지역은 34개까지 나온다
const MANY: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  {
    code: "11",
    short: "서울",
    sigungu: Array.from({ length: 34 }, (_, i) => ({ code: `11${100 + i}`, name: `구${i}` })),
  },
];

describe("다음 쪽 조건의 지역 수", () => {
  it("검색어 100글자에 들어가는 지역 수(34개)도 그대로 오간다", () => {
    const regions = MANY[1].sigungu.map((g) => ({ sido: "11", sigungu: g.code }));
    const f = { categories: [], regions, terms: [], date: null };
    expect(decodeSearchState(encodeSearchState(f), MANY)).toEqual(f);
  });
  it("검색어로 만들 수 없는 수(51개)는 읽지 않는다", () => {
    const regions = Array.from({ length: 51 }, () => ({ sido: "11", sigungu: null }));
    expect(decodeSearchState(encodeSearchState({ categories: [], regions, terms: [], date: null }), MANY)).toBeNull();
  });
});
