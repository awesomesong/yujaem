import { describe, expect, it } from "vitest";
import { afterCursor, decodeCursor, encodeCursor, type ItemRow, notEnded, placeLine, toFeedItem } from "./feed";

const ID = "0b7a4c1e-1f0c-4a59-9d1e-6a3f2c9b8e11";
const row: ItemRow = {
  id: ID,
  category: "exhibition",
  title: "겨울 골목 사진전",
  image_url: null,
  starts_on: "2026-12-03",
  ends_on: "2026-12-28",
  place_name: "망원한강공원",
  is_online: false,
  conditions: ["신청 필요"],
  listed_on: "2026-12-05",
  regions: { sigungu_name: "마포구" },
};

describe("피드 줄", () => {
  it("DB 줄을 카드 항목으로 바꾼다", () => {
    expect(toFeedItem(row)).toEqual({
      id: ID,
      category: "exhibition",
      title: "겨울 골목 사진전",
      imageUrl: null,
      startsOn: "2026-12-03",
      endsOn: "2026-12-28",
      place: "마포구 망원한강공원",
      tags: ["신청 필요"],
    });
  });

  it("장소 줄은 구 먼저, 온라인은 '온라인', 빈 칸은 뺀다", () => {
    expect(placeLine(row)).toBe("마포구 망원한강공원");
    expect(placeLine({ ...row, is_online: true, regions: null, place_name: "K-MOOC" })).toBe("온라인 K-MOOC");
    expect(placeLine({ ...row, place_name: null })).toBe("마포구");
  });
});

describe("이어 받기 커서", () => {
  it("등록일과 id를 담았다가 그대로 꺼낸다", () => {
    expect(decodeCursor(encodeCursor(row))).toEqual({ listedOn: "2026-12-05", id: ID });
  });

  it("모양이 다른 값은 커서 없음으로 본다(필터에 끼어들지 못하게)", () => {
    expect(decodeCursor(undefined)).toBeNull();
    expect(decodeCursor("아무거나")).toBeNull();
    expect(decodeCursor(Buffer.from("2026-12-05|x),id.gt.0").toString("base64url"))).toBeNull();
  });

  it("다음 줄 조건: 더 이전 등록일, 같은 날이면 더 큰 id", () => {
    expect(afterCursor({ listedOn: "2026-12-05", id: ID })).toBe(
      `listed_on.lt.2026-12-05,and(listed_on.eq.2026-12-05,id.gt.${ID})`,
    );
  });
});

describe("끝난 항목 거르기", () => {
  it("한국 날짜로 오늘 이후만 남긴다(UTC 밤에도)", () => {
    // 한국 12-08 00:30
    expect(notEnded(new Date("2026-12-07T15:30:00Z"))).toBe("ends_on.is.null,ends_on.gte.2026-12-08");
  });
});
