// 메모리 저장소: 수집 흐름 단위 테스트용. Supabase 저장소와 같은 규칙으로 status를 다룬다
import { todayInSeoul } from "../format";
import { PARTLY_PAID } from "../item";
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
  // 도서관 목록: 목록에서 마지막으로 본 때, 이어 받을 쪽, 이번 바퀴를 시작한 때
  const listedAt = new Map<string, Date>();
  let listPage: number | null = null;
  let lapStartedAt: Date | null = null;
  let prevLapStartedAt: Date | null = null;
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
        if (item.status === "ended" && (!item.endsOn || item.endsOn >= today)) item.status = "visible";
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
    // DB 함수 mark_duplicates()와 같은 규칙(취업 이름과 점검에 걸린 사본은 DB에서만, supabase/tests/job-duplicates·duplicates-follow-fee.test.sql). 먼저 받은 순서 = Map에 넣은 순서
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
        const partly = group.filter((i) => i.conditions.includes(PARTLY_PAID));
        const first = partly.length > 0 ? partly : group;
        const keep = first.find((i) => i.imageUrl) ?? first[0];
        for (const item of group) item.status = item === keep ? "visible" : "duplicate";
      }
    },
    async cursor(sourceId) {
      return cursors.get(sourceId) ?? null;
    },
    async libraryList() {
      return { libraries: [...libraries.values()], page: listPage ?? 1 };
    },
    // DB 함수 sync_library_list()·sync_book_holdings()와 같은 규칙
    async syncHoldings(sourceId, { report, holdings: rows }, now) {
      if (report.listFrom === 1) {
        prevLapStartedAt = lapStartedAt;
        lapStartedAt = now;
      }
      for (const lib of report.listed) {
        libraries.set(lib.libCode, lib);
        listedAt.set(lib.libCode, now);
      }
      // 한 실행에 받은 바퀴는 그 바퀴에 안 나온 도서관을, 여러 날에 걸친 바퀴는 두 바퀴 연속 안 나온 도서관을 지운다
      // (바퀴 도중 앞 순서 도서관이 빠지면 쪽이 당겨져 한 곳을 못 볼 수 있다)
      const since = report.listFrom === 1 ? lapStartedAt : prevLapStartedAt;
      if (report.listNext === null && since) {
        const lap = since;
        for (const code of [...libraries.keys()]) {
          if ((listedAt.get(code) ?? new Date(0)) < lap) {
            libraries.delete(code);
            listedAt.delete(code);
          }
        }
      }
      listPage = report.listNext;
      const visited = new Set(report.visited.map((l) => l.libCode));
      for (const libs of holdings.values())
        for (const code of [...libs.keys()]) if (visited.has(code) || !libraries.has(code)) libs.delete(code);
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
    async lastUnclearFees(sourceId) {
      return runs.findLast((r) => r.sourceId === sourceId && r.error === null)?.unclearFees ?? [];
    },
    async saveRun(run, success) {
      runs.push(run);
      if (success) lastSuccess = run.received;
    },
  };
  return { store, items, runs, libraries, holdings, cursors };
}
