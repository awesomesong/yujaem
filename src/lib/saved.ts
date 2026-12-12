// 저장함 규칙(DESIGN.md Layout 저장함). 서버·클라이언트가 함께 쓰는 순수 함수
import type { FeedItem } from "./item";

export type SavedSort = "ending" | "recent";
export type SavedEntry = { item: FeedItem; savedAt: string; gone: boolean };

export const parseSort = (value: unknown): SavedSort => (value === "recent" ? "recent" : "ending");

/** 끝남: 끝나는 날이 오늘보다 앞이거나, 출처에서 끝났거나 사라진 항목 */
const isEnded = (e: SavedEntry, today: string) => e.gone || (e.item.endsOn !== null && e.item.endsOn < today);

/** 진행 중과 끝난 항목으로 나눈다. 진행 중: 종료 임박순(상시는 맨 뒤) 또는 최근 저장순. 끝난 항목: 최근 저장순 */
export function splitSaved(entries: SavedEntry[], today: string, sort: SavedSort) {
  const recent = (a: SavedEntry, b: SavedEntry) => b.savedAt.localeCompare(a.savedAt);
  const ending = (a: SavedEntry, b: SavedEntry) => {
    const x = a.item.endsOn ?? "9999-12-31";
    const y = b.item.endsOn ?? "9999-12-31";
    return x === y ? recent(a, b) : x.localeCompare(y);
  };
  const ongoing = entries.filter((e) => !isEnded(e, today)).sort(sort === "recent" ? recent : ending);
  const ended = entries.filter((e) => isEnded(e, today)).sort(recent);
  return { ongoing: ongoing.map((e) => e.item), ended: ended.map((e) => e.item) };
}

const SITE = "http://site.invalid";

/** 로그인 뒤 돌아갈 주소: 우리 사이트 안 경로만. URL 파서가 지우는 탭·줄바꿈, `\`, `/..//호스트`처럼
 * 풀고 나면 `//호스트`가 되는 값도 막도록 파서로 정리한 결과(경로 + 쿼리)를 돌려준다 */
export function safeNext(value: unknown): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: 제어 문자를 거절하려는 검사
  if (typeof value !== "string" || !value.startsWith("/") || /[\u0000-\u001F\u007F\\]/.test(value)) return "/";
  try {
    const url = new URL(value, SITE);
    const path = `${url.pathname}${url.search}`;
    return url.origin === SITE && !path.startsWith("//") ? path : "/";
  } catch {
    return "/";
  }
}

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);

/** 주소에 쿼리 하나를 붙이거나 바꾼다(`/?region=11` + saved=1) */
export function withParam(path: string, key: string, value: string) {
  const url = new URL(path, "http://x");
  url.searchParams.set(key, value);
  return `${url.pathname}${url.search}`;
}
