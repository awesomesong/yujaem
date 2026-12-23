import { describe, expect, it } from "vitest";
import { asLoginFailure } from "./login-notices";

describe("asLoginFailure", () => {
  it("로그인 창을 다시 열 이유만 받는다", () => {
    expect(asLoginFailure("cancelled")).toBe("cancelled");
    expect(asLoginFailure("failed")).toBe("failed");
    expect(asLoginFailure("terms-changed")).toBeNull(); // 약관 바뀜은 주소가 아니라 signIn 결과로만 온다
    expect(asLoginFailure("done")).toBeNull();
    expect(asLoginFailure(null)).toBeNull();
  });
});
