// 더 불러오기: 커서 다음 쪽(FeedMore가 부른다). 검색이면 첫 쪽이 정한 조건(s, search/state.ts)을 그대로 쓴다.
// s가 없거나 틀리면(옛 링크) 첫 쪽과 같은 규칙(search/resolve.ts)으로 다시 정하되 AI는 부르지 않고 캐시만 쓴다
import { getFeedPage, getSearchPage, getSidoList } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { searchFilter } from "@/lib/search/filter";
import { readSearchRequest } from "@/lib/search/request";
import { resolveSearchFull } from "@/lib/search/resolve";
import { searchDeps } from "@/lib/search/server";
import { decodeSearchState } from "@/lib/search/state";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const sidos = await getSidoList();
  const { q, drop, category, region, searchRegion } = readSearchRequest(params, sidos);
  const cursor = params.get("cursor");
  if (!q) return Response.json(await getFeedPage({ category, region, cursor }));
  const kept = decodeSearchState(params.get("s"), sidos);
  if (kept) return Response.json(await getSearchPage({ ...kept, cursor }));
  const { cache } = await searchDeps();
  const search = await resolveSearchFull({
    q,
    drop,
    category,
    region: searchRegion,
    urlRegion: searchRegion,
    sidos,
    today: todayInSeoul(),
    deps: { ai: null, cache },
  });
  return Response.json(await getSearchPage({ ...searchFilter(search), cursor }));
}
