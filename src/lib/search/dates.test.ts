import { describe, expect, it } from "vitest";
import { type DateCondition, dateLabel, resolveDate } from "./dates";

const c = (
  kind: DateCondition["kind"],
  month: number | null = null,
  day: number | null = null,
  year: number | null = null,
): DateCondition => ({ kind, year, month, day });
// 2026-12-21 월 · 12-25 금 · 12-26 토 · 12-27 일
describe("날짜 조건 풀기(한국 날짜, 주는 월요일 시작)", () => {
  it("오늘·내일", () => {
    expect(resolveDate(c("today"), "2026-12-21")).toEqual({ from: "2026-12-21", to: "2026-12-21" });
    expect(resolveDate(c("tomorrow"), "2026-12-31")).toEqual({ from: "2027-01-01", to: "2027-01-01" });
  });
  it("이번 주말: 평일이면 토~일, 토·일이면 오늘부터", () => {
    expect(resolveDate(c("this_weekend"), "2026-12-21")).toEqual({ from: "2026-12-26", to: "2026-12-27" });
    expect(resolveDate(c("this_weekend"), "2026-12-25")).toEqual({ from: "2026-12-26", to: "2026-12-27" });
    expect(resolveDate(c("this_weekend"), "2026-12-26")).toEqual({ from: "2026-12-26", to: "2026-12-27" });
    expect(resolveDate(c("this_weekend"), "2026-12-27")).toEqual({ from: "2026-12-27", to: "2026-12-27" });
  });
  it("다음 주말·이번 주·다음 주", () => {
    expect(resolveDate(c("next_weekend"), "2026-12-27")).toEqual({ from: "2027-01-02", to: "2027-01-03" });
    expect(resolveDate(c("this_week"), "2026-12-23")).toEqual({ from: "2026-12-23", to: "2026-12-27" });
    expect(resolveDate(c("next_week"), "2026-12-27")).toEqual({ from: "2026-12-28", to: "2027-01-03" });
  });
  it("이번 달은 오늘부터 말일(윤년 2월 포함)", () => {
    expect(resolveDate(c("this_month"), "2026-12-21")).toEqual({ from: "2026-12-21", to: "2026-12-31" });
    expect(resolveDate(c("this_month"), "2028-02-10")).toEqual({ from: "2028-02-10", to: "2028-02-29" });
  });
  it("해 없는 날짜는 오늘 이후 가장 가까운 그날(지났으면 내년)", () => {
    expect(resolveDate(c("date", 12, 25), "2026-12-21")).toEqual({ from: "2026-12-25", to: "2026-12-25" });
    expect(resolveDate(c("date", 1, 3), "2026-12-21")).toEqual({ from: "2027-01-03", to: "2027-01-03" });
    expect(resolveDate(c("date", 2, 29), "2026-12-21")).toEqual({ from: "2028-02-29", to: "2028-02-29" });
  });
  it("없는 날짜는 풀지 않는다", () => {
    expect(resolveDate(c("date", 2, 30), "2026-12-21")).toBeNull();
    expect(resolveDate(c("date", 2, 29, 2027), "2026-12-21")).toBeNull();
    expect(resolveDate(c("date", null, 5), "2026-12-21")).toBeNull();
  });
  it("딱지 이름", () => {
    expect(dateLabel(c("this_weekend"))).toBe("이번 주말");
    expect(dateLabel(c("date", 12, 25))).toBe("12월 25일");
  });
});
