// 검색 기억 30일 보관: 하루 한 번 지난 것을 지운다(docs/legal/privacy.md 1-2절)
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
import { supabaseCache } from "@/lib/search/cache-supabase";
import { pruneSearchCache } from "@/lib/search/prune";
import { adminDb } from "@/lib/supabase/clients";

export async function GET(request: Request) {
  return pruneSearchCache(request, process.env.CRON_SECRET, () => supabaseCache(adminDb()));
}
