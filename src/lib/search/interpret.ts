// 문장 검색 해석: 캐시 → (없으면) AI → 검사 → 캐시에 넣기(docs/tech/stack.md '자연어 검색')
// - 캐시 항목의 useConditions가 true면(문장 검색·추천 문장) 그 조건으로 찾는다. 단어 검색이 추천만 받으려 넣은 항목은 false
// - AI가 지어낸 지역 코드(목록 밖, 시·도와 안 맞는 시·군·구)와 찾을 말 속 분야·지역·날짜·꾸밈말은 버린다
import type { Sido } from "../regions";
import type { AiConditions, AiRegions, SearchAi } from "./ai/types";
import { type CachedSearch, cacheKey, normalizeQuery, type SearchCache } from "./cache";
import { cleanKeywords } from "./understand";

export type InterpretDeps = {
  ai: SearchAi | null;
  cache: SearchCache | null;
  /** 지출 한도에 닿았을 때(슬랙 알림, 하루 한 번은 부르는 쪽이 정한다) */
  onSpendLimit?: () => Promise<void> | void;
};

function aiRegions(sidos: Sido[]): AiRegions {
  const real = sidos.filter((s) => s.code !== "all");
  return {
    sido: real.map((s) => ({ code: s.code, name: s.short })),
    sigungu: real.flatMap((s) => s.sigungu.map((g) => ({ code: g.code, name: `${s.short} ${g.name}` }))),
  };
}

function sanitize(c: AiConditions, sidos: Sido[]): AiConditions {
  const sido = sidos.find((s) => s.code !== "all" && s.code === c.sido_code) ?? null;
  const sigunguSido = sidos.find((s) => s.sigungu.some((g) => g.code === c.sigungu_code)) ?? null;
  const sigungu = sigunguSido && (!sido || sigunguSido.code === sido.code) ? c.sigungu_code : null;
  return {
    category: c.category,
    sido_code: sigungu ? (sigunguSido?.code ?? null) : (sido?.code ?? null),
    sigungu_code: sigungu,
    date: c.date,
    keywords: cleanKeywords(c.keywords, sidos).slice(0, 3),
  };
}

/** 캐시에서만 찾는다(AI를 부르지 않음) */
export async function cached(q: string, cache: SearchCache | null): Promise<CachedSearch | null> {
  if (!cache) return null;
  try {
    return await cache.get(cacheKey(normalizeQuery(q)));
  } catch {
    return null;
  }
}

/**
 * 캐시에 없으면 AI를 부르고 검사해 넣는다. useConditions는 이 검색어의 조건을 쓸지(문장이면 true).
 * 실패하면 null(부르는 쪽이 단어 검색으로 넘어간다)
 */
export async function interpret(
  q: string,
  sidos: Sido[],
  deps: InterpretDeps,
  useConditions: boolean,
): Promise<CachedSearch | null> {
  const hit = await cached(q, deps.cache);
  if (hit) return hit;
  if (!deps.ai) return null;
  const result = await deps.ai(q, aiRegions(sidos));
  if (!result.ok) {
    if (result.reason === "spend_limit") await deps.onSpendLimit?.();
    return null;
  }
  const value: CachedSearch = {
    useConditions,
    conditions: sanitize(result.value.conditions, sidos),
    suggestions: result.value.suggestions.map((s) => ({ text: s.text, conditions: sanitize(s.conditions, sidos) })),
  };
  await put(deps.cache, q, value);
  // 추천 문장도 그 조건으로 넣어 두어, 누르면 셀 때와 같은 조건으로 찾는다(이미 있으면 덮어쓰지 않음)
  for (const s of value.suggestions)
    await put(deps.cache, s.text, { useConditions: true, conditions: s.conditions, suggestions: [] });
  return value;
}

async function put(cache: SearchCache | null, q: string, value: CachedSearch) {
  if (!cache) return;
  const normalized = normalizeQuery(q);
  try {
    await cache.put(cacheKey(normalized), normalized, value);
  } catch {
    // 캐시를 못 써도 검색은 그대로
  }
}
