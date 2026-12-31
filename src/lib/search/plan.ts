// 검색 화면 계획: 화면(page.tsx)이 그리기만 하도록 무엇을 어떻게 보일지 여기서 정한다
// - 추천 줄: 단어 검색은 결과를 먼저 보이고 화면이 뒤에 받는다(deferred, 캐시에 있어도 같다).
//   AI가 알아들은 문장 검색은 받은 추천을 결과와 따로 센다(inline). AI가 실패한 문장 검색은 줄이 없다(none: AI를 다시 부르지 않는다)
//   조건을 하나라도 뺐으면(딱지 X, 지역·분야를 직접 변경, '전국 보기') 줄이 없다: 추천은 검색어 글자로 만들어 뺀 조건을 다시 권한다
// - 결과 0개의 '넓혀 보기': 검색어에서 지역을 알아들었으면(여럿이어도) 지역 딱지를 모두 뺀 것과 같다(전국). 아니면 고른 지역을 한 단계 넓힌다.
//   링크는 고른 분야·지역과 뺀 조건(drop)을 그대로 두고 만든다(알아들은 분야가 주소에 남지 않게)
import type { CategorySlug } from "../categories";
import { feedHref } from "../feed-href";
import { NATIONWIDE, type SearchRegion, type Sido, widen, widenLabel } from "../regions";
import type { SearchFilter } from "./conditions";
import { searchFilter } from "./filter";
import type { InterpretDeps } from "./interpret";
import { type Droppable, type ResolvedSearch, resolveSearchFull, withPickedRegion } from "./resolve";

export type SearchPlan = {
  search: ResolvedSearch;
  filter: SearchFilter;
  suggestions: { mode: "deferred" } | { mode: "inline"; candidates: ResolvedSearch["suggestions"] } | { mode: "none" };
  /** 결과 0개 화면의 링크 */
  empty: { clearHref: string; widen: { label: string; href: string } | null };
};

type Args = {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  region: SearchRegion;
  urlRegion?: SearchRegion | null;
  sidos: Sido[];
  today: string;
  deps: InterpretDeps;
};

export async function planSearch(args: Args): Promise<SearchPlan> {
  const search = await resolveSearchFull(args);
  return {
    search,
    filter: searchFilter(search),
    suggestions: suggestionMode(search, args.drop),
    empty: emptyLinks(search, args),
  };
}

function suggestionMode(s: ResolvedSearch, drop: Droppable[]): SearchPlan["suggestions"] {
  if (drop.length > 0) return { mode: "none" };
  if (!s.sentence) return { mode: "deferred" };
  if (s.source === "ai" && s.suggestions.length > 0) return { mode: "inline", candidates: s.suggestions };
  return { mode: "none" };
}

function emptyLinks(s: ResolvedSearch, { q, drop, category, sidos }: Args): SearchPlan["empty"] {
  const clearHref = feedHref({ region: s.regions, category, q: null });
  const fromQuery = s.conditions.some((c) => c.condition.kind === "region");
  if (fromQuery) {
    return {
      clearHref,
      widen: {
        label: widenLabel(NATIONWIDE, sidos),
        href: feedHref({ region: NATIONWIDE, category, q, drop: withPickedRegion(drop) }),
      },
    };
  }
  // 검색어에 지역이 없으면 지역은 고른 지역 하나다
  const wider = s.regions.length === 1 ? widen(s.regions[0]) : null;
  return {
    clearHref,
    widen: wider ? { label: widenLabel(wider, sidos), href: feedHref({ region: wider, category, q, drop }) } : null,
  };
}
