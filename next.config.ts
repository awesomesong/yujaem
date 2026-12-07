import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 화면 사진에 개발 도구 버튼이 겹치지 않게
  devIndicators: false,
  cacheComponents: true,
  // 출처 사진: 서울문화포털(공공누리 제1유형). https://nextjs.org/docs/app/api-reference/components/image#remotepatterns
  images: {
    remotePatterns: [{ protocol: "https", hostname: "culture.seoul.go.kr", pathname: "/cmmn/file/getImage.do" }],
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
