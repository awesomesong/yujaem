// E2E 전용 로그인. 로컬 개발 서버 + 로컬 Supabase에서만 켜진다(운영·실제 Supabase에서는 꺼짐)
// 실제 소셜 로그인 대신 로컬 Supabase에 새 사용자를 만들어 로그인한다. 테스트끼리 저장이 섞이지 않게 로그인할 때마다 새 사용자
import { randomUUID } from "node:crypto";
import type { Provider } from "@components/social-symbol";
import { adminDb } from "@/lib/supabase/clients";
import type { userDb } from "@/lib/supabase/server";

export function testLoginEnabled() {
  if (process.env.NODE_ENV !== "development") return false;
  return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(process.env.SUPABASE_URL ?? "");
}

export async function testLogin(db: Awaited<ReturnType<typeof userDb>>, provider: Provider) {
  const email = `e2e-${randomUUID()}@yujaem.test`;
  const password = randomUUID();
  const { error: createError } = await adminDb().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { provider: provider === "naver" ? "custom:naver" : provider },
  });
  if (createError) throw new Error(createError.message);
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}
