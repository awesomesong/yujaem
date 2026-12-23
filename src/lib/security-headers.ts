// 모든 응답에 붙이는 보안 머리(next.config.ts headers)
// - 다른 사이트가 유잼을 iframe에 넣어 버튼 위에 겹치는 클릭재킹 막기: CSP frame-ancestors(옛 브라우저는 X-Frame-Options)
// - 받은 파일 종류를 브라우저가 추측하지 않게: nosniff
// - 원문으로 나갈 때 우리 주소의 경로·검색어를 넘기지 않기: strict-origin-when-cross-origin
// node_modules/next/dist/docs/app/api-reference/config/next-config-js/headers.md, https://vercel.com/docs/cdn-security/security-headers
// 스크립트까지 막는 CSP(nonce)는 동적 렌더링이 필요해 Cache Components와 맞지 않아 넣지 않는다
export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
] as const;
