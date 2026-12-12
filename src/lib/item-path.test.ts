// 상세 주소 /items/<id>: DB가 받는 uuid만 조회로 넘긴다(아니면 proxy.ts가 바로 404)
import { describe, expect, it } from "vitest";
import { itemIdFromPath } from "./item-path";

describe("itemIdFromPath", () => {
  it("uuid인 상세 주소에서 id를 꺼낸다", () => {
    expect(itemIdFromPath("/items/10000000-0000-0000-0000-000000000001")).toBe("10000000-0000-0000-0000-000000000001");
    expect(itemIdFromPath("/items/10000000-0000-0000-0000-000000000001/")).toBe("10000000-0000-0000-0000-000000000001");
  });

  it("상세 주소가 아니면 null", () => {
    expect(itemIdFromPath("/saved")).toBeNull();
  });

  it.each(["------------------------------------", "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa-", "zzz"])(
    "uuid가 아닌 %s는 빈 문자열(없는 항목으로 404)",
    (id) => {
      expect(itemIdFromPath(`/items/${id}`)).toBe("");
    },
  );
});
