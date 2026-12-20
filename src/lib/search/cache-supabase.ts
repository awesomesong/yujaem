// 검색 캐시 Supabase 구현. 서버(service role)만 쓴다(search_cache는 anon·authenticated 권한이 없다)
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../../supabase/database.types";
import type { AiInterpretation } from "./ai/types";
import type { SearchCache } from "./cache";

const KEEP_DAYS = 30;

export function supabaseCache(db: SupabaseClient<Database>): SearchCache {
  return {
    async get(key) {
      const { data, error } = await db
        .from("search_cache")
        .update({ last_used_at: new Date().toISOString() })
        .eq("key", key)
        .select("result")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data?.result as AiInterpretation | undefined) ?? null;
    },
    async put(key, normalized, value) {
      const { error } = await db
        .from("search_cache")
        .upsert(
          { key, normalized, result: value as unknown as NonNullable<Json> },
          { onConflict: "key", ignoreDuplicates: true },
        );
      if (error) throw new Error(error.message);
      // 30일 동안 다시 쓰이지 않은 행을 지운다(실패해도 검색은 그대로)
      await db
        .from("search_cache")
        .delete()
        .lt("last_used_at", new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString());
    },
  };
}
