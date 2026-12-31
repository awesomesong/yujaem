// 검색 화면(딱지 줄·'문장으로 더 찾기'·결과). 무엇을 어떻게 보일지는 search/plan.ts가 정하고 여기서는 그린다
import { SearchExtras } from "@components/feed-layout";
import { Suspense } from "react";
import type { CategorySlug } from "@/lib/categories";
import { hasAnyItem } from "@/lib/feed-db";
import { regionValue, type SearchRegion, type Sido, singleRegion } from "@/lib/regions";
import type { SearchCache } from "@/lib/search/cache";
import { searchFilter } from "@/lib/search/filter";
import { planSearch } from "@/lib/search/plan";
import { type Droppable, type ResolvedSearch, resolveByCode } from "@/lib/search/resolve";
import { searchDeps } from "@/lib/search/server";
import { pickSuggestions } from "@/lib/search/suggest";
import { FeedCategories, SearchResultConditions, SearchSuggestionPicks, SearchSuggestionsLoader } from "./feed-parts";
import { Results } from "./feed-results";
import { SyncSearchRegion } from "./search-region";

/**
 * 검색: 무엇을 어떻게 보일지는 search/plan.ts가 정하고 여기서는 그린다. 딱지 줄 → '문장으로 더 찾기' → 결과.
 * 추천은 결과와 따로 기다린다(단어 검색은 화면이 뒤에 받고, 문장 검색은 별도 Suspense에서 센다): 결과가 추천을 기다리지 않는다
 */
export async function SearchArea({
  q,
  drop,
  category,
  region: selection,
  urlRegion,
  regionsLoaded,
  sidos,
  today,
}: {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  region: SearchRegion;
  urlRegion: SearchRegion | null;
  regionsLoaded: boolean;
  sidos: Sido[];
  today: string;
}) {
  const deps = await searchDeps();
  const args = { q, drop, category, region: selection, urlRegion, sidos, today };
  const plan = await planSearch({ ...args, deps });
  const { suggestions, search } = plan;
  const region = search.regions;
  // 머리줄과 분야 막대가 이미 같은 값을 보이면 그 딱지는 겹치지 않게 뺀다. AI가 다르게 정했으면 딱지로 알린다(날짜·찾을 말 딱지는 늘 남는다)
  const code = resolveByCode(args);
  const showsRegion =
    !drop.some((d) => d.startsWith("region:")) &&
    search.regions.length === 1 &&
    code.regions.length === 1 &&
    regionValue(search.regions[0]) === regionValue(code.regions[0]);
  const showsCategory =
    !drop.some((d) => d.startsWith("category:")) &&
    search.categories.length === 1 &&
    code.categories.length === 1 &&
    search.categories[0] === code.categories[0];
  const conditions = search.conditions.filter(
    (c) => !((c.condition.kind === "region" && showsRegion) || (c.condition.kind === "category" && showsCategory)),
  );
  return (
    <>
      {regionsLoaded && <SyncSearchRegion regions={region} drop={drop} />}
      <FeedCategories
        selected={search.categories.length === 1 ? search.categories[0] : "all"}
        region={region}
        q={q}
        drop={drop}
      />
      {(conditions.length > 0 || suggestions.mode !== "none") && (
        <SearchExtras>
          <SearchResultConditions conditions={conditions} region={region} category={category} q={q} drop={drop} />
          {suggestions.mode === "deferred" && <SearchSuggestionsLoader q={q} region={region} category={category} />}
          {suggestions.mode === "inline" && (
            <Suspense fallback={null}>
              <InlineSuggestions
                q={q}
                candidates={suggestions.candidates}
                category={category}
                region={region}
                sidos={sidos}
                today={today}
                cache={deps.cache}
              />
            </Suspense>
          )}
        </SearchExtras>
      )}
      <Results
        filter={plan.filter}
        category={category}
        region={singleRegion(region)}
        q={q}
        drop={drop}
        sidos={sidos}
        today={today}
        empty={plan.empty}
      />
    </>
  );
}

/** 문장 검색의 추천: 누르면 찾게 될 방법 그대로 찾아 결과가 하나라도 있는 것만(search/suggest.ts) */
async function InlineSuggestions({
  q,
  candidates,
  category,
  region,
  sidos,
  today,
  cache,
}: {
  q: string;
  candidates: ResolvedSearch["suggestions"];
  category: CategorySlug | null;
  region: SearchRegion;
  sidos: Sido[];
  today: string;
  cache: SearchCache | null;
}) {
  const picks = await pickSuggestions({
    q,
    suggestions: candidates,
    category,
    region,
    sidos,
    today,
    cache,
    exists: (s) => hasAnyItem(searchFilter(s)),
  });
  return <SearchSuggestionPicks suggestions={picks} region={region} category={category} />;
}
