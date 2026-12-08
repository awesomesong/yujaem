// 요청마다 Supabase 로그인 세션을 새로 고쳐 쿠키에 다시 쓴다(서버 컴포넌트는 쿠키를 쓸 수 없으므로)
// https://supabase.com/docs/guides/auth/server-side/nextjs · node_modules/next/dist/docs/app/getting-started/proxy.md
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  // getClaims가 만료된 토큰을 새로 고친다. 이 사이에 다른 코드를 두지 않는다(공식 문서)
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // 정적 파일·사진·수집 작업은 건너뛴다
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)"],
};
