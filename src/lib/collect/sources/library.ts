// 도서관 정보나루 Open API(국립중앙도서관): 도서관마다 인기 대출 책 → 책 분야 '○○도서관 소장'
// 활용 방법: https://www.data4library.kr/apiUtilization · 규칙: venture/docs/tech/collection.md 2·3절
// 키가 아직 활성화되지 않아(2026-12-08 "API 활성화 상태가아닙니다") 응답 칸은 공식 페이지 설명과 GitHub 실사례로 맞췄다.
// 키가 열리면 L1 계약 점검으로 실제 응답과 비교해 고친다(harness.md)
import { z } from "zod";
import { shiftDay } from "../../format";
import { isAllowedImage } from "../../image-hosts";
import { type Fetcher, jsonFetcher, paced } from "../http";
import { regionByAddress } from "../region-resolve";
import { decodeEntities, firstUrl } from "../text";
import type { CycleReport, ItemDraft, Library, NormalizeContext, Rejected, RejectReason, Source } from "../types";

export const LIBRARY_ID = "library";
const BASE = "http://data4library.kr/api";
/** 도서관마다 인기 대출 상위 몇 권(사용자 결정) */
const TOP_BOOKS = 10;
/** 한 번 실행에 부르는 도서관 수. 하루 호출 한도(비공식 500건) 안에서 도서관 목록 호출 몫을 남긴다 */
const LIBRARIES_PER_RUN = 450;
const LIB_PAGE = 500;

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() ?? "");
const num = z.union([z.string(), z.number()]).transform((v) => Number(v));

const libRow = z.object({
  libCode: z.union([z.string(), z.number()]).transform(String),
  libName: z.string().min(1),
  address: text,
  homepage: text,
});
export type LibRow = z.input<typeof libRow>;

const bookDoc = z.object({
  ranking: z.coerce.number().int().positive(),
  bookname: z.string().min(1),
  authors: text,
  publisher: text,
  publication_year: text,
  isbn13: z.string().regex(/^\d{13}$/),
  class_nm: text,
  bookImageURL: text,
});
export type BookDoc = z.input<typeof bookDoc>;

/** 수집 한 건: 어느 도서관에서 몇 위로 빌린 책인가 */
type LibraryBookRow = { lib: Library; doc: BookDoc };

// 오류는 {response:{error}}로 온다(키 승인 전 "API 활성화 상태가아닙니다", 2026-12-08)
const failed = z.object({ response: z.object({ error: z.string() }) });
const libsResponse = z.object({
  response: z.object({
    numFound: num,
    libs: z.array(z.object({ lib: z.unknown() })).default([]),
  }),
});
const docsResponse = z.object({
  response: z.object({ docs: z.array(z.object({ doc: z.unknown() })).default([]) }),
});

function parse<T>(schema: z.ZodType<T>, body: unknown, what: string): T {
  const err = failed.safeParse(body);
  if (err.success) throw new Error(`도서관 정보나루 ${what} 오류: ${err.data.response.error}`);
  return schema.parse(body);
}

/** '지은이: 한강 ; 옮긴이: 홍길동' → '한강 ; 홍길동' */
export const cleanAuthors = (authors: string) =>
  decodeEntities(authors.replace(/(지은이|글|저자|옮긴이|그림|엮은이)\s*:\s*/g, ""));

export function normalizeBook(raw: unknown): ItemDraft | Rejected {
  const row = raw as Partial<LibraryBookRow> | null;
  const parsed = bookDoc.safeParse(row?.doc);
  if (!parsed.success || !row?.lib) return { rejected: "응답 모양" };
  const doc = parsed.data;
  const lib = row.lib;
  const creator = [cleanAuthors(doc.authors), decodeEntities(doc.publisher)].filter(Boolean).join(" · ");
  return {
    sourceItemId: doc.isbn13,
    category: "book",
    title: decodeEntities(doc.bookname),
    creatorText: creator || null,
    startsOn: null,
    endsOn: null,
    applyEndsOn: null,
    timeText: null,
    placeName: null,
    address: null,
    // 책은 여러 지역에 걸친다: 지역 거르기는 소장 도서관(items.holding_*_codes)으로
    sidoCode: null,
    sigunguCode: null,
    isOnline: false,
    lat: null,
    lng: null,
    targetText: null,
    conditions: [],
    freeBasis: "공공도서관 소장(무료 대출)",
    // 피드·상세는 고른 지역의 소장 도서관 누리집으로 바꿔 보인다. 여기는 처음 본 도서관
    originalUrl: lib.homepage,
    originalSite: lib.name,
    // 표지 서버가 사진 허용 목록(image-hosts.ts)에 오르기 전까지는 수집이 비워 글자 표지가 된다
    imageUrl: doc.bookImageURL || null,
    imageLicense: null,
    listedOn: null,
    // 서지 정보만 남긴다: 순위·대출 수는 날마다 바뀌어 넣으면 매번 '고친 것'이 된다
    raw: {
      bookname: doc.bookname,
      authors: doc.authors,
      publisher: doc.publisher,
      publication_year: doc.publication_year,
      isbn13: doc.isbn13,
      class_nm: doc.class_nm,
      bookImageURL: doc.bookImageURL,
      // 표지 서버를 허용 목록에 더하면 이 값이 바뀌어, 이미 받은 책도 다음 수집에서 표지가 붙는다
      coverAllowed: doc.bookImageURL ? isAllowedImage(doc.bookImageURL) : false,
    },
    holdings: [{ libCode: lib.libCode, rank: doc.ranking }],
  };
}

