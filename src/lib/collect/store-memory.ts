// 메모리 저장소: 수집 흐름 단위 테스트용. Supabase 저장소와 같은 규칙으로 status를 다룬다
import { todayInSeoul } from "../format";
import type { CollectRun, ItemStore } from "./run";
import type { ItemDraft } from "./types";

export type MemoryItem = ItemDraft & {
  status: "visible" | "hidden" | "ended" | "gone" | "duplicate";
  listedOn: string;
  lastSeenAt: Date;
};

export function memoryStore() {
  const items = new Map<string, MemoryItem>();
  const runs: CollectRun[] = [];
  let lastSuccess: number | null = null;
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
    async lastSuccessCount() {
      return lastSuccess;
    },
    async saveRun(run, success) {
      runs.push(run);
      if (success) lastSuccess = run.received;
    },
  };
  return { store, items, runs };
}
