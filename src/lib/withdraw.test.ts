import { describe, expect, it, vi } from "vitest";
import { KAKAO_UNLINK_URL, kakaoUnlink } from "./kakao-unlink";
import { isAuthOutage, kakaoIdOf, UNLINK_FAILED_ALERT, withdrawAccount } from "./withdraw";

const deps = () => ({
  unlink: vi.fn(async () => {}),
  deleteUser: vi.fn(async () => {}),
  alert: vi.fn(async () => {}),
});

describe("withdrawAccount", () => {
  it("카카오 회원은 연결을 끊고 계정을 지운다", async () => {
    const d = deps();
    await expect(withdrawAccount({ id: "u1", kakaoId: "123" }, d)).resolves.toEqual({ unlinkFailed: false });
    expect(d.unlink).toHaveBeenCalledWith("123");
    expect(d.deleteUser).toHaveBeenCalledWith("u1");
    expect(d.alert).not.toHaveBeenCalled();
  });

  it("카카오 연결 끊기가 실패해도 탈퇴하고, 회원번호 없이 건수만 알린다", async () => {
    const d = { ...deps(), unlink: vi.fn(async () => Promise.reject(new Error("401"))) };
    await expect(withdrawAccount({ id: "u1", kakaoId: "123" }, d)).resolves.toEqual({ unlinkFailed: true });
    expect(d.deleteUser).toHaveBeenCalledWith("u1");
    expect(d.alert).toHaveBeenCalledWith(UNLINK_FAILED_ALERT);
    expect(UNLINK_FAILED_ALERT).not.toContain("123");
  });

  it("알림까지 실패해도 탈퇴는 끝난다", async () => {
    const d = {
      ...deps(),
      unlink: vi.fn(async () => Promise.reject(new Error("401"))),
      alert: vi.fn(async () => Promise.reject(new Error("slack"))),
    };
    await expect(withdrawAccount({ id: "u1", kakaoId: "123" }, d)).resolves.toEqual({ unlinkFailed: true });
  });

  it("구글 회원은 카카오를 부르지 않는다", async () => {
    const d = deps();
    await withdrawAccount({ id: "u2", kakaoId: null }, d);
    expect(d.unlink).not.toHaveBeenCalled();
    expect(d.deleteUser).toHaveBeenCalledWith("u2");
  });

  it("카카오로 연결돼 있는데 회원번호를 못 찾으면 연결 끊기 실패로 알리고 탈퇴한다", async () => {
    const d = deps();
    await expect(withdrawAccount({ id: "u4", kakaoId: null, kakaoLinked: true }, d)).resolves.toEqual({
      unlinkFailed: true,
    });
    expect(d.unlink).not.toHaveBeenCalled();
    expect(d.deleteUser).toHaveBeenCalledWith("u4");
    expect(d.alert).toHaveBeenCalledWith(UNLINK_FAILED_ALERT);
  });

  it("계정 삭제가 실패하면 throw한다", async () => {
    const d = { ...deps(), deleteUser: vi.fn(async () => Promise.reject(new Error("db"))) };
    await expect(withdrawAccount({ id: "u3", kakaoId: null }, d)).rejects.toThrow("db");
  });

  it("계정을 먼저 지우고 카카오 연결을 끊는다: 삭제가 실패하면 카카오는 건드리지 않는다", async () => {
    const order: string[] = [];
    const d = {
      ...deps(),
      deleteUser: vi.fn(async () => {
        order.push("delete");
      }),
      unlink: vi.fn(async () => {
        order.push("unlink");
      }),
    };
    await withdrawAccount({ id: "u5", kakaoId: "123" }, d);
    expect(order).toEqual(["delete", "unlink"]);

    const failing = { ...deps(), deleteUser: vi.fn(async () => Promise.reject(new Error("db"))) };
    await expect(withdrawAccount({ id: "u5", kakaoId: "123" }, failing)).rejects.toThrow("db");
    expect(failing.unlink).not.toHaveBeenCalled();
    expect(failing.alert).not.toHaveBeenCalled();
  });

  it("계정을 지운 바로 다음에 로그아웃하고, 카카오·알림은 그 뒤에 한다(기다리는 사이 다른 탭의 새 로그인을 지우지 않게)", async () => {
    const order: string[] = [];
    const d = {
      ...deps(),
      deleteUser: vi.fn(async () => {
        order.push("delete");
      }),
      afterDelete: vi.fn(async () => {
        order.push("signOut");
      }),
      unlink: vi.fn(async () => {
        order.push("unlink");
        throw new Error("401");
      }),
      alert: vi.fn(async () => {
        order.push("alert");
      }),
    };
    await withdrawAccount({ id: "u6", kakaoId: "123" }, d);
    expect(order).toEqual(["delete", "signOut", "unlink", "alert"]);

    const failing = {
      ...deps(),
      afterDelete: vi.fn(async () => {}),
      deleteUser: vi.fn(async () => Promise.reject(new Error("db"))),
    };
    await expect(withdrawAccount({ id: "u6", kakaoId: "123" }, failing)).rejects.toThrow("db");
    expect(failing.afterDelete).not.toHaveBeenCalled();
  });
});

describe("kakaoIdOf", () => {
  it("카카오 연결 정보의 회원번호", () => {
    expect(
      kakaoIdOf([{ provider: "google" }, { provider: "kakao", id: "x", identity_data: { provider_id: "987" } }]),
    ).toBe("987");
    expect(kakaoIdOf([{ provider: "kakao", id: "555", identity_data: {} }])).toBe("555");
    expect(kakaoIdOf([{ provider: "email", id: "a" }])).toBeNull();
  });
});

describe("kakaoUnlink", () => {
  it("어드민 키와 회원번호로 연결 해제를 부른다", async () => {
    const fetcher = vi.fn(async () => new Response("{}", { status: 200 }));
    await kakaoUnlink("KEY", fetcher as unknown as typeof fetch)("123");
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(KAKAO_UNLINK_URL);
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("KakaoAK KEY");
    expect(String(init.body)).toBe("target_id_type=user_id&target_id=123");
  });

  it("실패하면 키와 회원번호 없이 throw한다", async () => {
    const fetcher = vi.fn(async () => new Response("no", { status: 401 }));
    const err = await kakaoUnlink("KEY", fetcher as unknown as typeof fetch)("123").catch((e: Error) => e);
    expect(String(err)).toContain("401");
    expect(String(err)).not.toContain("KEY");
    expect(String(err)).not.toContain("123");
  });
});

describe("isAuthOutage", () => {
  it("네트워크 실패와 5xx는 일시 오류", () => {
    expect(isAuthOutage({ name: "AuthRetryableFetchError", status: 0 })).toBe(true);
    expect(isAuthOutage({ name: "AuthApiError", status: 503 })).toBe(true);
  });

  it("요청이 너무 많다(429)는 잠깐의 오류", () => {
    expect(isAuthOutage({ name: "AuthApiError", status: 429 })).toBe(true);
  });

  it("로그인 없음·만료·끊긴 세션은 일시 오류가 아니다", () => {
    expect(isAuthOutage({ name: "AuthSessionMissingError", status: 400 })).toBe(false);
    expect(isAuthOutage({ name: "AuthApiError", status: 401 })).toBe(false);
    expect(isAuthOutage({ name: "AuthApiError", status: 403 })).toBe(false);
    expect(isAuthOutage({ name: "AuthSessionMissingError" })).toBe(false);
  });
});
