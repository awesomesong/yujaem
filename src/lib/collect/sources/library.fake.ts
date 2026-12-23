// 도서관 정보나루 가짜 출처: libSrch·loanItemSrchByLib 응답 모양을 흉내 내는 가짜 fetcher를 실제 출처에 끼운다
// 마포 도서관 2곳·강남 1곳 + 누리집 없는 곳·주소를 모르는 곳. 같은 책을 여러 도서관이 가진다
import { shiftDay } from "../../format";
import type { Fetcher } from "../http";
import type { Source } from "../types";
import { type BookDoc, type LibRow, librarySource } from "./library";

export const FAKE_LIBRARIES: LibRow[] = [
  {
    libCode: "111001",
    libName: "가짜 마포중앙도서관",
    address: "서울특별시 마포구 성산로 128",
    homepage: "https://mplib.example.org",
  },
  {
    libCode: "111002",
    libName: "가짜 망원도서관",
    address: "서울특별시 마포구 월드컵로 1",
    homepage: "https://mangwon.example.org",
  },
  {
    libCode: "111003",
    libName: "가짜 강남구립도서관",
    address: "서울특별시 강남구 자곡로 116",
    homepage: "https://gangnam.example.org",
  },
  { libCode: "111004", libName: "가짜 누리집 없는 도서관", address: "서울특별시 마포구 와우산로 2", homepage: "" },
  { libCode: "111005", libName: "가짜 주소 모르는 도서관", address: "", homepage: "https://nowhere.example.org" },
];

const book = (isbn13: string, bookname: string, ranking: number, authors = "지은이: 가짜 작가"): BookDoc => ({
  ranking: String(ranking),
  bookname,
  authors,
  publisher: "가짜 출판사",
  publication_year: "2024",
  isbn13,
  class_nm: "문학 > 한국문학 > 소설",
  bookImageURL: `https://image.example.org/cover/${isbn13}.jpg`,
});

/** 도서관마다 인기 대출. '가짜 함께 읽는 소설'은 세 곳 모두에 있다 */
export const FAKE_LOANS: Record<string, BookDoc[]> = {
  "111001": [
    book("9791100000011", "가짜 함께 읽는 소설", 2),
    book("9791100000028", "가짜 마포에서 빌리는 에세이", 1, "지은이: 가짜 수필가 ; 옮긴이: 가짜 번역가"),
  ],
  "111002": [book("9791100000011", "가짜 함께 읽는 소설", 1), book("9791100000035", "가짜 망원 산책 안내서", 3)],
  "111003": [book("9791100000011", "가짜 함께 읽는 소설", 1), book("9791100000042", "가짜 강남 투자 입문", 2)],
};

/** 가짜 응답. 주소의 libCode·pageNo를 보고 돌려준다 */
export function fakeLibraryFetcher(
  libraries: LibRow[] = FAKE_LIBRARIES,
  loans: Record<string, BookDoc[]> = FAKE_LOANS,
): Fetcher & { calls: string[] } {
  const calls: string[] = [];
  const get = async (url: string) => {
    calls.push(url);
    const u = new URL(url);
    if (u.pathname.endsWith("/libSrch")) {
      const page = Number(u.searchParams.get("pageNo"));
      const size = Number(u.searchParams.get("pageSize"));
      // 실제 정보나루는 pageSize 100 이상이면 본문 없이 200을 준다(실제 fetcher가 이렇게 실패한다)
      if (size >= 100) throw new Error("도서관 정보나루 도서관 목록 응답에 본문이 없음");
      const libs = libraries.slice((page - 1) * size, page * size).map((lib) => ({ lib }));
      return { response: { pageNo: page, numFound: libraries.length, libs } };
    }
    // 부가기호를 적지 않은 가짜 책은 일반 책(03810)이다. 빈 값을 시험하려면 ""를 적는다
    const docs = (loans[u.searchParams.get("libCode") ?? ""] ?? []).map((doc) => ({
      doc: { addition_symbol: "03810", ...doc },
    }));
    return { response: { resultNum: docs.length, docs } };
  };
  return Object.assign(get, { calls });
}

/** 가짜 책은 일주일 전에 처음 받은 것으로 둔다: 같은 DB를 쓰는 다른 E2E의 '오늘 등록한 항목이 맨 앞'을 가리지 않게 */
export const libraryFakeSource = (
  perRun?: number,
  get: Fetcher = fakeLibraryFetcher(),
  { listPagesPerRun, deadlineMs, clock }: { listPagesPerRun?: number; deadlineMs?: number; clock?: () => number } = {},
): Source => {
  const source = librarySource("fake", {
    perRun,
    get,
    perSecond: Number.POSITIVE_INFINITY,
    retryPauseMs: 0,
    listPagesPerRun,
    deadlineMs,
    clock,
  });
  return {
    ...source,
    normalize(raw, ctx) {
      const draft = source.normalize(raw, ctx);
      return "rejected" in draft ? draft : { ...draft, listedOn: shiftDay(ctx.today, -7) };
    },
  };
};
