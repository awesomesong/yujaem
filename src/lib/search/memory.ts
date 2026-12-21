// 검색 기억(같은 문장 캐시) 읽기·쓰기. 기억을 못 읽거나 못 써도 검색은 그대로 된다(실패는 삼킨다)
// 키는 cache.ts(normalizeQuery·cacheKey), 30일 보관은 DB 함수(search_cache_recall·search_cache_prune)가 정한다
import type { AiInterpretation } from "./ai/types";
import { type CachedSearch, cacheKey, normalizeQuery, type SearchCache } from "./cache";

/** 기억에서만 찾는다(AI를 부르지 않음) */
export async function recall(q: string, cache: SearchCache | null): Promise<CachedSearch | null> {
  if (!cache) return null;
  try {
    return await cache.get(cacheKey(normalizeQuery(q)));
  } catch {
    return null;
  }
}

/** 넣는다(이미 있으면 덮어쓰지 않음). 성공하면 true */
export async function remember(q: string, value: CachedSearch, cache: SearchCache | null): Promise<boolean> {
  if (!cache) return false;
  const normalized = normalizeQuery(q);
  try {
    await cache.put(cacheKey(normalized), normalized, value);
    return true;
  } catch {
    return false;
  }
}

/** 추천 문장을 그 조건으로 넣는다(누르면 셀 때와 같은 조건으로 찾도록). 한꺼번에 넣는다 */
export const rememberSuggestions = (suggestions: AiInterpretation["suggestions"], cache: SearchCache | null) =>
  Promise.all(
    suggestions.map((s) => remember(s.text, { useConditions: true, conditions: s.conditions, suggestions: [] }, cache)),
  );

/** 30일 넘게 안 쓴 기억을 지운다 */
export async function forgetOld(cache: SearchCache | null) {
  try {
    await cache?.prune();
  } catch {
    // 지우지 못해도 30일 넘은 기억은 읽히지 않는다(search_cache_recall)
  }
}
