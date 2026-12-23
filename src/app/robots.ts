// 검색 로봇 규칙(node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/robots.md)
// 검색 결과 주소(?q=)는 막는다: 로봇이 추천 링크를 따라가며 새 문장마다 AI를 부르지 않게
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*?q=", "/*&q=", "/search/", "/feed/", "/api/", "/auth/", "/account", "/saved", "/dev/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
