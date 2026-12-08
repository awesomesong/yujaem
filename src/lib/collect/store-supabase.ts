// Supabase 저장소: 수집 작업에서만, 비밀 키(service role, RLS를 건너뜀)로 쓴다
// https://supabase.com/docs/guides/api/api-keys · https://supabase.com/docs/reference/javascript/upsert
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../../supabase/database.types";
import type { CollectRun, ItemStore } from "./run";
import type { ItemDraft, RegionCodeLookup, RegionHit, RegionLookup } from "./types";

const columns = (d: ItemDraft) => ({
  category: d.category,
  title: d.title,
  creator_text: d.creatorText,
  starts_on: d.startsOn,
  ends_on: d.endsOn,
  apply_ends_on: d.applyEndsOn,
  time_text: d.timeText,
  place_name: d.placeName,
  address: d.address,
  sido_code: d.sidoCode,
  sigungu_code: d.sigunguCode,
  is_online: d.isOnline,
  lat: d.lat,
  lng: d.lng,
  target_text: d.targetText,
  conditions: d.conditions,
  free_basis: d.freeBasis,
  original_url: d.originalUrl,
  original_site: d.originalSite,
  image_url: d.imageUrl,
  image_license: d.imageLicense,
  raw: d.raw as NonNullable<Json>,
});

