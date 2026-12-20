// 더 불러오기: 커서 다음 쪽(FeedMore가 부른다). 검색이면 첫 쪽과 같은 규칙(search/resolve.ts)으로 조건을 다시 정한다.
// AI는 다시 부르지 않고 캐시만 쓴다: 첫 쪽이 AI로 찾았으면 캐시에 있고, AI가 실패했으면 첫 쪽처럼 코드 규칙으로 찾는다
import { getFeedPage, getSidoList, parseCategory } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { pickRegion } from "@/lib/regions";
import { parseQuery } from "@/lib/search";
import { searchFilter } from "@/lib/search/filter";
import { parseDrop, resolveSearchFull } from "@/lib/search/resolve";
import { searchDeps } from "@/lib/search/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const sidos = await getSidoList();
  const category = parseCategory(params.get("category"));
  const region = pickRegion(params.get("region"), null, sidos);
  const q = parseQuery(params.get("q"));
  const cursor = params.get("cursor");
  if (!q) return Response.json(await getFeedPage({ category, region, cursor }));
  const { cache } = await searchDeps();
  const search = await resolveSearchFull({
    q,
    drop: parseDrop(params.get("drop")),
    category,
    region,
    sidos,
    today: todayInSeoul(),
    deps: { ai: null, cache },
  });
  return Response.json(await getFeedPage({ ...searchFilter(search), cursor }));
}
