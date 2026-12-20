// 단어 검색의 '문장으로 더 찾기': 결과를 먼저 그린 화면이 뒤에 부른다. AI(캐시에 있으면 그것)로 추천을 받고,
// 누르면 찾게 될 방법 그대로 찾아 결과가 하나라도 있는 것만 3개까지 돌려준다(search/suggest.ts). 실패하면 빈 목록
import { getSidoList, hasAnyItem } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { searchFilter } from "@/lib/search/filter";
import { interpret } from "@/lib/search/interpret";
import { readSearchRequest } from "@/lib/search/request";
import { searchDeps } from "@/lib/search/server";
import { pickSuggestions } from "@/lib/search/suggest";

export async function GET(request: Request) {
  try {
    const sidos = await getSidoList();
    const { q, category, region } = readSearchRequest(new URL(request.url).searchParams, sidos);
    if (!q) return Response.json({ suggestions: [] });
    const deps = await searchDeps();
    // 단어 검색이 추천만 받으려 넣은 캐시 항목은 조건으로 쓰지 않는다(useConditions false)
    const result = await interpret(q, sidos, deps, false);
    if (!result) return Response.json({ suggestions: [] });
    const suggestions = await pickSuggestions({
      q,
      suggestions: result.suggestions,
      category,
      region,
      sidos,
      today: todayInSeoul(),
      cache: deps.cache,
      exists: (s) => hasAnyItem(searchFilter(s)),
    });
    return Response.json({ suggestions });
  } catch {
    return Response.json({ suggestions: [] });
  }
}
