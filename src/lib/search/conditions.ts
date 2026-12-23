// 검색 결과를 읽을 때 붙이는 분야·지역·날짜 조건(feed-db의 검색 한 쪽·개수·있나 보기가 같이 쓴다)
// 분야·지역이 여럿이면 그중 어느 하나에 맞는 항목(ADR 0012): 분야는 in, 지역은 지역마다의 조건을 OR 하나로 묶는다.
// 조건마다 PostgREST의 or 필터 글자 하나로 만들어(서로는 AND) 붙이는 쪽은 query.or(…)만 쓴다
// https://postgrest.org/en/stable/references/api/tables_views.html#logical-operators
import type { CategorySlug } from "../categories";
import { visibleRegionFilter } from "../feed";
import type { Region } from "../regions";
import type { DateRange } from "./dates";

/**
 * 검색 결과를 읽는 조건: 찾을 낱말(비면 조건만으로)과 분야·지역·날짜. 분야·지역은 그중 어느 하나에 맞으면 된다(비어 있는 분야는 모든 분야).
 * 값은 search/resolve.ts가 정한다
 */
export type SearchFilter = { categories: CategorySlug[]; regions: Region[]; terms: string[]; date: DateRange | null };

/** 날짜 범위는 행사 기간과 겹치면 걸린다(시작일이 비면 이미 시작, 종료일이 비면 계속 열린 것으로 본다) */
const dateOverlap = (d: DateRange) => [
  `starts_on.is.null,starts_on.lte.${d.to}`,
  `ends_on.is.null,ends_on.gte.${d.from}`,
];

/** 분야(비면 모든 분야)·지역(전국이 있으면 지역 조건 없음)·날짜 → query.or(…)로 하나씩 붙일 조건(서로는 AND) */
export function searchWhere({ categories, regions, date }: Omit<SearchFilter, "terms">): string[] {
  const category =
    categories.length === 0
      ? null
      : categories.length === 1
        ? `category.eq.${categories[0]}`
        : `category.in.(${categories.join(",")})`;
  const places = regions.map(visibleRegionFilter);
  // 지역마다 OR 목록이라 쉼표로 이으면 '그중 어느 하나'가 된다. 전국(null)이 섞이면 지역으로 거르지 않는다
  const place = places.length > 0 && places.every((p) => p !== null) ? places.join(",") : null;
  return [...(category ? [category] : []), ...(place ? [place] : []), ...(date ? dateOverlap(date) : [])];
}
