import { describe, expect, it } from "vitest";
import { itemMetadata } from "./item-metadata";
import { SITE_OG_IMAGE } from "./site";

const base = { title: "필로우맨", startsOn: "2026-12-26", endsOn: "2026-12-27", place: "중구 남산예술센터 드라마센터" };

describe("상세 공유 정보", () => {
  it("사진이 있으면 그 사진, 설명은 분야·날짜·장소", () => {
    const m = itemMetadata("a", { ...base, category: "exhibition", imageUrl: "https://img.example/a.jpg" });
    expect(m.openGraph?.images).toEqual(["https://img.example/a.jpg"]);
    expect(m.description).toMatch(/^전시·공연 · .+ · 중구 남산예술센터 드라마센터$/);
    expect(m.alternates?.canonical).toBe("/items/a");
    // 탭 제목은 layout 틀이 '· 유잼'을 붙이고, 공유 제목은 직접 붙인다
    expect(m.title).toBe("필로우맨");
    expect(m.openGraph?.title).toBe("필로우맨 · 유잼");
  });
  it("사진이 없으면 사이트 공유 사진으로 돌아간다", () => {
    const m = itemMetadata("b", { ...base, category: "exhibition", imageUrl: null });
    expect(m.openGraph?.images).toEqual([SITE_OG_IMAGE]);
  });
  it("책은 날짜 대신 저자·출판사", () => {
    const m = itemMetadata("c", {
      ...base,
      category: "book",
      imageUrl: null,
      endsOn: null,
      place: "공릉행복도서관 소장",
      creatorText: "재레드 다이아몬드 · 김영사",
    });
    expect(m.description).toBe("책 · 재레드 다이아몬드 · 김영사 · 공릉행복도서관 소장");
  });
});
