// 로그인 쿠키를 쓰는 Supabase 클라이언트(서버 컴포넌트·서버 액션·라우트 핸들러)
// https://supabase.com/docs/guides/auth/server-side/nextjs
// 키는 clients.ts와 같은 publishable 키. RLS가 auth.uid()로 자기 줄만 열어 준다
import type { Provider } from "@components/social-symbol";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "../../../supabase/database.types";
import { sessionCookieOptions } from "./cookie-options";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경 변수가 없음(.env.example)`);
  return value;
}

export async function userDb() {
  // 클라이언트가 만들어질 때 현재 시각을 읽으므로, 요청 시점까지 미룬다(cacheComponents의 사전 렌더링에 들어가지 않게)
  await connection();
  const store = await cookies();
  return createServerClient<Database>(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션은 proxy.ts가 새로 고친다
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {}
      },
    },
  });
}

export type SessionUser = { id: string; provider: Provider };

/** Supabase가 주는 제공자 이름 → 화면의 Provider. 네이버는 Custom OIDC(`custom:naver`) */
function toProvider(name: unknown): Provider {
  if (name === "google") return "google";
  if (name === "custom:naver" || name === "naver") return "naver";
  return "kakao";
}

/** 로그인한 사람. 토큰을 검증하는 getClaims를 쓴다(getSession은 쿠키를 그대로 믿음) */
export async function currentUser(): Promise<SessionUser | null> {
  const { data } = await (await userDb()).auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, provider: toProvider(claims.app_metadata?.provider) };
}
