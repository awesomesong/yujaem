// 검색 AI·캐시를 고른다(서버에서만). 개발 중 쿠키 yujaem-fake-ai=1이면 가짜 AI(E2E·화면 확인용, 실제 AI를 부르지 않음),
// OPENAI_API_KEY_APP가 있으면 OpenAI, 없으면 AI 없이 단어 검색만. 지출 한도 알림은 spend-alert.ts
import { cookies } from "next/headers";
import { after } from "next/server";
import { adminDb } from "../supabase/clients";
import { fakeSearchAi } from "./ai/fake";
import { openAiSearch } from "./ai/openai";
import type { SearchCache } from "./cache";
import { supabaseCache } from "./cache-supabase";
import type { InterpretDeps } from "./interpret";
import { alertSpendLimitOnce } from "./spend-alert";

const FAKE_AI_COOKIE = "yujaem-fake-ai";

export async function searchDeps(): Promise<InterpretDeps> {
  const jar = await cookies();
  const fake = process.env.NODE_ENV !== "production" && jar.get(FAKE_AI_COOKIE)?.value;
  const db = adminDb();
  const cache = supabaseCache(db);
  if (fake) {
    // 가짜 답은 실제 답과 캐시를 나눠 쓴다. 지연(ms)을 쿠키 값으로 줄 수 있다(스켈레톤 확인용)
    const delayMs = Number(fake) > 1 ? Math.min(Number(fake), 10_000) : 0;
    return { ai: fakeSearchAi({ delayMs }).ai, cache: namespaced(cache, "fake:"), later: after };
  }
  const key = process.env.OPENAI_API_KEY_APP;
  return {
    ai: key ? openAiSearch(key) : null,
    cache,
    onSpendLimit: () => alertSpendLimitOnce(db, process.env.SLACK_WEBHOOK_URL),
    // 기억 넣기·지우기는 결과를 보낸 뒤에(next/server after)
    later: after,
  };
}

function namespaced(cache: SearchCache, prefix: string): SearchCache {
  return {
    get: (key) => cache.get(prefix + key),
    put: (key, normalized, value) => cache.put(prefix + key, normalized, value),
    prune: () => cache.prune(),
  };
}
