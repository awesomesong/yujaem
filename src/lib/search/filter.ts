// 정한 검색 조건 → 피드 읽기 조건(feed-db FeedFilter)
import type { FeedFilter } from "../feed-db";
import type { ResolvedSearch } from "./resolve";

export const searchFilter = (s: ResolvedSearch): FeedFilter => ({
  category: s.category,
  region: s.region,
  search: { terms: s.terms, date: s.date },
});
