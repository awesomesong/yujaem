// 도서관 정보나루 Open API(국립중앙도서관): 도서관마다 인기 대출 책 → 책 분야 '○○도서관 소장'
// 활용 방법: https://www.data4library.kr/apiUtilization · 규칙: docs/tech/collection.md 2·3절
// 응답 칸은 L1 계약 점검(2026-12-13, research/real-data-volume-check/report.md)에서 실제 응답과 맞췄다
import { z } from "zod";
import { shiftDay } from "../../format";
import { isAllowedImage } from "../../image-hosts";
import { EmptyBodyError, type Fetcher, jsonFetcher, paced, xmlFetcher } from "../http";
import { regionByAddress } from "../region-resolve";
import { decodeEntities, firstUrl } from "../text";
import type {
  CallIssue,
  CycleReport,
  ItemDraft,
  Library,
  NormalizeContext,
  Rejected,
  RejectReason,
  Source,
} from "../types";

export const LIBRARY_ID = "library";
const BASE = "http://data4library.kr/api";
const NAME = "도서관 정보나루";
/** 도서관마다 인기 대출 상위 몇 권(사용자 결정) */
const TOP_BOOKS = 10;
/** 도서관마다 받는 인기 대출 수. 아동 책·수험서를 빼고도 10권이 남게(20~39세 대출도 아동 책이 많다) */
const LOAN_FETCH = 30;
/** 정보나루에 달라고 할 독자 대상: ISBN 부가기호 첫 자리 0 교양·1 실용·9 전문(공식 매뉴얼 v20260620 29·58쪽 addCode) */
const ADULT_AUDIENCE = ["0", "1", "9"];
/** 이만큼 응답을 받은 날에만 '책이 거의 안 옴'을 판단한다. 바퀴의 마지막 자투리 몇 곳이 0권이라고 멈춰 있지 않게 */
const MIN_VISITED_TO_JUDGE = 20;
/** 한 번 실행에 부르는 도서관 수. 하루 호출 한도(비공식 500건) 안에서 도서관 목록 호출 몫을 남긴다 */
const LIBRARIES_PER_RUN = 450;
/** 도서관 목록 한 쪽. 100 이상이면 JSON·XML 모두 본문 없이 200이 온다(2026-12-13 실제 응답) */
const LIB_PAGE = 50;
/** 목록 한 쪽을 부르는 횟수. 처음 부르는 쪽은 본문 없이 오고 몇 초 뒤 다시 부르면 오는 일이 잦다(2026-12-13) */
const LIB_PAGE_TRIES = 4;
/** 한 번 실행에 받는 목록 쪽 수. 처음 부르는 쪽은 1분쯤 지나야 와서 1,641곳(33쪽)을 한 번에 받지 못한다 */
const LIST_PAGES_PER_RUN = 5;
/**
 * 인기 대출을 그만 부르는 때(실행 시작부터). 함수 한도 300초에서 저장할 몫을 남긴다.
 * 실측: 목록 5쪽 + 인기 대출 100곳 83초(2026-12-13)라 450곳을 다 못 부르는 날이 있다. 멈춘 자리부터 다음 실행이 이어 부른다
 */
const DEADLINE_MS = 240_000;
/** 성공해도 이보다 오래 걸리면 기록에 남긴다. 낮 실측은 대개 2~3초, 가장 느린 것이 15초(2026-12-16) */
const SLOW_MS = 10_000;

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
  // ISBN 부가기호 5자리. 첫 자리가 독자 대상
  addition_symbol: text,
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

/**
 * 책 피드에서 빼는 책(사용자 결정, collection.md 3절): 국내 ISBN이 아닌 것, ISBN 부가기호 첫 자리가 4 청소년·5 중고교 학습참고서·
 * 6 초등 학습참고서·7 아동(https://nl.go.kr/seoji/contents/S20101050000.do ISBN 구조)인 책, 부가기호가 비어 독자 대상을 모르는 책
 * (정보나루가 그림책의 부가기호를 비워 보내기도 한다), 그리고 토익·자격증 같은 수험서. 수험서는 부가기호(1 실용)로 가를 수 없어 제목·출판사 말로 거른다
 */
const EXCLUDED_AUDIENCE = new Set(["4", "5", "6", "7"]);
const EXAM_WORDS =
  /토익|TOEIC|토플|TOEFL|텝스|TEPS|오픽|OPIc|JLPT|HSK|기출|문제집|모의고사|수험서|자격증|필기|실기|기능사|산업기사|컴퓨터활용능력|컴활|공인중개사|한국사능력검정|공무원|NCS|적성검사|9급|7급/i;
const EXAM_PUBLISHERS = /해커스|에듀윌|시대고시|시대에듀|박문각|시나공/;

