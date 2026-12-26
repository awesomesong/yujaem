// Supabase 저장소: 수집 작업에서만, 비밀 키(service role, RLS를 건너뜀)로 쓴다
// https://supabase.com/docs/guides/api/api-keys · https://supabase.com/docs/reference/javascript/upsert
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../../supabase/database.types";
import type { CollectRun, ItemStore } from "./run";
import type { ItemDraft, Library, RegionCodeLookup, RegionHit, RegionLookup } from "./types";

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
  is_nationwide: d.isNationwide ?? false,
  period_unclear: d.periodUnclear ?? false,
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
/** 도서관 목록을 읽는 한 번의 줄 수. supabase/config.jsonc api.max_rows(1000) 이하 */
const LIBRARY_READ = 1000;
function chunks<T>(list: T[], size = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

export function supabaseStore(db: SupabaseClient<Database>): ItemStore {
  return {
    async uploadRaw(path, data) {
      const { error } = await db.storage.from("raw-data").upload(path, data, {
        contentType: path.endsWith(".gz") ? "application/gzip" : "application/json",
        upsert: false,
      });
      // check()는 상태 코드를 버린다. 원본 집계에서는 오류 문구 대신 HTTP 상태만 쓴다.
      if (error) throw error;
    },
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
      // 바뀐 항목: status는 여기서 넣지 않는다(사람이 숨긴 항목이 다시 보이지 않게)
      for (const d of update) {
        check(
          await db
            .from("items")
            .update({
              ...columns(d),
              ...(d.listedOn ? { listed_on: d.listedOn } : {}),
              updated_at: nowIso,
              // 주소나 요금이 바뀌었을 수 있어 다음 원문 점검에서 바로 다시 본다. 그때까지 기관 누리집 버튼도 숨는다(feed-db.ts getItem)
              checked_on: null,
            })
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
        // 끝난 뒤 출처가 기간을 늘린 항목도 되살린다. 위에서 날짜를 고친 뒤라 저장된 ends_on으로 본다
        check(
          await db
            .from("items")
            .update({ status: "visible" })
            .eq("source_id", sourceId)
            .eq("status", "ended")
            .or(`ends_on.is.null,ends_on.gte.${today}`)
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
          // 원문 점검에 걸린 flagged도: 남겨 두면 원문이 돌아올 때 사라진 항목이 다시 보인다
          .in("status", ["visible", "duplicate", "flagged"])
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
          // 원문 점검에 걸린 flagged도: 남겨 두면 원문이 돌아올 때 사라진 항목이 다시 보인다
          .in("status", ["visible", "duplicate", "flagged"])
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

    // 저장해 둔 도서관 목록(max_rows 1000을 넘으므로 쪽으로 나눠 읽는다)과 이어 받을 목록 쪽
    async libraryList(sourceId) {
      const { data: cursor } = check(
        await db.from("source_cursors").select("list_page").eq("source_id", sourceId).maybeSingle(),
      );
      const libraries: Library[] = [];
      for (let from = 0; ; from += LIBRARY_READ) {
        const { data } = check(
          await db
            .from("libraries")
            .select("lib_code, name, sido_code, sigungu_code, homepage")
            .order("lib_code")
            .range(from, from + LIBRARY_READ - 1),
        );
        for (const l of data ?? [])
          libraries.push({
            libCode: l.lib_code,
            name: l.name,
            sidoCode: l.sido_code.trim(),
            sigunguCode: l.sigungu_code.trim(),
            homepage: l.homepage,
          });
        if ((data ?? []).length < LIBRARY_READ) break;
      }
      return { libraries, page: cursor?.list_page ?? 1 };
    },

    // 도서관 목록(마이그레이션 20261213000000_library_list.sql) → 소장 줄(20261212000000_books.sql), 각각 한 트랜잭션.
    // 뒤의 것이 실패하면 지운 도서관이 items의 소장 지역에 다음 성공 실행까지 남는다(잃는 데이터는 없다).
    // 도서관은 목록에서만 넣고 고친다: 인기 대출을 불렀다고 '목록에서 본 때'를 바꾸지 않게 p_libraries는 비운다
    async syncHoldings(sourceId, { report, holdings }) {
      const { data: active } = check(
        await db.rpc("sync_library_list", {
          p_source_id: sourceId,
          p_from: report.listFrom,
          p_libraries: report.listed.map((l) => ({
            lib_code: l.libCode,
            name: l.name,
            sido_code: l.sidoCode,
            sigungu_code: l.sigunguCode,
            homepage: l.homepage,
          })),
          ...(report.listNext ? { p_next: report.listNext } : {}),
        }),
      );
      // 빈 배열을 넘기면 sync_book_holdings가 도서관을 모두 지우므로 받지 못했으면 멈춘다
      if (!active) throw new Error("sync_library_list가 도서관 목록을 돌려주지 않음");
      const { data } = check(
        await db.rpc("sync_book_holdings", {
          p_source_id: sourceId,
          p_visited: report.visited.map((l) => l.libCode),
          p_active: active,
          p_libraries: [],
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

    async lastUnclearFees(sourceId) {
      const { data } = check(
        await db
          .from("collect_runs")
          .select("unclear_fees")
          .eq("source_id", sourceId)
          .is("error", null)
          .order("id", { ascending: false })
          .limit(1)
          .maybeSingle(),
      );
      return data?.unclear_fees ?? [];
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
          call_issues: run.callIssues,
          unclear_fees: run.unclearFees ?? [],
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
