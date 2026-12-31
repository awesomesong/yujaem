import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/lib/image-hosts";
import { SECURITY_HEADERS } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // 화면 사진에 개발 도구 버튼이 겹치지 않게
  devIndicators: false,
  // 응답에 X-Powered-By: Next.js를 붙이지 않는다
  poweredByHeader: false,
  cacheComponents: true,
  images: {
    // Vercel 사진 변환을 쓰지 않는다: 무료 한도(30일 5,000번)를 팀의 모든 프로젝트가 함께 써서, 다른 프로젝트가 넘겨도 여기 그림이 402로 깨진다.
    // 그림은 화면에 보이는 크기의 2배로 줄여서 원본(docs/design/)에 둔다
    // https://nextjs.org/docs/app/api-reference/components/image#unoptimized
    unoptimized: true,
    // 출처 사진 서버(src/lib/image-hosts.ts)
    remotePatterns: IMAGE_HOSTS.map((h) => ({ ...h })),
  },
  partialPrefetching: true,
  // 모든 경로에 보안 머리(src/lib/security-headers.ts)
  async headers() {
    const common = { source: "/:path*", headers: SECURITY_HEADERS.map((h) => ({ ...h })) };
    if (process.env.NODE_ENV !== "development") return [common];
    // 보드에서 각 견본을 원래 기기 폭으로 그릴 때만 같은 출처의 iframe을 허용한다.
    return [
      common,
      {
        source: "/dev/board/:id(\\d+)",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // docs/legal/*.md를 문자열로 가져온다(src/lib/legal-docs.ts)
      // node_modules/next/dist/docs/app/api-reference/config/next-config-js/turbopack.md "Module types"
      "*.md": { type: "raw" },
    },
  },
};

export default nextConfig;
