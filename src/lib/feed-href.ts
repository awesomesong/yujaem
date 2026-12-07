// 피드 주소: 지역은 늘 붙이고(링크로 공유), 분야는 고른 때만
import type { CategorySlug } from "./categories";
import { type Region, regionValue } from "./regions";

export function feedHref({ region, category }: { region: Region; category: CategorySlug | null }) {
  const params = new URLSearchParams({ region: regionValue(region) });
  if (category) params.set("category", category);
  return `/?${params}`;
}
