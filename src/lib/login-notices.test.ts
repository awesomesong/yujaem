import { describe, expect, it } from "vitest";
import { loginNotices, loginReturnPath } from "./login-notices";

// 로그인 뒤 알림: '로그인했어요' 먼저, 로그인 전에 누른 하트가 저장됐으면 이어서 '저장했어요' (04-spec.md 수용 조건 5)
describe("loginReturnPath", () => {
  it("로그인만 했으면 돌아갈 주소에 login=done을 붙인다", () => {
    expect(loginReturnPath("/", false)).toBe("/?login=done");
  });

  it("하트도 저장됐으면 saved=1을 같이 붙인다", () => {
    expect(loginReturnPath("/?region=11", true)).toBe("/?region=11&login=done&saved=1");
  });

  it("사이트 밖 주소는 / 로 바꾼 뒤 붙인다", () => {
    expect(loginReturnPath("//evil.example", false)).toBe("/?login=done");
  });
});

describe("loginNotices", () => {
  const notices = (query: string) => loginNotices(new URLSearchParams(query));

  it("login=done이면 로그인 알림 하나", () => {
    expect(notices("login=done")).toEqual(["login"]);
  });

  it("login=done&saved=1이면 로그인 알림 다음 저장 알림", () => {
    expect(notices("saved=1&login=done")).toEqual(["login", "saved"]);
  });

  it("saved=1만 있으면 저장 알림 하나", () => {
    expect(notices("saved=1")).toEqual(["saved"]);
  });

  it("로그인 실패나 모르는 값이면 알림 없음", () => {
    expect(notices("login=failed")).toEqual([]);
    expect(notices("login=yes&saved=2")).toEqual([]);
    expect(notices("")).toEqual([]);
  });
});
