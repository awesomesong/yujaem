import { describe, expect, it, vi } from "vitest";
import { completeLogin } from "./complete-login";

const V = "2026-12-25";
const deps = (over: Partial<Parameters<typeof completeLogin>[2]> = {}) => ({
  userId: vi.fn(async () => "u1"),
  recordConsent: vi.fn(async () => true),
  addSave: vi.fn(async () => true),
  signOut: vi.fn(async () => {}),
  ...over,
});
const params = (q: string) => new URLSearchParams(q);

describe("completeLogin", () => {
  it("동의한 판이 맞으면 기록하고 저장까지 한다", async () => {
    const d = deps();
    const to = await completeLogin(params(`next=/&terms=${V}&save=i1`), V, d);
    expect(to).toBe("/?login=done&saved=1");
    expect(d.recordConsent).toHaveBeenCalledWith("u1", V);
    expect(d.addSave).toHaveBeenCalledWith("u1", "i1");
    expect(d.signOut).not.toHaveBeenCalled();
  });

  it("동의 표시가 없으면 로그인을 취소하고 실패로 돌려보낸다", async () => {
    const d = deps();
    expect(await completeLogin(params("next=/saved&save=i1"), V, d)).toBe("/saved?login=failed");
    expect(d.signOut).toHaveBeenCalled();
    expect(d.recordConsent).not.toHaveBeenCalled();
    expect(d.addSave).not.toHaveBeenCalled();
  });

  it("다른 판(로그인 도중 약관이 바뀜)도 취소한다", async () => {
    const d = deps();
    expect(await completeLogin(params("next=/&terms=2026-01-01"), V, d)).toBe("/?login=failed");
    expect(d.signOut).toHaveBeenCalled();
  });

  it("동의 기록을 남기지 못하면 취소하고 저장하지 않는다", async () => {
    const d = deps({ recordConsent: vi.fn(async () => false) });
    expect(await completeLogin(params(`next=/&terms=${V}&save=i1`), V, d)).toBe("/?login=failed");
    expect(d.signOut).toHaveBeenCalled();
    expect(d.addSave).not.toHaveBeenCalled();
  });

  it("로그인한 사람을 모르면 실패", async () => {
    const d = deps({ userId: vi.fn(async () => null) });
    expect(await completeLogin(params(`next=/&terms=${V}`), V, d)).toBe("/?login=failed");
  });

  it("약관 판을 못 읽었으면(빈 값) 누구도 통과하지 못한다", async () => {
    const d = deps();
    expect(await completeLogin(params("next=/&terms="), "", d)).toBe("/?login=failed");
  });

  it("저장하지 못한 항목은 하트가 빈 채로 로그인만 끝난다", async () => {
    const d = deps({ addSave: vi.fn(async () => false) });
    expect(await completeLogin(params(`next=/&terms=${V}&save=i1`), V, d)).toBe("/?login=done");
  });
});
