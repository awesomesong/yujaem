// 피드 주소: 지역은 늘 붙이고(링크로 공유), 분야·검색어·뺀 검색 조건(drop)은 있을 때만
import type { CategorySlug } from "./categories";
import { regionValues, type SearchRegion, singleRegion } from "./regions";

export function feedHref({
  region,
  category,
  q = null,
  drop = [],
}: {
  region: SearchRegion;
  category: CategorySlug | null;
  q?: string | null;
  drop?: readonly string[];
}) {
  const params = new URLSearchParams({ region: regionValues(q ? region : singleRegion(region)) });
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  if (q && drop.length > 0) params.set("drop", drop.join(","));
  return `/?${params}`;
}
