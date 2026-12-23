// 피드 주소: 지역은 늘 붙이고(링크로 공유), 분야·검색어·뺀 검색 조건(drop)은 있을 때만
import type { CategorySlug } from "./categories";
import { type Region, regionValue } from "./regions";

export function feedHref({
  region,
  category,
  q = null,
  drop = [],
}: {
  region: Region;
  category: CategorySlug | null;
  q?: string | null;
  drop?: readonly string[];
}) {
  const params = new URLSearchParams({ region: regionValue(region) });
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  if (q && drop.length > 0) params.set("drop", drop.join(","));
  return `/?${params}`;
}
