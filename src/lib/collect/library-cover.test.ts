// 정보나루 표지(bookImageURL)는 이용 허락 확인 전이지만 사용자 결정으로 예외로 보인다(collection.md 5절 image_url)
// 표지는 알라딘·네이버 책 서버에 있다(2026-12-13 실제 응답). 알라딘은 http 주소도 와서 https로 바꾼다
import { describe, expect, it } from "vitest";
import { isAllowedImage } from "../image-hosts";
import { type BookDoc, type LibRow, normalizeBook } from "./sources/library";

const lib: LibRow = {
  libCode: "111001",
  libName: "가짜 마포중앙도서관",
  address: "서울특별시 마포구 성산로 128",
  homepage: "https://mplib.example.org",
};
const doc = (bookImageURL: string): BookDoc => ({
  ranking: "1",
  bookname: "가짜 책",
  authors: "가짜 작가",
  publisher: "가짜 출판사",
  publication_year: "2024",
  isbn13: "9791100000011",
  class_nm: "문학 > 한국문학 > 소설",
  bookImageURL,
  addition_symbol: "03810",
});

describe("정보나루 표지 서버", () => {
  it.each([
    "https://image.aladin.co.kr/product/29137/2/cover/8936434594_1.jpg",
    "https://image.aladin.co.kr/product/37117/86/cover200/8925573229_1.jpg",
    "https://bookthumb-phinf.pstatic.net/cover/072/855/07285591.jpg?type=m1&udate=20130904",
    "https://shopping-phinf.pstatic.net/main_6045167/60451679177.20260616100107.jpg",
  ])("허용: %s", (src) => {
    expect(isAllowedImage(src)).toBe(true);
  });

  it.each(["https://image.aladin.co.kr/img/logo.png", "https://phinf.pstatic.net/cover/1.jpg"])(
    "표지 경로가 아니면 허용하지 않는다: %s",
    (src) => {
      expect(isAllowedImage(src)).toBe(false);
    },
  );

  // 응답 주소는 작은 그림(알라딘 cover·cover200 = 가로 200px, 네이버 type=m1 = 가로 72~82px)이라 카드(2배 화면에서 480px)에서 깨진다.
  // 알라딘은 cover500(가로 500px), 네이버는 크기 인자를 빼면 원본(2026-12-13 로컬 130권 모두 열림)
  it.each([
    [
      "http://image.aladin.co.kr/product/8833/66/cover/897297773x_1.jpg",
      "https://image.aladin.co.kr/product/8833/66/cover500/897297773x_1.jpg",
    ],
    [
      "https://image.aladin.co.kr/product/37117/86/cover200/8925573229_1.jpg",
      "https://image.aladin.co.kr/product/37117/86/cover500/8925573229_1.jpg",
    ],
    [
      "https://bookthumb-phinf.pstatic.net/cover/072/855/07285591.jpg?type=m1&udate=20130904",
      "https://bookthumb-phinf.pstatic.net/cover/072/855/07285591.jpg",
    ],
    [
      "https://shopping-phinf.pstatic.net/main_6045167/60451679177.20260616100107.jpg",
      "https://shopping-phinf.pstatic.net/main_6045167/60451679177.20260616100107.jpg",
    ],
  ])("큰 표지로 바꿔 쓴다: %s", (from, to) => {
    expect(normalizeBook({ lib, doc: doc(from) })).toMatchObject({ imageUrl: to, raw: { coverAllowed: true } });
  });
});
