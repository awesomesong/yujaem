// 정한 검색 조건 → 검색 결과 읽기 조건(conditions.ts SearchFilter)
import type { SearchFilter } from "./conditions";
import type { ResolvedSearch } from "./resolve";

export const searchFilter = (s: ResolvedSearch): SearchFilter => ({
  categories: s.categories,
  regions: s.regions,
  terms: s.terms,
  date: s.date,
});
