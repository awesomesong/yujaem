import { describe, expect, it } from "vitest";
import { accountInfo } from "./account-info";

// 내 계정에 보일 이름·이메일(DESIGN.md AccountMenu). 카카오·구글이 준 값이라 없거나 모양이 다를 수 있다
describe("accountInfo", () => {
  it("이름과 이메일을 그대로 쓴다", () => {
    expect(accountInfo({ email: "a@example.com", user_metadata: { name: "김유잼" } })).toEqual({
      name: "김유잼",
      email: "a@example.com",
    });
  });

  it("name이 없거나 비었으면 full_name을 쓴다", () => {
    expect(accountInfo({ user_metadata: { full_name: "김유잼" } }).name).toBe("김유잼");
    expect(accountInfo({ user_metadata: { name: "  ", full_name: " 김유잼 " } }).name).toBe("김유잼");
  });

  it("글자가 아니거나 비어 있으면 null", () => {
    expect(accountInfo({ email: "", user_metadata: { name: { first: "유잼" }, full_name: 7 } })).toEqual({
      name: null,
      email: null,
    });
    expect(accountInfo({})).toEqual({ name: null, email: null });
    expect(accountInfo({ email: ["a@example.com"], user_metadata: null })).toEqual({ name: null, email: null });
  });
});
