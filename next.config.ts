import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 화면 사진에 개발 도구 버튼이 겹치지 않게
  devIndicators: false,
  cacheComponents: true,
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
