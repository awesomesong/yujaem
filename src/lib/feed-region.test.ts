import { describe, expect, it } from "vitest";
import { regionFilter } from "./feed";
import { NATIONWIDE } from "./regions";

describe("피드 지역 조건", () => {
  it("전국이면 조건 없음", () => {
    expect(regionFilter(NATIONWIDE)).toBeNull();
  });
  it("시·도 전체는 그 시·도 항목과 온라인 항목", () => {
    expect(regionFilter({ sido: "11", sigungu: null })).toBe("sido_code.eq.11,is_online.is.true");
  });
  it("시·군·구는 그 시·군·구 항목과 온라인 항목", () => {
    expect(regionFilter({ sido: "11", sigungu: "11440" })).toBe("sigungu_code.eq.11440,is_online.is.true");
  });
});
