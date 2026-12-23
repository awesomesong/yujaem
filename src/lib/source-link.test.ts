import { describe, expect, it } from "vitest";
import { LIFELONG_LEARNING_ID } from "./collect/sources/lifelong-learning";
import { PUBLIC_EVENTS_ID } from "./collect/sources/public-events";
import { contactLine, linksToOriginal } from "./source-link";

describe("원문 버튼", () => {
  it("공연행사·평생학습은 원문 대표 제목이 맞을 때만 버튼", () => {
    for (const id of [PUBLIC_EVENTS_ID, LIFELONG_LEARNING_ID]) {
      expect(linksToOriginal(id, true)).toBe(true);
      expect(linksToOriginal(id, false)).toBe(false);
    }
  });

  it("다른 출처는 주소가 첫 화면이어도 버튼", () => {
    for (const id of ["tour-festival", "culture-info", "seoul-culture", "gov24", "library"]) {
      expect(linksToOriginal(id, false)).toBe(true);
    }
  });

  it("버튼 대신 보이는 글", () => {
    expect(contactLine("국립국악원")).toBe("신청·문의: 국립국악원");
  });
});
