import { describe, expect, it } from "vitest";
import { serialByKey } from "./serial-by-key";

/** 밖에서 끝낼 수 있는 일 */
function job(log: string[], name: string) {
  let finish = () => {};
  let fail = () => {};
  const done = new Promise<string>((resolve, reject) => {
    finish = () => resolve(name);
    fail = () => reject(new Error(name));
  });
  const task = () => {
    log.push(name);
    return done;
  };
  return { task, finish, fail };
}
const tick = () => new Promise((resolve) => setTimeout(resolve));

describe("serialByKey", () => {
  it("같은 키는 앞의 일이 끝난 뒤에 시작하고, 각자의 결과를 돌려준다", async () => {
    const log: string[] = [];
    const serial = serialByKey();
    const save = job(log, "찜");
    const unsave = job(log, "빼기");
    const first = serial("A", save.task);
    const second = serial("A", unsave.task);
    unsave.finish();
    await tick();
    expect(log).toEqual(["찜"]);
    save.finish();
    expect(await first).toBe("찜");
    expect(await second).toBe("빼기");
    expect(log).toEqual(["찜", "빼기"]);
  });

  it("앞의 일이 실패해도 다음 일은 하고, 실패는 앞의 일에만 전한다", async () => {
    const log: string[] = [];
    const serial = serialByKey();
    const save = job(log, "찜");
    const unsave = job(log, "빼기");
    const first = serial("A", save.task);
    const second = serial("A", unsave.task);
    save.fail();
    unsave.finish();
    await expect(first).rejects.toThrow("찜");
    expect(await second).toBe("빼기");
  });

  it("다른 키는 기다리지 않는다", async () => {
    const log: string[] = [];
    const serial = serialByKey();
    void serial("A", job(log, "A 찜").task);
    void serial("B", job(log, "B 찜").task);
    await tick();
    expect(log).toEqual(["A 찜", "B 찜"]);
  });
});
