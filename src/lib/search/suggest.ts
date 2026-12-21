// 문장으로 더 찾기: 추천마다 '누르면 찾게 될 방법 그대로' 찾아 결과가 하나라도 있는 것만 앞에서 3개(spec.md 수용 조건 7)
// 셀 때도 AI를 부르지 않고 캐시(추천 문장은 해석할 때 그 조건으로 넣어 둔다)와 코드 규칙으로만 조건을 정한다 → 누를 때와 같다
import type { CategorySlug } from "../categories";
import type { Region, Sido } from "../regions";
import { normalizeQuery, type SearchCache } from "./cache";
import { cached } from "./interpret";
import { type ResolvedSearch, resolveSearchFull } from "./resolve";

const SHOW = 3;

export async function pickSuggestions({
  q,
  suggestions,
  category,
  region,
  sidos,
  today,
  cache,
  exists,
}: {
  q: string;
  suggestions: { text: string }[];
  category: CategorySlug | null;
  region: Region;
  sidos: Sido[];
  today: string;
  cache: SearchCache | null;
  /** 정한 조건에 맞는 무료 항목이 하나라도 있나(개수는 세지 않는다) */
  exists: (s: ResolvedSearch) => Promise<boolean>;
}): Promise<string[]> {
  const self = normalizeQuery(q);
  const seen = new Set([self]);
  const candidates = suggestions.filter((s) => {
    const n = normalizeQuery(s.text);
    if (!n || seen.has(n)) return false;
    seen.add(n);
    return true;
  });
  const counted = await Promise.all(
    candidates.map(async (s) => {
      // 누를 때 같은 조건으로 찾으려면 그 추천 문장이 조건과 함께 캐시에 있어야 한다. 저장이 실패했거나 지워졌으면 보이지 않는다(Codex 검토 P2)
      const hit = await cached(s.text, cache);
      if (!hit?.useConditions) return null;
      const resolved = await resolveSearchFull({
        q: s.text,
        drop: [],
        category,
        region,
        sidos,
        today,
        deps: { ai: null, cache },
      });
      try {
        return (await exists(resolved)) ? s.text : null;
      } catch {
        return null;
      }
    }),
  );
  return counted.filter((t): t is string => t !== null).slice(0, SHOW);
}