/** 국내 ISBN(978-89·979-11)만. 부가기호가 없는 외국 원서와 DVD·LP·보드게임(88로 시작하는 상품 코드)을 뺀다 */
const DOMESTIC_ISBN = /^(97889|97911)/;

function excludeReason(doc: BookDoc): "국내 책 아님" | "어린이·수험서" | "독자 대상 모름" | null {
  if (!DOMESTIC_ISBN.test((doc.isbn13 ?? "").trim())) return "국내 책 아님";
  const audience = (doc.addition_symbol ?? "").trim().charAt(0);
  if (EXCLUDED_AUDIENCE.has(audience)) return "어린이·수험서";
  if (!ADULT_AUDIENCE.includes(audience)) return "독자 대상 모름";
  const exam =
    EXAM_WORDS.test(doc.bookname ?? "") || EXAM_PUBLISHERS.test(`${doc.bookname ?? ""} ${doc.publisher ?? ""}`);
  return exam ? "어린이·수험서" : null;
}

export function isExcludedBook(doc: BookDoc) {
  return excludeReason(doc) !== null;
}

/** '지은이: 한강 ; 옮긴이: 홍길동' → '한강 ; 홍길동' */
export const cleanAuthors = (authors: string) =>
  decodeEntities(authors.replace(/(지은이|글|저자|옮긴이|그림|엮은이)\s*:\s*/g, ""));

/**
 * 정보나루 표지 주소를 카드에 맞는 큰 그림 주소로. 응답은 작은 그림(알라딘 cover·cover200 = 가로 200px,
 * 네이버 type=m1 = 가로 72~82px)이라 카드(2배 화면 480px)에서 깨진다. 알라딘은 cover500, 네이버는 크기 인자를 빼면 원본.
 * 알라딘은 http 주소도 줘서 https로 바꾼다(https 페이지의 섞인 콘텐츠)
 */
function bigCover(src: string) {
  const url = src.trim().replace(/^http:\/\/image\.aladin\.co\.kr\//, "https://image.aladin.co.kr/");
  if (url.startsWith("https://image.aladin.co.kr/product/"))
    return url.replace(/^(https:\/\/image\.aladin\.co\.kr\/product\/\d+\/\d+\/)cover\d*\//, "$1cover500/");
  if (url.startsWith("https://bookthumb-phinf.pstatic.net/cover/")) return url.split("?")[0];
  return url;
}

export function normalizeBook(raw: unknown): ItemDraft | Rejected {
  const row = raw as Partial<LibraryBookRow> | null;
  const parsed = bookDoc.safeParse(row?.doc);
  if (!parsed.success || !row?.lib) return { rejected: "응답 모양" };
  const doc = parsed.data;
  const cover = bigCover(doc.bookImageURL ?? "");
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
    // 허용 목록(image-hosts.ts)에 없는 표지 서버면 수집이 비워 글자 표지가 된다
    imageUrl: cover || null,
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
      coverAllowed: cover ? isAllowedImage(cover) : false,
    },
    holdings: [{ libCode: lib.libCode, rank: doc.ranking }],
  };
}

const byLibCode = (a: Library, b: Library) => (a.libCode < b.libCode ? -1 : a.libCode > b.libCode ? 1 : 0);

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
  return { libs, skipped };
}

/**
 * 실제 호출. 도서관 목록(libSrch)은 XML로 받아 JSON과 같은 모양으로 바꾼다: 주소 같은 칸이 비어 있는 도서관이
 * 한 곳이라도 든 쪽은 JSON이 본문 없이 오고 XML은 그 칸만 빼고 온다(2026-12-13 고양시립백석도서관). 인기 대출은 JSON
 */
function libraryFetcher(): Fetcher {
  // 잘린 오류 본문에는 키의 일부가 남을 수 있어 넣지 않는다.
  const json = jsonFetcher(NAME, { includeInvalidBody: false });
  const xml = xmlFetcher(NAME, { item: "lib", list: "libs", requireBody: true });
  return async (url) => (new URL(url).pathname.endsWith("/libSrch") ? libSrchFromXml(await xml(url)) : json(url));
}

/** parseFlatXml 결과 → { response: { numFound, libs: [{ lib }] } }, 오류면 { response: { error } } */
export function libSrchFromXml(parsed: unknown) {
  const { header, items } = parsed as { header: Record<string, string>; items: Record<string, string>[] };
  if (header.error) return { response: { error: header.error } };
  if (!header.numFound) throw new Error(`${NAME} 도서관 목록 응답에 본문이 없음`);
  return { response: { numFound: header.numFound, libs: items.map((lib) => ({ lib })) } };
}

class EmptyFirstPageError extends Error {}

