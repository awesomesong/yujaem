import { describe, expect, it } from "vitest";
import { decodeEntities } from "./text";

describe("HTML 문자 풀기", () => {
  it("출처가 HTML 문자를 여러 번 감싸 보내도 끝까지 푼다", () => {
    // 서울 공공서비스예약 원본 그대로(2026-12-13)
    expect(decodeEntities("12월 23일 영등포티톡 &amp;amp;#39;메리딸기 케이크 만들기&amp;amp;#39;")).toBe(
      "12월 23일 영등포티톡 '메리딸기 케이크 만들기'",
    );
  });
});
