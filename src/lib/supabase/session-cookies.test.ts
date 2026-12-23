import { describe, expect, it } from "vitest";
import { authStorageKey, isSessionCookie, sessionCookieNames } from "./session-cookies";

describe("authStorageKey", () => {
  it("SUPABASE_URL 호스트의 첫 마디로 세션 키를 만든다(supabase-js 기본값과 같은 식)", () => {
    expect(authStorageKey("https://abcdefgh.supabase.co")).toBe("sb-abcdefgh-auth-token");
    expect(authStorageKey("http://127.0.0.1:54321")).toBe("sb-127-auth-token");
  });
});

describe("sessionCookieNames", () => {
  const key = "sb-abc-auth-token";

  it("세션 토큰과 쪼개진 조각(.0 .1 …)만 고르고, code-verifier·다른 쿠키는 고르지 않는다", () => {
    const names = [
      key,
      `${key}.0`,
      `${key}.1`,
      `${key}.12`,
      `${key}-user`,
      `${key}-user.0`,
      `${key}-code-verifier`,
      `${key}-code-verifier.0`,
      `${key}-flow-abcdefgh12-code-verifier`,
      `${key}-flows-code-verifier`,
      "sb-other-auth-token",
      "sb-other-auth-token.0",
      `${key}.01`,
      `${key}.`,
      `${key}x`,
      "e2e_login",
      "yujaem_withdrawn",
    ];
    expect(sessionCookieNames(names, key)).toEqual([
      key,
      `${key}.0`,
      `${key}.1`,
      `${key}.12`,
      `${key}-user`,
      `${key}-user.0`,
    ]);
  });

  it("같은 이름은 한 번만, 세션 쿠키가 없으면 빈 목록", () => {
    expect(sessionCookieNames([`${key}.0`, `${key}.0`], key)).toEqual([`${key}.0`]);
    expect(sessionCookieNames([`${key}-code-verifier`, "e2e_login"], key)).toEqual([]);
  });

  it("code-verifier 쿠키는 어떤 꼴이든 세션 쿠키가 아니다", () => {
    for (const n of [
      `${key}-code-verifier`,
      `${key}-flow-abcdefgh12-code-verifier.0`,
      `${key}-flows-code-verifier.1`,
    ]) {
      expect(isSessionCookie(n, key)).toBe(false);
    }
  });
});
