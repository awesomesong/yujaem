// 문장으로 더 찾기: 추천마다 '누르면 찾게 될 방법 그대로' 찾아 결과가 하나라도 있는 것만 앞에서 3개(spec.md 수용 조건 7)
// 1. 추천 문장을 그 조건으로 기억에 넣는다(한꺼번에, 결과와 따로 기다리는 자리에서)
// 2. 셀 때도 AI를 부르지 않고 기억으로만 조건을 정한다 → 누를 때와 같다. 기억에 조건이 없으면(넣기 실패 등) 보이지 않는다
import type { CategorySlug } from "../categories";
import type { SearchRegion, Sido } from "../regions";
import type { AiInterpretation } from "./ai/types";
import { normalizeQuery, type SearchCache } from "./cache";
import { rememberSuggestions } from "./memory";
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
  suggestions: AiInterpretation["suggestions"];
  category: CategorySlug | null;
  region: SearchRegion;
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
  await rememberSuggestions(candidates, cache);
  const counted = await Promise.all(
    candidates.map(async (s) => {
      const resolved = await resolveSearchFull({
        q: s.text,
        drop: [],
        category,
        region,
        sidos,
        today,
        deps: { ai: null, cache },
      });
      // 문장 추천인데 기억에서 조건을 못 얻었으면 누를 때 AI가 다르게 볼 수 있어 보이지 않는다(단어 추천은 언제나 같은 규칙)
      if (resolved.sentence && resolved.source !== "ai") return null;
      try {
        return (await exists(resolved)) ? s.text : null;
      } catch {
        return null;
      }
    }),
  );
  return counted.filter((t): t is string => t !== null).slice(0, SHOW);
}
