// Supabase 클라이언트. 키 이름: https://supabase.com/docs/guides/api/api-keys
// - 서버에서만 읽어 이름에 NEXT_PUBLIC_을 붙이지 않는다(브라우저 번들에 넣지 않음)
// - 읽기(피드·상세): publishable 키. RLS로 visible 항목만 읽힌다. 로그인 쿠키는 조각 8에서 @supabase/ssr로
// - 쓰기(수집 작업): 비밀 키. RLS를 건너뛰므로 서버의 수집 경로에서만 부른다
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../../supabase/database.types";

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경 변수가 없음(.env.example)`);
  return value;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export function publicDb() {
  return createClient<Database>(env("SUPABASE_URL"), env("SUPABASE_PUBLISHABLE_KEY"), options);
}

export function adminDb() {
  return createClient<Database>(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), options);
}
