// 대표 주소와 공유 미리보기 기본값. apex(yujaem.com)는 Vercel이 www로 308으로 넘긴다
// metadataBase: node_modules/next/dist/docs/app/api-reference/functions/generate-metadata.md
export const SITE_URL = "https://www.yujaem.com";
export const SITE_NAME = "유잼";

/** 화면이 openGraph를 따로 정하면 layout의 openGraph를 통째로 덮으므로(얕은 합침) 공통 칸을 함께 넣는다 */
export const OPEN_GRAPH_BASE = { siteName: SITE_NAME, locale: "ko_KR", type: "website" } as const;

/** 사이트 공유 사진(src/app/opengraph-image.png가 내보내는 주소). 상세처럼 openGraph를 다시 정하는 화면은 위의 파일 사진을 물려받지 못해 직접 넣는다 */
export const SITE_OG_IMAGE = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "유잼 YUJAEM 로고",
} as const;
