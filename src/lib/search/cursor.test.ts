import { describe, expect, it } from "vitest";
import { afterSearchCursor, decodeSearchCursor, encodeSearchCursor } from "./cursor";

const ID = "20000000-0000-4000-8000-000000000001";

describe("검색 커서", () => {
  it("만든 커서를 다시 읽는다", () => {
    const c = encodeSearchCursor(1, { save_count: 3, listed_on: "2026-12-04", id: ID });
    expect(decodeSearchCursor(c)).toEqual({ phase: 1, saves: 3, listedOn: "2026-12-04", id: ID });
  });
  it("모양이 틀리거나 DB가 받지 않는 값이면 처음부터", () => {
    const bad = (s: string) => Buffer.from(s).toString("base64url");
    expect(decodeSearchCursor(bad(`s|2|3|2026-12-04|${ID}`))).toBeNull();
    expect(decodeSearchCursor(bad(`s|0|-1|2026-12-04|${ID}`))).toBeNull();
    expect(decodeSearchCursor(bad(`s|0|3|2026-02-30|${ID}`))).toBeNull();
    expect(decodeSearchCursor(bad("s|0|3|2026-12-04|not-a-uuid"))).toBeNull();
    expect(decodeSearchCursor(bad(`2026-12-04|${ID}`))).toBeNull();
    expect(decodeSearchCursor("")).toBeNull();
  });
  it("같은 단계에서 저장 수 → 등록일 → id 다음 줄", () => {
    expect(afterSearchCursor({ phase: 0, saves: 3, listedOn: "2026-12-04", id: ID })).toBe(
      `save_count.lt.3,and(save_count.eq.3,listed_on.lt.2026-12-04),and(save_count.eq.3,listed_on.eq.2026-12-04,id.gt.${ID})`,
    );
  });
});
