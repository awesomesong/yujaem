import { describe, expect, it } from "vitest";
import { canGoBackInApp } from "./go-back";

const origin = "https://yujaem.com";

describe("canGoBackInApp", () => {
  it("Navigation API가 있으면 그 판단을 따른다(referrer는 보지 않음)", () => {
    expect(canGoBackInApp({ canGoBack: true, referrer: "", origin, historyLength: 2 })).toBe(true);
    expect(canGoBackInApp({ canGoBack: false, referrer: `${origin}/`, origin, historyLength: 5 })).toBe(false);
  });

  it("없는 브라우저는 처음 들어온 곳이 같은 사이트이고 기록이 있으면 뒤로", () => {
    expect(canGoBackInApp({ referrer: `${origin}/items/1`, origin, historyLength: 2 })).toBe(true);
    expect(canGoBackInApp({ referrer: `${origin}/items/1`, origin, historyLength: 1 })).toBe(false);
    expect(canGoBackInApp({ referrer: "", origin, historyLength: 3 })).toBe(false);
  });

  it("이름만 비슷한 다른 사이트는 같은 사이트로 보지 않는다", () => {
    expect(canGoBackInApp({ referrer: "https://yujaem.com.evil.org/", origin, historyLength: 3 })).toBe(false);
    expect(canGoBackInApp({ referrer: "https://yujaem.com:8443/", origin, historyLength: 3 })).toBe(false);
    expect(canGoBackInApp({ referrer: "not a url", origin, historyLength: 3 })).toBe(false);
  });
});