/** 도서관 목록 → 쓸 수 있는 도서관(누리집·지역이 있는 것), 거른 수 */
function usableLibraries(rows: unknown[], ctx: NormalizeContext) {
  const libs: Library[] = [];
  const skipped: Partial<Record<RejectReason, number>> = {};
  const skip = (r: RejectReason) => (skipped[r] = (skipped[r] ?? 0) + 1);
  for (const raw of rows) {
    const parsed = libRow.safeParse(raw);
    if (!parsed.success) {
      skip("응답 모양");
      continue;
    }
    const row = parsed.data;
    // 원문 버튼이 도서관 누리집이라 누리집이 없으면 쓰지 않는다(collection.md 3절 링크 없음)
    const homepage = firstUrl(row.homepage);
    if (!homepage) {
      skip("링크 없음");
      continue;
    }
    const region = regionByAddress(ctx, row.address);
    if (!region) {
      skip("지역 모름");
      continue;
    }
    libs.push({ libCode: row.libCode, name: decodeEntities(row.libName), homepage, ...region });
  }
  libs.sort((a, b) => (a.libCode < b.libCode ? -1 : a.libCode > b.libCode ? 1 : 0));
  return { libs, skipped };
}

/** 지난 자리 다음 도서관부터 n곳. 끝까지 갔으면 next는 null(다음 실행은 처음부터) */
export function nextBatch(libs: Library[], cursor: string | null | undefined, n: number) {
  const start = cursor ? libs.findIndex((l) => l.libCode > cursor) : 0;
  const from = start < 0 ? libs.length : start;
  const batch = libs.slice(from, from + n);
  const next = from + n < libs.length ? (batch[batch.length - 1]?.libCode ?? null) : null;
  return { batch, next };
}

type Options = { perRun?: number; get?: Fetcher; perSecond?: number };

export function librarySource(
  apiKey: string,
  { perRun = LIBRARIES_PER_RUN, get, perSecond = 5 }: Options = {},
): Source {
  const call = get ?? jsonFetcher("도서관 정보나루");
  const key = encodeURIComponent(apiKey);
  return {
    id: LIBRARY_ID,
    cycle: true,
    async *fetchPages(ctx) {
      if (!ctx?.regions || !ctx.report) throw new Error("도서관 정보나루는 지역 표와 끝 보고가 필요함");
      // 호출 한도를 확인하지 못해 초당 5건으로 띄운다
      const wait = paced(perSecond);

      const rows: unknown[] = [];
      for (let page = 1; ; page++) {
        await wait();
        const body = await call(`${BASE}/libSrch?authKey=${key}&pageNo=${page}&pageSize=${LIB_PAGE}&format=json`);
        const { response } = parse(libsResponse, body, "도서관 목록");
        rows.push(...response.libs.map((l) => l.lib));
        // 한 쪽이 pageSize보다 적게 와도(서버 상한) 받은 수가 numFound에 닿을 때까지 넘긴다
        if (response.libs.length === 0 || rows.length >= response.numFound) break;
      }
      const { libs, skipped } = usableLibraries(rows, ctx.regions);
      // 목록이 비면 모든 소장 줄이 지워지므로 실패로 멈춘다
      if (libs.length === 0) throw new Error("도서관 정보나루 도서관 목록이 비었음");

      const { batch, next } = nextBatch(libs, ctx.cursor, perRun);
      // 지난 30일 20~39세 대출 기준(사용자 결정: 20~30대, 안 되면 성인)
      const end = shiftDay(ctx.today, -1);
      const start = shiftDay(ctx.today, -30);
      const visited: Library[] = [];
      for (const lib of batch) {
        await wait();
        // 도서관 하나가 오류여도 바퀴를 멈추지 않는다: 세고 넘어가며, 그 도서관의 지난 소장 줄은 그대로 둔다
        let docs: { doc: unknown }[];
        try {
          const body = await call(
            `${BASE}/loanItemSrchByLib?authKey=${key}&libCode=${lib.libCode}&startDt=${start}&endDt=${end}` +
              `&from_age=20&to_age=39&pageNo=1&pageSize=${TOP_BOOKS}&format=json`,
          );
          docs = parse(docsResponse, body, "인기 대출").response.docs;
        } catch {
          skipped["응답 모양"] = (skipped["응답 모양"] ?? 0) + 1;
          continue;
        }
        visited.push(lib);
        yield docs.slice(0, TOP_BOOKS).map((d): LibraryBookRow => ({ lib, doc: d.doc as BookDoc }));
      }
      // 모든 도서관이 오류면(키 만료·장애) 실패로 멈춘다
      if (batch.length > 0 && visited.length === 0) throw new Error("도서관 정보나루 인기 대출을 한 곳도 받지 못함");
      const report: CycleReport = { next, visited, active: libs.map((l) => l.libCode), skipped };
      ctx.report(report);
    },
    normalize: normalizeBook,
  };
}
