// 검색 AI·캐시를 고른다(서버에서만). 개발 중 쿠키 yujaem-fake-ai=1이면 가짜 AI(E2E·화면 확인용, 실제 AI를 부르지 않음),
// OPENAI_API_KEY_APP가 있으면 OpenAI, 없으면 AI 없이 단어 검색만. 지출 한도는 슬랙(SLACK_WEBHOOK_URL)으로 하루 한 번 알린다
import { cookies } from "next/headers";
import { slackAlert } from "../collect/alert";
import { todayInSeoul } from "../format";
import { adminDb } from "../supabase/clients";
import { fakeSearchAi } from "./ai/fake";
import { openAiSearch } from "./ai/openai";
import type { SearchCache } from "./cache";
import { supabaseCache } from "./cache-supabase";
import type { InterpretDeps } from "./interpret";

const FAKE_AI_COOKIE = "yujaem-fake-ai";

export async function searchDeps(): Promise<InterpretDeps> {
  const jar = await cookies();
  const fake = process.env.NODE_ENV !== "production" && jar.get(FAKE_AI_COOKIE)?.value;
  const db = adminDb();
  const cache = supabaseCache(db);
  if (fake) {
    // 가짜 답은 실제 답과 캐시를 나눠 쓴다. 지연(ms)을 쿠키 값으로 줄 수 있다(스켈레톤 확인용)
    const delayMs = Number(fake) > 1 ? Math.min(Number(fake), 10_000) : 0;
    return { ai: fakeSearchAi({ delayMs }).ai, cache: namespaced(cache, "fake:") };
  }
  const key = process.env.OPENAI_API_KEY_APP;
  return {
    ai: key ? openAiSearch(key) : null,
    cache,
    onSpendLimit: async () => {
      const webhook = process.env.SLACK_WEBHOOK_URL;
      if (!webhook) return;
      // 그날 처음 닿았을 때만 보낸다: 캐시 표에 그날 표시를 넣는 데 성공하면 알린다
      const { data } = await db
        .from("search_cache")
        .upsert(
          { key: `alert:spend-limit:${todayInSeoul()}`, normalized: "", result: {} },
          { onConflict: "key", ignoreDuplicates: true },
        )
        .select("key");
      if (!data?.length) return;
      try {
        await slackAlert(webhook)("[유잼 검색] OpenAI 지출 한도에 닿아 오늘 문장 검색이 단어 검색으로만 돼요");
      } catch {
        // 알림이 실패해도 검색은 그대로
      }
    },
  };
}

function namespaced(cache: SearchCache, prefix: string): SearchCache {
  return {
    get: (key) => cache.get(prefix + key),
    put: (key, normalized, value) => cache.put(prefix + key, normalized, value),
  };
}
