// 검색 AI·캐시를 고른다(서버에서만).
// OPENAI_API_KEY_APP가 있으면 OpenAI, 없으면 AI 없이 단어 검색만. 지출 한도 알림은 spend-alert.ts
import { cookies } from "next/headers";
import { after } from "next/server";
import { adminDb } from "../supabase/clients";
import { openAiSearch } from "./ai/openai";
import { supabaseCache } from "./cache-supabase";
import type { InterpretDeps } from "./interpret";
import { alertSpendLimitOnce } from "./spend-alert";

export async function searchDeps(): Promise<InterpretDeps> {
  // 이전 개발용 요청이 유료 AI 호출이나 실제 캐시 쓰기로 바뀌지 않게 한다.
  if (process.env.NODE_ENV !== "production" && (await cookies()).has("yujaem-fake-ai")) {
    return { ai: null, cache: null };
  }
  const db = adminDb();
  const cache = supabaseCache(db);
  const key = process.env.OPENAI_API_KEY_APP;
  return {
    ai: key ? openAiSearch(key) : null,
    cache,
    onSpendLimit: () => alertSpendLimitOnce(db, process.env.SLACK_WEBHOOK_URL),
    // 기억 넣기·지우기는 결과를 보낸 뒤에(next/server after)
    later: after,
  };
}