/** 호출 오류 → 기록에 남길 종류와 글. 오류 글에 주소가 섞여도 키는 남기지 않는다 */
function describeError(e: unknown, apiKey: string): Pick<CallIssue, "kind" | "detail"> {
  const err = e instanceof Error ? e : new Error(String(e));
  // AbortSignal.timeout이 끊으면 TimeoutError: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
  const kind = err instanceof EmptyBodyError ? "빈 응답" : err.name === "TimeoutError" ? "시간 초과" : "그 밖의 오류";
  // 연결이 끊기면 fetch는 'fetch failed'만 주고 이유는 cause.code에 있다(ECONNRESET 등)
  const code = (err.cause as { code?: unknown } | undefined)?.code;
  const detail = [err.message, code].filter(Boolean).join(" · ");
  return { kind, detail: detail.replaceAll(encodeURIComponent(apiKey), "***").replaceAll(apiKey, "***").slice(0, 300) };
}

/** 지난 자리 다음 도서관부터 n곳. 끝까지 갔으면 next는 null(다음 실행은 처음부터) */
export function nextBatch(libs: Library[], cursor: string | null | undefined, n: number) {
  const start = cursor ? libs.findIndex((l) => l.libCode > cursor) : 0;
  const from = start < 0 ? libs.length : start;
  const batch = libs.slice(from, from + n);
  const next = from + n < libs.length ? (batch[batch.length - 1]?.libCode ?? null) : null;
  return { batch, next };
}

type Options = {
  perRun?: number;
  get?: Fetcher;
  perSecond?: number;
  retryPauseMs?: number;
  listPagesPerRun?: number;
  deadlineMs?: number;
  slowMs?: number;
  /** 시간 한도를 잴 시계(테스트용) */
  clock?: () => number;
};

