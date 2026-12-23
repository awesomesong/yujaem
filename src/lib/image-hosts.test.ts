import { describe, expect, it } from "vitest";
import { type ItemRow, toFeedItem } from "./feed";
import { isAllowedImage } from "./image-hosts";

// 서울 공공서비스예약이 실제로 보낸 값(2026-12-16 실서비스 DB): 사이트 이름이 없어 유잼 주소로 읽혀 404가 났다
const NO_HOST = "/cmsdata/web_upload/handwriting/20220322/XKMuvc.jpg";

const row = (image_url: string | null): ItemRow => ({
  id: "00000000-0000-4000-8000-000000000001",
  category: "education",
  title: "소방안전교육",
  image_url,
  starts_on: null,
  ends_on: null,
  place_name: null,
  is_online: false,
  conditions: [],
  listed_on: "2026-12-07",
  regions: null,
});

describe("사이트 이름 없는 출처 사진", () => {
  it("저장소 그림(/design/…)이 아니면 허용하지 않는다", () => {
    expect(isAllowedImage(NO_HOST)).toBe(false);
    expect(isAllowedImage("/design/samples/travel.webp")).toBe(true);
  });

  it("이미 저장된 항목도 사진을 비워 글자 표지로 보인다", () => {
    expect(toFeedItem(row(NO_HOST)).imageUrl).toBeNull();
    expect(toFeedItem(row("/design/samples/travel.webp")).imageUrl).toBe("/design/samples/travel.webp");
    expect(toFeedItem(row(null)).imageUrl).toBeNull();
  });
});
