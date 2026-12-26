// 원문 점검 한 번: 원문을 열어 링크가 죽었거나 요금이 적힌 항목을 숨기고, 숨긴 것이 괜찮아지면 되돌린다
// 규칙은 docs/tech/collection.md 1절 '원문 점검', 근거는 research/original-link-check/report.md
import type { CategorySlug } from "../categories";
import { type Alert, MAX_EXAMPLES } from "./alert";
import { classifyFee, letters } from "./free-rules";
import { mapLimit } from "./http";
import type { CollectRun } from "./run";
import { plainText } from "./text";

const ORIGINAL_CHECK_ID = "original-check";

const HOSTS = 10; // 동시에 여는 누리집 수. 같은 누리집은 하나씩 차례로 부른다
const GAP_MS = 1000;
const BUDGET_MS = 240_000;
const TIMEOUT_MS = 15_000;
const ALERT_FAILURES = 3;

/** 점검 사유(items.check_reason). '유료 체험'은 숨기지 않고 딱지로 보인다(feed.ts toFeedItem) */
export type FlagReason = "링크 죽음" | "유료 문구" | "유료 체험";
export type CheckTarget = {
  kind: "item" | "library";
  id: string;
  title: string;
  url: string;
  /** 도서관 점검 때 정보나루가 준 주소. 첫 점검 전에는 null */
  sourceHomepage?: string | null;
  /** 여행·나들이는 원문에 체험 요금만 있으면 숨기지 않는다(출처가 이미 무료라고 한 항목만 저장돼 있다) */
  category?: CategorySlug;
  flagged: boolean;
  reason?: FlagReason | null;
  /** 지난 점검에서 원문의 대표 제목이 항목 제목과 맞았는지 */
  hasTitle: boolean;
  /** 판정하지 못한 점검이 이어진 수 */
  failures: number;
};
type CheckResult = {
  flagged: boolean;
  reason: FlagReason | null;
  hasTitle: boolean;
  failures: number;
  homepage?: string;
};

/** 저장소. 실제는 check-store.ts, 테스트는 메모리 */
export interface CheckStore {
  /** 오늘 볼 대상. 숨긴 것 → 지난번에 판정 못 한 것 → 안 본 것 → 오래된 것 순 */
  targets(): Promise<CheckTarget[]>;
  save(target: CheckTarget, result: CheckResult): Promise<void>;
  /** 열리는 도서관이 없는 책을 숨기고(되면 되돌리고) 겹침을 다시 정한다. 새로 숨긴 책 수 */
  finish(): Promise<number>;
  saveRun(run: CollectRun): Promise<void>;
}

type Original =
  | { state: "ok"; html: string; noContent?: number }
  | { state: "dead"; status?: number }
  | { state: "unknown"; issue: string; connection?: boolean };

function failure(error: unknown): Original {
  const code = (error as { cause?: { code?: string } } | null)?.cause?.code ?? "";
  if (code === "ENOTFOUND") return { state: "dead" };
  if (/CERT|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED/.test(code)) return { state: "unknown", issue: "인증서 오류" };
  const timeout = (error instanceof Error && error.name === "TimeoutError") || /TIMEOUT|ETIMEDOUT/.test(code);
  if (timeout) return { state: "unknown", issue: "시간 초과", connection: true };
  if (["ECONNRESET", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "UND_ERR_SOCKET"].includes(code)) {
    return { state: "unknown", issue: `연결 실패: ${code}`, connection: true };
  }
  return { state: "unknown", issue: code === "EAI_AGAIN" ? "주소 조회 실패" : "요청 실패" };
}