export function librarySource(
  apiKey: string,
  {
    perRun = LIBRARIES_PER_RUN,
    get,
    perSecond = 5,
    retryPauseMs = 3000,
    listPagesPerRun = LIST_PAGES_PER_RUN,
    deadlineMs = DEADLINE_MS,
    slowMs = SLOW_MS,
    clock = Date.now,
  }: Options = {},
): Source {
  const call = get ?? libraryFetcher();
  const key = encodeURIComponent(apiKey);
  return {
    id: LIBRARY_ID,
    cycle: true,
    async *fetchPages(ctx) {
      if (!ctx?.regions || !ctx.report) throw new Error("도서관 정보나루는 지역 표와 끝 보고가 필요함");
      const began = clock();
      // 호출 한도를 확인하지 못해 초당 5건으로 띄운다
      const wait = paced(perSecond);
      // 실행 오류와 알림에도 원문 대신 키를 가린 오류만 전달한다.
      const logged = async <T>(target: string, tries: number, fn: () => Promise<T>): Promise<T> => {
        const from = Date.now();
        const note = (issue: Pick<CallIssue, "kind" | "detail">) =>
          ctx.callIssue?.({ target, tries, ms: Date.now() - from, at: new Date(from).toISOString(), ...issue });
        try {
          const result = await fn();
          if (Date.now() - from >= slowMs) note({ kind: "느림", detail: "" });
          return result;
        } catch (e) {
          const issue = describeError(e, apiKey);
          note(issue);
          if (e instanceof EmptyFirstPageError) throw e;
          throw new Error(issue.detail);
        }
      };
      // 목록 한 쪽. 본문 없이 오면 3·6·12초 쉬고 다시 부른다
      const listPage = async (page: number) => {
        const url = `${BASE}/libSrch?authKey=${key}&pageNo=${page}&pageSize=${LIB_PAGE}`;
        for (let tries = 1; ; tries++) {
          await wait();
          let received = false;
          try {
            return await logged(`도서관 목록 ${page}쪽`, tries, async () => {
              const body = await call(url);
              received = true;
              const { response } = parse(libsResponse, body, "도서관 목록");
              if (response.libs.length === 0) {
                if (page === 1) throw new EmptyFirstPageError(`${NAME} 도서관 목록이 비었음`);
                if ((page - 1) * LIB_PAGE < response.numFound)
                  throw new Error(`${NAME} 도서관 목록 ${page}쪽이 비었음`);
              }
              return response;
            });
          } catch (e) {
            // 응답을 받은 뒤 발견한 한도·형식 오류와 비정상적인 빈 쪽은 재시도하지 않는다.
            if (received || tries >= LIB_PAGE_TRIES) throw e;
            await new Promise((r) => setTimeout(r, retryPauseMs * 2 ** (tries - 1)));
          }
        }
      };

      // 목록 몇 쪽을 받아 저장해 둔 목록에 더한다. 못 받은 쪽은 다음 실행이 다시 부른다(collection.md 2절)
      const stored = ctx.libraryList ?? { libraries: [], page: 1 };
      const listFrom = stored.page;
      let listNext: number | null = listFrom;
      let listError: unknown = null;
      const rows: unknown[] = [];
      for (let page = listFrom; page < listFrom + listPagesPerRun; page++) {
        let libsOnPage: unknown[];
        let numFound: number;
        try {
          const response = await listPage(page);
          libsOnPage = response.libs.map((l) => l.lib);
          numFound = response.numFound;
        } catch (e) {
          // 첫 쪽부터 비면 기존 소장 정보를 보호하려고 저장 전에 멈춘다.
          if (e instanceof EmptyFirstPageError) throw e;
          // 첫 실행(저장해 둔 도서관 없음)이 아니면 그날은 저장해 둔 목록으로 이어 간다
          listError = e;
          break;
        }
        rows.push(...libsOnPage);
        // 바퀴 끝: 이 쪽이 numFound에 닿았다. 첫 쪽부터 받은 실행이면 받은 수로도 본다(한 쪽이 pageSize보다 적게 와도)
        const reached = (page - 1) * LIB_PAGE + libsOnPage.length >= numFound;
        if (reached || libsOnPage.length === 0 || (listFrom === 1 && rows.length >= numFound)) {
          listNext = null;
          break;
        }
        listNext = page + 1;
      }
      const { libs: listed, skipped } = usableLibraries(rows, ctx.regions);
      const byCode = new Map(stored.libraries.map((l) => [l.libCode, l]));
      for (const lib of listed) byCode.set(lib.libCode, lib);
      const libs = [...byCode.values()].sort(byLibCode);
      // 저장해 둔 도서관도 없으면 인기 대출을 부를 곳이 없다
      if (libs.length === 0) throw listError ?? new Error("도서관 정보나루 도서관 목록이 비었음");

      const { batch, next: batchNext } = nextBatch(libs, ctx.cursor, perRun);
      // 지난 30일 20~39세 대출 기준(사용자 결정: 20~30대, 안 되면 성인)
      const end = shiftDay(ctx.today, -1);
      const start = shiftDay(ctx.today, -30);
      const visited: Library[] = [];
      let empty = 0;
      let stoppedAt: string | null = null;
      for (const lib of batch) {
        // 시간 한도에 닿으면 마지막으로 부른 도서관을 자리로 남기고 멈춘다
        if (clock() - began > deadlineMs) break;
        stoppedAt = lib.libCode;
        await wait();
        // 도서관 하나가 오류여도 바퀴를 멈추지 않는다: 세고 넘어가며, 그 도서관의 지난 소장 줄은 그대로 둔다
        let docs: { doc: unknown }[];
        try {
          const url =
            `${BASE}/loanItemSrchByLib?authKey=${key}&libCode=${lib.libCode}&startDt=${start}&endDt=${end}` +
            `&from_age=20&to_age=39&addCode=${ADULT_AUDIENCE.join(";")}&pageNo=1&pageSize=${LOAN_FETCH}&format=json`;
          docs = await logged(
            `인기 대출 ${lib.libCode}`,
            1,
            async () => parse(docsResponse, await call(url), "인기 대출").response.docs,
          );
        } catch {
          skipped["응답 모양"] = (skipped["응답 모양"] ?? 0) + 1;
          continue;
        }
        visited.push(lib);
        // 받은 순서가 순위 순서다. 뺄 책을 세고 남은 책 중 상위 10권
        const kept = docs.filter((d) => {
          const reason = excludeReason(d.doc as BookDoc);
          if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
          return !reason;
        });
        const top = kept.slice(0, TOP_BOOKS);
        // 칸이 깨져 normalizeBook이 거를 책은 없는 것으로 센다
        if (!top.some((d) => bookDoc.safeParse(d.doc).success)) empty++;
        yield top.map((d): LibraryBookRow => ({ lib, doc: d.doc as BookDoc }));
      }
      // 모든 도서관이 오류면(키 만료·장애) 실패로 멈춘다
      if (batch.length > 0 && visited.length === 0) throw new Error("도서관 정보나루 인기 대출을 한 곳도 받지 못함");
      // 부가기호가 통째로 비거나 조건이 안 먹으면 책이 모두 내려간다. 저장 전에 멈춰 지난 책을 그대로 둔다
      if (visited.length >= MIN_VISITED_TO_JUDGE && empty > visited.length / 2) {
        // 멈추면 끝 보고를 남기지 않으므로 거른 이유별 수를 오류에 적는다
        const why = Object.entries(skipped).map(([reason, n]) => `${reason} ${n}`);
        throw new Error(
          `도서관 ${visited.length}곳 중 ${empty}곳에서 보여 줄 책이 0권 (거른 수: ${why.join(", ") || "없음"})`,
        );
      }
      const finished = stoppedAt === batch[batch.length - 1]?.libCode;
      const next = finished ? batchNext : stoppedAt;
      const report: CycleReport = { next, visited, listed, listFrom, listNext, skipped };
      ctx.report(report);
    },
    normalize: normalizeBook,
  };
}
