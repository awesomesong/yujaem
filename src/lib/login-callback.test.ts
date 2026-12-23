import { describe, expect, it, vi } from "vitest";
import { loginCallback } from "./login-callback";

const V = "2026-12-25";
const deps = (exchanged = true) => ({
  exchange: vi.fn(async (_code: string) => exchanged),
  finish: vi.fn(async () => "/saved?login=done&saved=1"),
});
const run = (q: string, d = deps()) => loginCallback(new URLSearchParams(q), V, d);

describe("loginCallback", () => {
  it("동의한 판이 지금 판이면 코드를 교환하고 마무리 주소로 보낸다", async () => {
    const d = deps();
    expect(await run(`next=/saved&terms=${V}&code=c1`, d)).toBe("/saved?login=done&saved=1");
    expect(d.exchange).toHaveBeenCalledWith("c1");
  });

  it.each(["terms=2026-01-01&", ""])(
    "동의한 판이 다르거나 없으면(%s) 코드를 교환하지 않아 세션을 건드리지 않는다",
    async (terms) => {
      const d = deps();
      expect(await run(`next=/saved&${terms}code=c1`, d)).toBe("/saved?login=failed");
      expect(d.exchange).not.toHaveBeenCalled();
      expect(d.finish).not.toHaveBeenCalled();
    },
  );

  it("코드 교환에 실패하면 마무리하지 않는다", async () => {
    const d = deps(false);
    expect(await run(`next=/saved&terms=${V}&code=c1`, d)).toBe("/saved?login=failed");
    expect(d.finish).not.toHaveBeenCalled();
  });

  it("공급자 화면에서 취소하면 취소로, 거절되면 실패로 돌려보낸다", async () => {
    expect(await run(`next=/saved&terms=${V}&error=access_denied`)).toBe("/saved?login=cancelled");
    expect(await run(`next=/saved&terms=${V}&error=access_denied&error_code=user_banned`)).toBe("/saved?login=failed");
  });

  it("돌아갈 주소가 사이트 밖이면 처음 화면으로", async () => {
    expect(await run("next=https://evil.example&code=c1")).toBe("/?login=failed");
  });
});
