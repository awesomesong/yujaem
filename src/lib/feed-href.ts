// 피드 주소: 지역은 늘 붙이고(링크로 공유), 분야·검색어는 있을 때만
import type { CategorySlug } from "./categories";
import { type Region, regionValue } from "./regions";

export function feedHref({
  region,
  category,
  q = null,
}: {
  region: Region;
  category: CategorySlug | null;
  q?: string | null;
}) {
  const params = new URLSearchParams({ region: regionValue(region) });
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  return `/?${params}`;
}
