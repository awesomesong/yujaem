// 출처별 하루 한 번 수집. Vercel Cron이 Authorization: Bearer CRON_SECRET로 부른다
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
// 개발에서만 ?fake=1이면 가짜 출처를 쓴다(E2E와 화면 확인용, 실제 출처를 부르지 않음)
import { collect } from "@/lib/collect/run";
import { SEOUL_CULTURE_ID, seoulCultureSource } from "@/lib/collect/sources/seoul-culture";
import { seoulCultureFakeSource } from "@/lib/collect/sources/seoul-culture.fake";
import { loadRegions, supabaseStore } from "@/lib/collect/store-supabase";
import type { Source } from "@/lib/collect/types";
import { adminDb } from "@/lib/supabase/clients";

// 300초까지(collection.md 2절)
export const maxDuration = 300;

function pickSource(id: string, fake: boolean): Source | null {
  if (id !== SEOUL_CULTURE_ID) return null;
  if (fake) return seoulCultureFakeSource();
  const key = process.env.SEOUL_CULTURE_INFO_API_KEY || process.env.SEOUL_OPENAPI_KEY;
  if (!key) throw new Error("SEOUL_CULTURE_INFO_API_KEY 환경 변수가 없음");
  return seoulCultureSource(key);
}

export async function GET(request: Request, ctx: RouteContext<"/api/cron/collect/[source]">) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  const { source: id } = await ctx.params;
  const fake = process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.get("fake") === "1";
  const source = pickSource(id, fake);
  if (!source) return new Response("없는 출처", { status: 404 });

  const db = adminDb();
  const run = await collect(source, supabaseStore(db), { region: await loadRegions(db) });
  return Response.json(run, { status: run.error ? 500 : 200 });
}
