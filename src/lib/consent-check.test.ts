import { describe, expect, it } from "vitest";
import { consentCheck } from "./consent-check";

describe("consentCheck", () => {
  it("로그인 창이 보여 준 약관 판이 지금 판과 같으면 시작한다", () => {
    expect(consentCheck("2026-12-25", "2026-12-25")).toBe("ok");
  });

  it("동의가 없거나 지금 판을 모르면 로그인하지 못한다", () => {
    expect(consentCheck(null, "2026-12-25")).toBe("failed");
    expect(consentCheck("", "2026-12-25")).toBe("failed");
    expect(consentCheck("2026-12-25", "")).toBe("failed");
  });

  it("창을 연 뒤 약관이 바뀌었으면 보지 않은 판에 동의한 것으로 적지 않는다", () => {
    expect(consentCheck("2026-12-25", "2027-03-01")).toBe("terms-changed");
  });
});
