import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/lib/image-hosts";

const nextConfig: NextConfig = {
  // 화면 사진에 개발 도구 버튼이 겹치지 않게
  devIndicators: false,
  cacheComponents: true,
  // 출처 사진 서버(src/lib/image-hosts.ts)
  images: { remotePatterns: IMAGE_HOSTS.map((h) => ({ ...h })) },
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
