import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 화면 사진에 개발 도구 버튼이 겹치지 않게
  devIndicators: false,
  cacheComponents: true,
  // 출처 사진: 서울문화포털, 관광공사(tong.visitkorea), 서울 공공서비스예약. https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "culture.seoul.go.kr", pathname: "/cmmn/file/getImage.do" },
      { protocol: "https", hostname: "tong.visitkorea.or.kr", pathname: "/cms/resource/**" },
      { protocol: "http", hostname: "tong.visitkorea.or.kr", pathname: "/cms/resource/**" },
      { protocol: "https", hostname: "yeyak.seoul.go.kr", pathname: "/web/common/file/FileDown.do" },
    ],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
