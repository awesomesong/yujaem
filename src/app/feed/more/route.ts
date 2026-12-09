// 더 불러오기: 커서 다음 쪽(FeedMore가 부른다)
import { getFeedPage, getSidoList, parseCategory } from "@/lib/feed-db";
import { pickRegion } from "@/lib/regions";
import { parseQuery } from "@/lib/search";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = await getFeedPage({
    category: parseCategory(params.get("category")),
    region: pickRegion(params.get("region"), null, await getSidoList()),
    q: parseQuery(params.get("q")),
    cursor: params.get("cursor"),
  });
  return Response.json(page);
}
