// 더 불러오기: 커서 다음 쪽(FeedMore가 부른다). 검색이면 첫 쪽과 같은 규칙(search/resolve.ts)으로 조건을 다시 정한다
import { getFeedPage, getSidoList, parseCategory } from "@/lib/feed-db";
import { pickRegion } from "@/lib/regions";
import { parseQuery } from "@/lib/search";
import { parseDrop, resolveSearch } from "@/lib/search/resolve";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const sidos = await getSidoList();
  const category = parseCategory(params.get("category"));
  const region = pickRegion(params.get("region"), null, sidos);
  const q = parseQuery(params.get("q"));
  const search = q ? resolveSearch({ q, drop: parseDrop(params.get("drop")), category, region, sidos }) : null;
  const page = await getFeedPage({
    category: search?.category ?? category,
    region: search?.region ?? region,
    search: search ? { terms: search.terms } : null,
    cursor: params.get("cursor"),
  });
  return Response.json(page);
}
