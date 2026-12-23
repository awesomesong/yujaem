// 30일 넘게 안 쓴 검색 기억을 매일 지운다. 새 검색이 없는 날에도 처리방침의 30일 보관을 지키려고 크론이 부른다
// 크론 요청은 Authorization: Bearer <CRON_SECRET>로 확인한다(https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs)
import type { SearchCache } from "./cache";

export async function pruneSearchCache(request: Request, secret: string | undefined, cache: () => SearchCache) {
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  try {
    await cache().prune();
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true });
}
