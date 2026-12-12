// 로그인 쿠키 속성: 브라우저 Supabase 클라이언트가 없으니 화면 스크립트가 읽지 못하게 한다
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionCookieOptions } from "./cookie-options";

afterEach(() => vi.unstubAllEnvs());

describe("sessionCookieOptions", () => {
  it("HttpOnly, SameSite=Lax", () => {
    expect(sessionCookieOptions()).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("운영에서는 Secure", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(sessionCookieOptions().secure).toBe(true);
  });

  it("로컬 http 개발에서는 Secure 없음(쿠키가 저장되도록)", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(sessionCookieOptions().secure).toBe(false);
  });
});
