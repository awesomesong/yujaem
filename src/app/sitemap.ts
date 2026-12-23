// 사이트맵(node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/sitemap.md)
// 피드·약관·처리방침만 싣는다. 상세 항목은 수천 개가 날마다 생기고 끝나서 싣지 않고, 로봇은 피드의 카드 링크로 찾는다
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
