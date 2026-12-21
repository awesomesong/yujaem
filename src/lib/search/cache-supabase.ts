// 검색 캐시 Supabase 구현. 서버(service role)만 쓴다(search_cache는 anon·authenticated 권한이 없다)
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../../supabase/database.types";
import type { CachedSearch, SearchCache } from "./cache";

export function supabaseCache(db: SupabaseClient<Database>): SearchCache {
  return {
    async get(key) {
      // 30일 안에 쓴 것만 읽고 마지막으로 쓴 때를 고친다(DB 함수, decisions/0011)
      const { data, error } = await db.rpc("search_cache_recall", { p_key: key });
      if (error) throw new Error(error.message);
      return (data as CachedSearch | null) ?? null;
    },
    async put(key, normalized, value) {
      // 30일 넘은 것은 새 답으로 바꾸고 30일 안의 것은 그대로(DB 함수)
      const { error } = await db.rpc("search_cache_remember", {
        p_key: key,
        p_normalized: normalized,
        p_result: value as unknown as NonNullable<Json>,
      });
      if (error) throw new Error(error.message);
    },
    async prune() {
      const { error } = await db.rpc("search_cache_prune");
      if (error) throw new Error(error.message);
    },
  };
}
