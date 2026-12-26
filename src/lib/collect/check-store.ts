// 원문 점검 대상을 Supabase에서 읽고 결과를 쓴다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../supabase/database.types";
import { todayInSeoul } from "../format";
import type { CheckStore, CheckTarget, FlagReason } from "./check-originals";
import { GOV24_ID } from "./sources/gov24";
import { LIBRARY_ID } from "./sources/library";
import { YOUTH_ID } from "./sources/youth";
import { check, supabaseStore } from "./store-supabase";

const RECHECK_DAYS = 7;

export function supabaseCheckStore(db: SupabaseClient<Database>, today = todayInSeoul()): CheckStore {
  const weekAgo = new Date(Date.parse(today) - RECHECK_DAYS * 86_400_000).toISOString().slice(0, 10);
  // 오늘 이미 본 것은 빼고, 숨긴 것·지난번에 판정 못 한 것은 매일, 나머지는 7일마다
  const due = (flag: string) =>
    `checked_on.is.null,checked_on.lte.${weekAgo},and(checked_on.lt.${today},or(${flag},check_failures.gt.0))`;
  return {
    async targets() {
      const { data: items } = check(
        await db
          .from("items")
          .select("id, title, category, original_url, status, check_reason, check_has_title, check_failures")
          .in("status", ["visible", "flagged"])
          // 책은 도서관 누리집을 본다. 정부24·온통청년은 없는 사업에도 200을 주고 HTML에 제목이 없어 판정할 수 없다
          .not("source_id", "in", `(${LIBRARY_ID},${GOV24_ID},${YOUTH_ID})`)
          .or(`ends_on.is.null,ends_on.gte.${today}`)
          .or(due("status.eq.flagged"))
          // enum 순서에서 flagged가 마지막이라 내림차순이면 먼저 온다
          .order("status", { ascending: false })
          .order("check_failures", { ascending: false })
          .order("checked_on", { nullsFirst: true })
          .order("id")
          .limit(1000),
      );
      const { data: libraries } = check(
        await db
          .from("libraries")
          .select(
            "lib_code, name, homepage, source_homepage, homepage_dead, check_failures, book_holdings!inner(lib_code)",
          )
          .or(due("homepage_dead.is.true"))
          .order("homepage_dead", { ascending: false })
          .order("check_failures", { ascending: false })
          .order("checked_on", { nullsFirst: true })
          .order("lib_code")
          .limit(1, { referencedTable: "book_holdings" })
          .limit(1000),
      );
      return [
        ...(items ?? []).map(
          (r): CheckTarget => ({
            kind: "item",
            id: r.id,
            title: r.title,
            url: r.original_url,
            category: r.category,
            flagged: r.status === "flagged",
            reason: r.check_reason as FlagReason | null,
            hasTitle: r.check_has_title,
            failures: r.check_failures,
          }),
        ),
        ...(libraries ?? []).map(
          (r): CheckTarget => ({
            kind: "library",
            id: r.lib_code,
            title: r.name,
            url: r.homepage,
            sourceHomepage: r.source_homepage,
            flagged: r.homepage_dead,
            reason: r.homepage_dead ? "링크 죽음" : null,
            hasTitle: false,
            failures: r.check_failures,
          }),
        ),
      ];
    },

    async save(t, r) {
      const common = { checked_on: today, check_failures: r.failures };
      if (t.kind === "library") {
        check(
          await db
            .from("libraries")
            .update({
              ...common,
              homepage_dead: r.flagged,
              source_homepage: t.sourceHomepage ?? t.url,
              homepage: r.homepage ?? t.url,
            })
            .eq("lib_code", t.id)
            .eq("homepage", t.url),
        );
        return;
      }
      check(
        await db
          .from("items")
          .update({
            ...common,
            check_reason: r.reason,
            check_has_title: r.hasTitle,
            ...(r.flagged === t.flagged ? {} : { status: r.flagged ? "flagged" : "visible" }),
          })
          .eq("id", t.id)
          // 점검하는 사이 주소가 바뀌었으면 옛 주소의 결과를 쓰지 않는다
          .eq("original_url", t.url)
          // 점검하는 사이 사람이 숨기거나 끝난 항목은 건드리지 않는다
          .eq("status", t.flagged ? "flagged" : "visible"),
      );
    },

    async finish() {
      const { data } = check(await db.rpc("refresh_book_links"));
      check(await db.rpc("mark_duplicates"));
      return data ?? 0;
    },

    saveRun: (run) => supabaseStore(db).saveRun(run, true),
  };
}