const CHUNK = 500;
// .in()은 id를 주소에 넣는다. 24자 해시 id 500개는 주소가 너무 길어 거부된다(2026-12-07 'URI too long', 평생학습)
const ID_CHUNK = 150;
function chunks<T>(list: T[], size = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

export function supabaseStore(db: SupabaseClient<Database>): ItemStore {
  return {
    async existing(sourceId) {
      const map = new Map<string, unknown>();
      for (let from = 0; ; from += 1000) {
        const { data } = check(
          await db
            .from("items")
            .select("source_item_id, raw")
            .eq("source_id", sourceId)
            .order("source_item_id")
            .range(from, from + 999),
        );
        for (const row of data ?? []) map.set(row.source_item_id, row.raw);
        if (!data || data.length < 1000) return map;
      }
    },

    async write(sourceId, { insert, update, seen }, now, today) {
      const nowIso = now.toISOString();
      for (const part of chunks(insert)) {
        check(
          // 같은 출처를 동시에 두 번 돌려도 겹치지 않게, 이미 있으면 건너뛴다
          await db.from("items").upsert(
            part.map((d) => ({
              ...columns(d),
              source_id: sourceId,
              source_item_id: d.sourceItemId,
              listed_on: d.listedOn ?? today,
              first_seen_at: nowIso,
              last_seen_at: nowIso,
              updated_at: nowIso,
            })),
            { onConflict: "source_id,source_item_id", ignoreDuplicates: true },
          ),
        );
      }
      // 바뀐 항목: status는 넣지 않는다(사람이 숨긴 항목이 다시 보이지 않게)
      for (const d of update) {
        check(
          await db
            .from("items")
            .update({ ...columns(d), ...(d.listedOn ? { listed_on: d.listedOn } : {}), updated_at: nowIso })
            .eq("source_id", sourceId)
            .eq("source_item_id", d.sourceItemId),
        );
      }
      for (const part of chunks(seen, ID_CHUNK)) {
        check(
          await db
            .from("items")
            .update({ last_seen_at: nowIso })
            .eq("source_id", sourceId)
            .in("source_item_id", part)
            // 앞으로만 옮긴다: 겹쳐 돈 더 이른 실행이 늦게 써도 뒤 실행의 '사라진 것 내리기'에 걸리지 않게
            .lt("last_seen_at", nowIso),
        );
        // 출처에서 사라졌다가 다시 나온 항목은 되살린다
        check(
          await db
            .from("items")
            .update({ status: "visible" })
            .eq("source_id", sourceId)
            .eq("status", "gone")
            .in("source_item_id", part),
        );
      }
    },

    async markEnded(sourceId, today) {
      const { data } = check(
        await db
          .from("items")
          .update({ status: "ended" })
          .eq("source_id", sourceId)
          // 겹쳐 숨은 duplicate도: 남겨 두면 보이던 쪽이 빠질 때 이미 끝나거나 사라진 항목이 돌아온다
          .in("status", ["visible", "duplicate"])
          .lt("ends_on", today)
          .select("id"),
      );
      return data?.length ?? 0;
    },

    async markGone(sourceId, seenBefore) {
      const { data } = check(
        await db
          .from("items")
          .update({ status: "gone" })
          .eq("source_id", sourceId)
          // 겹쳐 숨은 duplicate도: 남겨 두면 보이던 쪽이 빠질 때 이미 끝나거나 사라진 항목이 돌아온다
          .in("status", ["visible", "duplicate"])
          .lt("last_seen_at", seenBefore.toISOString())
          .select("id"),
      );
      return data?.length ?? 0;
    },

    async markDuplicates() {
      check(await db.rpc("mark_duplicates"));
    },

    async cursor(sourceId) {
      const { data } = check(
        await db.from("source_cursors").select("next_page").eq("source_id", sourceId).maybeSingle(),
      );
      return data?.next_page ?? null;
    },

    // 한 트랜잭션으로(DB 함수, 마이그레이션 20261212000000_books.sql)
    async syncHoldings(sourceId, { report, holdings }) {
      const { data } = check(
        await db.rpc("sync_book_holdings", {
          p_source_id: sourceId,
          p_visited: report.visited.map((l) => l.libCode),
          p_active: report.active,
          p_libraries: report.visited.map((l) => ({
            lib_code: l.libCode,
            name: l.name,
            sido_code: l.sidoCode,
            sigungu_code: l.sigunguCode,
            homepage: l.homepage,
          })),
          p_holdings: holdings.map((h) => ({ isbn: h.sourceItemId, lib_code: h.libCode, rank: h.rank })),
          // 한 바퀴를 다 돌았으면 넘기지 않는다(기본값 null → 다음 실행은 처음부터)
          ...(report.next ? { p_next: report.next } : {}),
        }),
      );
      return data ?? 0;
    },

    async lastSuccessCount(sourceId) {
      const { data } = check(
        await db.from("source_cursors").select("last_success_count").eq("source_id", sourceId).maybeSingle(),
      );
      return data?.last_success_count ?? null;
    },

    async saveRun(run: CollectRun, success: boolean) {
      check(
        await db.from("collect_runs").insert({
          source_id: run.sourceId,
          started_at: run.startedAt.toISOString(),
          finished_at: run.finishedAt.toISOString(),
          received: run.received,
          free: run.free,
          inserted: run.inserted,
          updated: run.updated,
          rejected: run.rejected,
          marked_ended: run.markedEnded,
          marked_gone: run.markedGone,
          error: run.error,
        }),
      );
      if (success) {
        check(
          await db.from("source_cursors").upsert(
            {
              source_id: run.sourceId,
              last_success_at: run.finishedAt.toISOString(),
              last_success_count: run.received,
            },
            { onConflict: "source_id" },
          ),
        );
      }
    },
  };
}

/** regions 표를 한 번 읽어 출처 지역 글·코드 → regions 줄로 바꾸는 함수를 만든다 */
export async function loadRegions(
  db: SupabaseClient<Database>,
): Promise<{ region: RegionLookup; regionCode: RegionCodeLookup }> {
  const { data } = check(await db.from("regions").select("sido_code, sido_name, sigungu_code, aliases"));
  const byName = new Map<string, RegionHit>();
  const byCode = new Map<string, RegionHit>();
  for (const r of data ?? []) {
    const hit = { sidoCode: r.sido_code.trim(), sigunguCode: r.sigungu_code.trim() };
    byCode.set(hit.sigunguCode, hit);
    for (const alias of r.aliases as string[]) byName.set(`${r.sido_name}/${alias}`, hit);
  }
  return {
    region: (sido, gu) => byName.get(`${sido}/${gu.trim()}`) ?? null,
    regionCode: (code) => byCode.get(code) ?? null,
  };
}