/** 원문 열기. 404·410과 없는 주소만 죽은 링크다. 403·5xx·시간 초과는 점검만 막힌 것일 수 있어 판정하지 않는다 */
export async function readOriginal(url: string, fetcher: typeof fetch = fetch): Promise<Original> {
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return { state: "unknown", issue: "잘못된 주소" };
  try {
    const res = await fetcher(url, {
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 204 || res.status === 205) return { state: "ok", html: "", noContent: res.status };
    if (!res.ok) {
      // 헤더로 확인한 상태를 본문 정리 중의 오류로 덮지 않는다.
      await res.body?.cancel().catch(() => {});
      return res.status === 404 || res.status === 410
        ? { state: "dead", status: res.status }
        : { state: "unknown", issue: String(res.status) };
    }
    if (!res.headers.get("content-type")?.includes("html")) {
      await res.body?.cancel();
      return { state: "ok", html: "" };
    }
    return { state: "ok", html: decodeHtml(await res.arrayBuffer(), res.headers.get("content-type") ?? "") };
  } catch (e) {
    return failure(e);
  }
}

/** 도서관만: 연결 실패면 HTTPS, 404면 경로 끝 / → 첫 화면 순으로 한 단계씩 옮긴다. */
function nextHomepage(url: string, page: Original) {
  if (page.state === "unknown" && page.connection && /^http:/i.test(url)) return url.replace(/^http:/i, "https:");
  if (page.state !== "dead" || page.status !== 404) return;
  const next = new URL(url);
  if (next.pathname.endsWith("/")) return next.pathname !== "/" || next.search ? `${next.origin}/` : undefined;
  next.pathname += "/";
  return next.href;
}

/** 공공 누리집에는 EUC-KR이 남아 있다. 응답 머리, 없으면 문서 앞부분의 charset을 따른다 */
function decodeHtml(body: ArrayBuffer, contentType: string) {
  const charset = /charset=["']?([\w-]+)/i;
  const name =
    charset.exec(contentType)?.[1] ?? charset.exec(new TextDecoder("latin1").decode(body.slice(0, 4096)))?.[1];
  try {
    return new TextDecoder(name ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}

/** 페이지 대표 제목(<title>, h1~h4, og:title)에 항목 제목이 있는지. 여러 항목이 섞인 목록·기관 첫 화면을 거른다 */
function isPageOf(html: string, title: string) {
  const heads = html.match(/<(title|h[1-4])\b[^>]*>[\s\S]*?<\/\1>|<meta\b[^>]*og:title[^>]*>/gi) ?? [];
  const want = letters(title);
  return (
    want !== "" &&
    heads.some((h) => letters(/^<meta/i.test(h) ? (/content=["']([^"']*)/i.exec(h)?.[1] ?? "") : h).includes(want))
  );
}

/** 원문 본문 글의 요금 판정(free-rules.ts classifyFee). 스크립트·스타일·주석은 빼고 본다 */
const pageFee = (html: string) =>
  classifyFee(plainText(html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ")));

function judge(t: CheckTarget, page: Original): CheckResult {
  const now = { flagged: t.flagged, reason: t.reason ?? null, hasTitle: t.hasTitle, failures: 0 };
  if (page.state === "unknown") return { ...now, failures: t.failures + 1 };
  if (page.state === "dead") return { ...now, flagged: true, reason: "링크 죽음" };
  if (t.kind === "library") return { ...now, flagged: false, reason: null };
  const hasTitle = isPageOf(page.html, t.title);
  const fee = hasTitle ? pageFee(page.html) : "무료";
  const experienceOnly = fee === "유료 체험" && t.category === "travel";
  if (fee !== "무료" && !experienceOnly) return { ...now, flagged: true, reason: "유료 문구", hasTitle };
  // 200이어도 있던 제목이 없으면 오류 화면일 수 있어 숨김·'유료 체험' 사유를 그대로 둔다
  if ((t.flagged || t.reason === "유료 체험") && t.hasTitle && !hasTitle) return now;
  return { ...now, flagged: false, reason: experienceOnly ? "유료 체험" : null, hasTitle };
}

type Hit = Pick<CheckTarget, "kind" | "title" | "url"> & {
  reason: FlagReason | null;
  issue?: string;
  previous?: string;
};

type ReadPage = (url: string) => Promise<Original | undefined>;

async function checkLibrary(t: CheckTarget, read: ReadPage, listed: Set<string>) {
  const source = t.sourceHomepage ?? t.url;
  async function open(address: string): Promise<Original | undefined> {
    const response = await read(address);
    if (response?.state === "ok" && response.noContent) return { state: "unknown", issue: String(response.noContent) };
    return response;
  }
  const first = await open(source);
  if (!first) return;
  if (first.state === "ok") return { page: first, address: source };
  const original = source === t.url ? first : await open(t.url);
  if (!original) return;
  let page = original;
  let address = t.url;
  while (true) {
    const next = nextHomepage(address, page);
    if (!next) break;
    const retry = await open(next);
    if (!retry) return;
    address = next;
    page = retry;
  }
  // 경로를 버리고 첫 화면으로 갈 때는 일반 기관 홈페이지를 걸러낸다.
  if (page.state === "ok") {
    const home = new URL(address);
    const atRoot = home.pathname === "/" && !home.search;
    const start = URL.parse(source);
    const sourceIsRoot = start?.pathname === "/" && !start.search;
    if (!atRoot || sourceIsRoot || (page.html ? isPageOf(page.html, "도서관") : listed.has(address))) {
      return { page, address };
    }
    if (address === t.url) return { page: first, address: source };
  }
  // 추측한 주소의 실패는 저장 주소의 404를 지우거나 연결 장애를 죽음으로 바꾸지 않는다.
  if (first.state === "unknown" && original.state === "dead") return { page: first, address: source };
  if (original.state === "unknown" && page.state === "unknown") return { page, address };
  return { page: original, address: t.url };
}
export type CheckReport = {
  checked: number;
  flagged: Hit[];
  restored: Hit[];
  changed: Hit[];
  /** 이번에 판정 못 한 수 */
  unknown: number;
  /** 판정 못 한 점검이 오늘로 3번 이어진 것 */
  stuck: Hit[];
  hiddenBooks: number;
};

export async function checkOriginals(
  store: CheckStore,
  {
    fetcher = fetch,
    alert,
    dry = false,
    clock = Date.now,
    gapMs = GAP_MS,
    budgetMs = BUDGET_MS,
  }: {
    fetcher?: typeof fetch;
    alert?: Alert;
    /** 결과만 돌려주고 저장·알림을 하지 않는다 */
    dry?: boolean;
    clock?: () => number;
    gapMs?: number;
    budgetMs?: number;
  } = {},
): Promise<CheckReport> {
  const startedAt = new Date();
  const until = clock() + budgetMs;
  const report: CheckReport = {
    checked: 0,
    flagged: [],
    restored: [],
    changed: [],
    unknown: 0,
    stuck: [],
    hiddenBooks: 0,
  };
  let items = 0;

  // 누리집 → 주소 → 그 주소를 쓰는 대상들
  const hosts = new Map<string, Map<string, CheckTarget[]>>();
  const listed = new Set<string>();
  for (const t of await store.targets()) {
    if (t.kind === "library") listed.add(t.sourceHomepage ?? t.url);
    const host = hostOf(t.url);
    const urls = hosts.get(host) ?? new Map<string, CheckTarget[]>();
    urls.set(t.url, [...(urls.get(t.url) ?? []), t]);
    hosts.set(host, urls);
  }

  await mapLimit([...hosts.values()], HOSTS, async (urls) => {
    const pages = new Map<string, Original>();
    async function read(url: string) {
      const cached = pages.get(url);
      if (cached) return cached;
      if (pages.size && gapMs) await new Promise((r) => setTimeout(r, gapMs));
      if (clock() >= until) return;
      const page = await readOriginal(url, fetcher);
      pages.set(url, page);
      return page;
    }
    for (const [url, targets] of urls) {
      for (const t of targets) {
        const checked =
          t.kind === "library" ? await checkLibrary(t, read, listed) : { page: await read(url), address: url };
        if (!checked?.page) return;
        const { page, address } = checked;
        const result = judge(t, page);
        if (page.state === "ok" && address !== url) result.homepage = address;
        const hit = { kind: t.kind, title: t.title, url: address, reason: result.reason };
        if (result.homepage) report.changed.push({ ...hit, previous: url });
        report.checked++;
        if (t.kind === "item") items++;
        if (page.state === "unknown") {
          report.unknown++;
          // 새 점검 전부터 이미 세 번 이상 실패한 도서관도 처음 한 번은 이유를 알린다.
          const overdue = t.sourceHomepage === null && t.failures >= ALERT_FAILURES;
          if (result.failures === ALERT_FAILURES || overdue) report.stuck.push({ ...hit, issue: page.issue });
        }
        if (result.flagged && !t.flagged) report.flagged.push(hit);
        if (!result.flagged && t.flagged) report.restored.push({ ...hit, reason: t.reason ?? null });
        if (!dry) await store.save(t, result);
      }
      // 처리한 행사 본문은 보관하지 않는다. 도서관 첫 화면 판정에만 본문이 다시 필요하다.
      const done = pages.get(url);
      if (done?.state === "ok" && new URL(url).pathname !== "/") pages.set(url, { ...done, html: "" });
    }
  });
  if (dry) return report;

  report.hiddenBooks = await store.finish();
  const count = (reason: FlagReason) => report.flagged.filter((h) => h.kind === "item" && h.reason === reason).length;
  const dead = count("링크 죽음");
  const paid = count("유료 문구");
  await store.saveRun({
    sourceId: ORIGINAL_CHECK_ID,
    startedAt,
    finishedAt: new Date(),
    // 정확도 = 1 − (링크 죽음 + 유료 문구) ÷ received. 도서관은 세지 않는다
    received: items,
    free: items - dead - paid,
    inserted: 0,
    updated: report.restored.length,
    rejected: { "링크 죽음": dead, "유료 문구": paid },
    markedEnded: 0,
    markedGone: 0,
    brokenText: [],
    callIssues: [],
    error: null,
  });

  const text = checkMessage(report);
  if (alert && text) {
    try {
      for (const message of text) await alert(message);
    } catch (e) {
      console.error("원문 점검 알림 실패", e);
    }
  }
  return report;
}

const hostOf = (url: string) => (URL.canParse(url) ? new URL(url).host : url);

/** 새로 바뀐 것이 없으면 null */
function checkMessage({ flagged, restored, changed, stuck, hiddenBooks }: CheckReport) {
  const part = (name: string, hits: Hit[], limit = MAX_EXAMPLES) => {
    if (hits.length === 0) return [];
    const byHost = new Map<string, number>();
    for (const h of hits) byHost.set(hostOf(h.url), (byHost.get(hostOf(h.url)) ?? 0) + 1);
    const hosts = [...byHost].sort((a, b) => b[1] - a[1]).slice(0, MAX_EXAMPLES);
    return [
      `${name} ${hits.length}건: ${hosts.map(([host, n]) => `${host} ${n}건`).join(", ")}`,
      ...hits
        .slice(0, limit)
        .map(
          (h) =>
            `• ${h.reason ? `[${h.reason}] ` : ""}${h.title}${h.issue ? ` (${h.issue})` : ""} ${h.previous ? `${h.previous} → ` : ""}${h.url}`,
        ),
    ];
  };
  const lines = [
    ...part(
      "숨긴 항목",
      flagged.filter((h) => h.kind === "item"),
    ),
    ...part(
      "누리집이 없어 뺀 도서관",
      flagged.filter((h) => h.kind === "library"),
    ),
    ...(hiddenBooks ? [`열리는 도서관이 없어 숨긴 책 ${hiddenBooks}권`] : []),
    ...part("다시 보이는 항목·도서관", restored),
    ...part("주소가 바뀐 도서관", changed, changed.length),
    ...part("3번 이어서 열지 못함(직접 열어 보기)", stuck, stuck.length),
  ];
  if (!lines.length) return null;
  const messages: string[] = [];
  let message = "[유잼 원문 점검]";
  for (const line of lines) {
    if (message.length + line.length > 12000) {
      messages.push(message);
      message = "[유잼 원문 점검 계속]";
    }
    message += `\n${line}`;
  }
  return [...messages, message];
}
