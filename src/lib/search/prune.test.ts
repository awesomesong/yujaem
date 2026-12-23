import { describe, expect, it } from "vitest";
import { memoryCache } from "./cache";
import { pruneSearchCache } from "./prune";

const req = (auth?: string) =>
  new Request("http://localhost/api/cron/prune-search-cache", auth ? { headers: { authorization: auth } } : {});

function spyCache(fail = false) {
  const cache = memoryCache();
  let pruned = 0;
  return {
    get pruned() {
      return pruned;
    },
    make: () => ({
      ...cache,
      prune: async () => {
        pruned++;
        if (fail) throw new Error("db");
      },
    }),
  };
}

describe("검색 기억 지우기 크론", () => {
  it("비밀값이 맞으면 지운다", async () => {
    const spy = spyCache();
    const res = await pruneSearchCache(req("Bearer s3"), "s3", spy.make);
    expect(res.status).toBe(200);
    expect(spy.pruned).toBe(1);
  });
  it("비밀값이 없거나 틀리면 401이고 지우지 않는다", async () => {
    const spy = spyCache();
    expect((await pruneSearchCache(req(), "s3", spy.make)).status).toBe(401);
    expect((await pruneSearchCache(req("Bearer x"), "s3", spy.make)).status).toBe(401);
    expect((await pruneSearchCache(req("Bearer "), undefined, spy.make)).status).toBe(401);
    expect((await pruneSearchCache(req("Bearer undefined"), undefined, spy.make)).status).toBe(401);
    expect(spy.pruned).toBe(0);
  });
  it("DB가 실패하면 500(크론 기록에 실패로 남는다)", async () => {
    const res = await pruneSearchCache(req("Bearer s3"), "s3", spyCache(true).make);
    expect(res.status).toBe(500);
  });
});
