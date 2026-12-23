import { describe, expect, it } from "vitest";
import { sidosOrNationwide } from "./regions";

describe("sidosOrNationwide", () => {
  it("불러오면 그 목록과 loaded: true", async () => {
    const list = [
      { code: "all", short: "전국", sigungu: [] },
      { code: "11", short: "서울", sigungu: [] },
    ];
    await expect(sidosOrNationwide(async () => list)).resolves.toEqual({ sidos: list, loaded: true });
  });

  it("못 불러오면 화면을 멈추지 않고 '전국' 한 줄과 loaded: false", async () => {
    await expect(
      sidosOrNationwide(async () => {
        throw new Error("db");
      }),
    ).resolves.toEqual({ sidos: [{ code: "all", short: "전국", sigungu: [] }], loaded: false });
  });
});
