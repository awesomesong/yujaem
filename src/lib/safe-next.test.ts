// 로그인 뒤 돌아갈 주소(safeNext): URL 파서가 다시 풀어도 우리 사이트 밖으로 나가지 않는다
// 콜백(src/app/auth/callback/route.ts)은 결과를 new URL(…, origin)과 withParam에 넘긴다
import { describe, expect, it } from "vitest";
import { safeNext, withParam } from "./saved";

const ORIGIN = "https://yujaem.example";
const ATTACKS = [
  "/\t/evil.example",
  "/\n/evil.example",
  "/\r\\evil.example",
  "/..//evil.example",
  "/.//evil.example/path",
  "/a/../..//evil.example",
  "/%2e%2e//evil.example",
  "/\t/%5B",
  "/\r/a b",
];

describe("safeNext가 바깥 주소를 막는다", () => {
  it.each(ATTACKS)("%j: 그대로 열어도 우리 사이트 안", (value) => {
    expect(new URL(safeNext(value), ORIGIN).origin).toBe(ORIGIN);
  });

  it.each(ATTACKS)("%j: 쿼리를 붙여 열어도 우리 사이트 안이고 예외가 없다", (value) => {
    expect(new URL(withParam(safeNext(value), "login", "failed"), ORIGIN).origin).toBe(ORIGIN);
  });

  it("사이트 안 경로와 쿼리는 그대로 둔다", () => {
    expect(safeNext("/saved")).toBe("/saved");
    expect(safeNext("/?region=11&category=exhibition")).toBe("/?region=11&category=exhibition");
    expect(safeNext("/items/10000000-0000-0000-0000-000000000001")).toBe("/items/10000000-0000-0000-0000-000000000001");
  });
});
