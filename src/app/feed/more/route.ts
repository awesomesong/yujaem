// 더 불러오기: 커서 다음 쪽(FeedMore가 부른다)
import { getFeedPage, parseCategory } from "@/lib/feed-db";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = await getFeedPage({ category: parseCategory(params.get("category")), cursor: params.get("cursor") });
  return Response.json(page);
}
