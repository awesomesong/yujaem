import { describe, expect, it } from "vitest";
import { hasHiddenCost } from "./free-rules";
import { normalizeSeoulCulture, seoulCategory, seoulCultureSource } from "./sources/seoul-culture";
import { seoulCultureFakeRows } from "./sources/seoul-culture.fake";
import { type ItemDraft, isRejected, type RegionLookup } from "./types";

const TODAY = "2026-12-07";
const region: RegionLookup = (_sido, gu) =>
  ({ 마포구: { sidoCode: "11", sigunguCode: "11440" }, 종로구: { sidoCode: "11", sigunguCode: "11110" } })[gu] ?? null;
const ctx = { today: TODAY, region };
const rows = seoulCultureFakeRows(TODAY);
const byTitle = (title: string) => {
  const row = rows.find((r) => r.TITLE === title);
  if (!row) throw new Error(title);
  return normalizeSeoulCulture(row, ctx);
};

describe("서울 문화행사 고르기", () => {
  it("무료 전시는 항목이 된다", () => {
    const item = byTitle("가짜 무료 전시 01") as ItemDraft;
    expect(isRejected(item)).toBe(false);
    expect(item).toMatchObject({
      category: "exhibition",
      sidoCode: "11",
      sigunguCode: "11440",
      startsOn: "2026-12-04",
      endsOn: "2026-12-17",
      listedOn: TODAY,
      freeBasis: "IS_FREE=무료",
      originalSite: "서울문화포털",
      sourceItemId: "900000",
      conditions: [],
      timeText: "10:00~18:00",
      targetText: "누구나",
    });
    expect(item.originalUrl).toContain("cultcode=900000");
    expect(item.imageLicense).toBe("공공누리 제1유형");
  });

  it("사진이 없으면 이미지 칸이 비어 글자 표지가 된다", () => {
    const item = byTitle("가짜 무료 전시 02") as ItemDraft;
    expect(item.imageUrl).toBeNull();
    expect(item.imageLicense).toBeNull();
  });

  it.each([
    ["가짜 유료 공연", "유료"],
    ["가짜 끝난 전시", "끝남"],
    ["가짜 기타 행사", "분야 모름"],
    ["가짜 재료비 체험", "재료비"],
    ["가짜 지역 모름 전시", "지역 모름"],
  ])("%s → %s로 거른다", (title, reason) => {
    expect(byTitle(title)).toEqual({ rejected: reason });
  });

  it("오늘 끝나는 행사는 남긴다", () => {
    const row = { ...rows[0], END_DATE: `${TODAY} 00:00:00.0` };
    expect(isRejected(normalizeSeoulCulture(row, ctx))).toBe(false);
  });

  it("칸이 빠진 응답 한 건은 응답 모양으로 거른다", () => {
    expect(normalizeSeoulCulture({ TITLE: "제목만" }, ctx)).toEqual({ rejected: "응답 모양" });
  });

  it("분류 대응: 공연류는 전시·공연, 교육/체험은 무료 교육, 축제는 여행·나들이, 영화는 영화, 기타는 없음", () => {
    for (const c of ["전시/미술", "클래식", "콘서트", "국악", "무용", "연극", "뮤지컬/오페라", "독주/독창회"]) {
      expect(seoulCategory(c)).toBe("exhibition");
    }
    expect(seoulCategory("교육/체험")).toBe("education");
    expect(seoulCategory("축제-시민화합")).toBe("travel");
    expect(seoulCategory("영화")).toBe("movie");
    expect(seoulCategory("기타")).toBeNull();
    expect(seoulCategory("")).toBeNull();
  });
});

describe("재료비 규칙", () => {
  it("재료비·자부담·보증금 문구가 있으면 걸린다", () => {
    expect(hasHiddenCost("무료(재료비 5,000원)")).toBe(true);
    expect(hasHiddenCost(null, "도자기 체험 (자부담 있음)")).toBe(true);
    expect(hasHiddenCost("대여 보증금 1만원")).toBe(true);
  });
  it("없다고 밝힌 말과 빈 칸은 통과한다", () => {
    expect(hasHiddenCost("무료, 재료비 없음")).toBe(false);
    expect(hasHiddenCost("재료 제공")).toBe(false);
    expect(hasHiddenCost("", null, undefined)).toBe(false);
  });
});

describe("서울 문화행사 가져오기", () => {
  const page = (n: number, total: number) => ({
    culturalEventInfo: { list_total_count: total, RESULT: { CODE: "INFO-000", MESSAGE: "" }, row: Array(n).fill({}) },
  });

  it("전체 건수까지 1000건씩 받는다", async () => {
    const urls: string[] = [];
    const source = seoulCultureSource("KEY", async (url) => {
      urls.push(url);
      return page(urls.length < 3 ? 1000 : 500, 2500);
    });
    let n = 0;
    for await (const p of source.fetchPages()) n += p.length;
    expect(n).toBe(2500);
    expect(urls.map((u) => u.split("/culturalEventInfo/")[1])).toEqual(["1/1000/", "1001/2000/", "2001/3000/"]);
  });

  it("응답 모양이 다르면 던진다", async () => {
    const source = seoulCultureSource("KEY", async () => ({ RESULT: { CODE: "INFO-200" } }));
    await expect(async () => {
      for await (const _ of source.fetchPages()) {
        // 받기만
      }
    }).rejects.toThrow();
  });
});
