// E2E 전용 로그인. 로컬 개발 서버 + 로컬 Supabase에서만 켜진다(운영·실제 Supabase에서는 꺼짐)
// 실제 소셜 로그인 대신 로컬 Supabase에 새 사용자를 만들어 로그인한다. 테스트끼리 저장이 섞이지 않게 로그인할 때마다 새 사용자.
// 같은 계정으로 다시 로그인하는 테스트(탈퇴 뒤 재로그인)는 e2e_login 쿠키에 이름을 넣으면 그 이름의 계정을 쓴다
import { randomUUID } from "node:crypto";
import type { Provider } from "@components/social-symbol";
import { cookies } from "next/headers";
import { adminDb } from "@/lib/supabase/clients";
import type { userDb } from "@/lib/supabase/server";

export function testLoginEnabled() {
  if (process.env.NODE_ENV !== "development") return false;
  return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(process.env.SUPABASE_URL ?? "");
}

export async function testLogin(db: Awaited<ReturnType<typeof userDb>>, provider: Provider) {
  const fixed = (await cookies()).get("e2e_login")?.value.replace(/[^a-z0-9-]/g, "");
  const email = `e2e-${fixed || randomUUID()}@yujaem.test`;
  const password = fixed ? `e2e-fixed-${fixed}` : randomUUID();
  const { error: createError } = await adminDb().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { provider },
    user_metadata: { name: "테스트 사용자" },
  });
  // 이름을 정한 계정은 이미 있으면 그대로 로그인한다
  if (createError && !(fixed && createError.code === "email_exists")) throw new Error(createError.message);
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}
