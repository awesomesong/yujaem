// 검색 화면(딱지 줄·'문장으로 더 찾기'·결과). 무엇을 어떻게 보일지는 search/plan.ts가 정하고 여기서는 그린다
import { Suspense } from "react";
import type { CategorySlug } from "@/lib/categories";
import { hasAnyItem } from "@/lib/feed-db";
import { type SearchRegion, type Sido, singleRegion } from "@/lib/regions";
import type { SearchCache } from "@/lib/search/cache";
import { searchFilter } from "@/lib/search/filter";
import { planSearch } from "@/lib/search/plan";
import type { Droppable, ResolvedSearch } from "@/lib/search/resolve";
import { searchDeps } from "@/lib/search/server";
import { pickSuggestions } from "@/lib/search/suggest";
import { SearchResultConditions, SearchSuggestionPicks, SearchSuggestionsLoader } from "./feed-parts";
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
  sidos,
  today,
  regionsLoaded,
}: {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  regionsLoaded: boolean;
  region: SearchRegion;
  sidos: Sido[];
  today: string;
}) {
  const deps = await searchDeps();
  const plan = await planSearch({ q, drop, category, region: selection, sidos, today, deps });
  const {
    suggestions,
    search: { regions: region },
  } = plan;
  return (
    <>
      {regionsLoaded && <SyncSearchRegion regions={region} drop={drop} />}
      {(plan.search.conditions.length > 0 || suggestions.mode !== "none") && (
        <div className="flex flex-col gap-3 px-margin-phone pt-3 md:mx-auto md:max-w-container md:gap-4 md:px-margin md:pt-4">
          <SearchResultConditions
            conditions={plan.search.conditions}
            region={region}
            category={category}
            q={q}
            drop={drop}
          />
          {suggestions.mode === "deferred" && (
            <SearchSuggestionsLoader q={q} region={region} category={category} drop={drop} />
          )}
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
        </div>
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
