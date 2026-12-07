// 메모리 저장소: 수집 흐름 단위 테스트용. Supabase 저장소와 같은 규칙으로 status를 다룬다
import { todayInSeoul } from "../format";
import type { CollectRun, ItemStore } from "./run";
import type { ItemDraft, Library } from "./types";

export type MemoryItem = ItemDraft & {
  status: "visible" | "hidden" | "ended" | "gone" | "duplicate";
  listedOn: string;
  lastSeenAt: Date;
  /** 책만: 소장 도서관들의 시·군·구(DB items.holding_sigungu_codes) */
  holdingSigunguCodes?: string[];
};

export function memoryStore() {
  const items = new Map<string, MemoryItem>();
  const runs: CollectRun[] = [];
  let lastSuccess: number | null = null;
  // 책: 도서관, 소장 줄(책 id → 도서관 코드 → 순위), 바퀴 자리
  const libraries = new Map<string, Library>();
  const holdings = new Map<string, Map<string, number>>();
  const cursors = new Map<string, string | null>();
  const key = (sourceId: string, id: string) => `${sourceId}/${id}`;

  const store: ItemStore = {
    async existing(sourceId) {
      const map = new Map<string, unknown>();
      for (const [k, item] of items) {
        if (k.startsWith(`${sourceId}/`)) map.set(item.sourceItemId, item.raw);
      }
      return map;
    },
    async write(sourceId, { insert, update, seen }, now, today) {
      for (const d of insert) {
        items.set(key(sourceId, d.sourceItemId), {
          ...d,
          listedOn: d.listedOn ?? today,
          status: "visible",
          lastSeenAt: now,
        });
      }
      for (const d of update) {
        const before = items.get(key(sourceId, d.sourceItemId));
        if (!before) continue;
        items.set(key(sourceId, d.sourceItemId), { ...before, ...d, listedOn: d.listedOn ?? before.listedOn });
      }
      for (const id of seen) {
        const item = items.get(key(sourceId, id));
        if (!item) continue;
        if (item.lastSeenAt < now) item.lastSeenAt = now;
        if (item.status === "gone") item.status = "visible";
      }
    },
    async markEnded(sourceId, today) {
      let n = 0;
      for (const [k, item] of items) {
        if (
          k.startsWith(`${sourceId}/`) &&
          (item.status === "visible" || item.status === "duplicate") &&
          item.endsOn &&
          item.endsOn < today
        ) {
          item.status = "ended";
          n++;
        }
      }
      return n;
    },
    async markGone(sourceId, seenBefore) {
      let n = 0;
      for (const [k, item] of items) {
        if (
          k.startsWith(`${sourceId}/`) &&
          (item.status === "visible" || item.status === "duplicate") &&
          item.lastSeenAt < seenBefore
        ) {
          item.status = "gone";
          n++;
        }
      }
      return n;
    },
    // DB 함수 mark_duplicates()와 같은 규칙. 먼저 받은 순서 = Map에 넣은 순서
    async markDuplicates() {
      const today = todayInSeoul();
      const groups = new Map<string, MemoryItem[]>();
      for (const [k, item] of items) {
        if (item.status !== "visible" && item.status !== "duplicate") continue;
        if (item.endsOn && item.endsOn < today) continue;
        const g =
          item.startsOn && item.sigunguCode
            ? `${item.title.toLowerCase().replace(/\s+/g, "")}|${item.startsOn}|${item.sigunguCode}`
            : k;
        groups.set(g, [...(groups.get(g) ?? []), item]);
      }
      for (const group of groups.values()) {
        const keep = group.find((i) => i.imageUrl) ?? group[0];
        for (const item of group) item.status = item === keep ? "visible" : "duplicate";
      }
    },
    async cursor(sourceId) {
      return cursors.get(sourceId) ?? null;
    },
    // DB 함수 sync_book_holdings()와 같은 규칙
    async syncHoldings(sourceId, { report, holdings: rows }) {
      for (const lib of report.visited) libraries.set(lib.libCode, lib);
      const active = new Set(report.active);
      const visited = new Set(report.visited.map((l) => l.libCode));
      for (const code of [...libraries.keys()]) if (!active.has(code)) libraries.delete(code);
      for (const libs of holdings.values())
        for (const code of [...libs.keys()]) if (visited.has(code) || !active.has(code)) libs.delete(code);
      for (const h of rows) {
        if (!libraries.has(h.libCode) || !items.has(key(sourceId, h.sourceItemId))) continue;
        const libs = holdings.get(h.sourceItemId) ?? new Map<string, number>();
        libs.set(h.libCode, Math.min(h.rank, libs.get(h.libCode) ?? h.rank));
        holdings.set(h.sourceItemId, libs);
      }
      let gone = 0;
      for (const [k, item] of items) {
        if (!k.startsWith(`${sourceId}/`)) continue;
        const codes = [...(holdings.get(item.sourceItemId)?.keys() ?? [])];
        item.holdingSigunguCodes = [...new Set(codes.map((c) => libraries.get(c)?.sigunguCode ?? ""))].sort();
        if (codes.length === 0 && (item.status === "visible" || item.status === "duplicate")) {
          item.status = "gone";
          gone++;
        } else if (codes.length > 0 && item.status === "gone") item.status = "visible";
      }
      cursors.set(sourceId, report.next);
      return gone;
    },
    async lastSuccessCount() {
      return lastSuccess;
    },
    async saveRun(run, success) {
      runs.push(run);
      if (success) lastSuccess = run.received;
    },
  };
  return { store, items, runs, libraries, holdings, cursors };
}
