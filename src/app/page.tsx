// 피드 첫 화면(DESIGN.md Layout 검색·피드, 시안 캔버스 SearchFlow-1Feed·CommonPhone·CommonPC)
// 첫 쪽은 서버에서 읽고, 더 불러오기만 클라이언트(FeedMore → /feed/more). 검색 화면은 search-area.tsx, 결과 자리는 feed-results.tsx
// 지역은 주소 → 쿠키 → 전국 순이라 머리줄·제목까지 요청마다 그린다
import { FeedIntro } from "@components/feed-layout";
import { FeedLoading } from "@components/feed-loading";
import { SearchResultsLoading } from "@components/search-results-loading";
import { SiteFooter } from "@components/site-footer";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { loadSidos, parseCategory } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { parseSearchRegion, pickRegion, placeName, REGION_COOKIE, regionValues, singleRegion } from "@/lib/regions";
import { parseQuery } from "@/lib/search";
import { parseDrop, resolveByCode } from "@/lib/search/resolve";
import { FeedCategories, FeedHeader, FeedSearch } from "./feed-parts";
import { Results } from "./feed-results";
import { SearchArea } from "./search-area";
import { RememberRegion, SearchRegionProvider } from "./search-region";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<FeedLoading />}>
      <Feed searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Feed({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const category = parseCategory(params.category);
  const q = parseQuery(params.q);
  // 오늘(한국 날짜)은 요청마다 정한다
  await connection();
  const today = todayInSeoul();

  // 지역 목록을 못 읽으면 전국으로 보이되, 기억한 지역은 덮어쓰지 않는다
  const { sidos, loaded: regionsLoaded } = await loadSidos();
  const urlRegion = q ? parseSearchRegion(one(params.region), sidos) : null;
  const selection = urlRegion ?? pickRegion(one(params.region), (await cookies()).get(REGION_COOKIE)?.value, sidos);
  const region = singleRegion(selection);
  const drop = parseDrop(params.drop, urlRegion);

  const found = q ? resolveByCode({ q, drop, category, region: selection, urlRegion, sidos, today }) : null;
  const shownRegion = found?.regions ?? selection;
  const shownCategory = found ? (found.categories.length === 1 ? found.categories[0] : null) : category;
  const categories = <FeedCategories selected={shownCategory ?? "all"} region={shownRegion} q={q} drop={drop} />;

  return (
    <SearchRegionProvider initial={shownRegion}>
      {regionsLoaded && !q && <RememberRegion region={region} />}
      <FeedHeader region={region} sidos={sidos} category={category} q={q} drop={drop} />
      {/* 제목·검색·분야·목록을 한 main에 둔다: 제목이 영역 밖에 있으면 화면 낭독기로 본문 영역에 갈 때 제목을 건너뛴다 */}
      <main>
        <FeedIntro place={placeName(region, sidos)} q={q}>
          <FeedSearch region={region} category={category} q={q} />
        </FeedIntro>
        {q ? (
          // 검색어·조건이 바뀌면 이 자리만 회색 카드로 바꾸고 새로 찾는다(key가 바뀌면 Suspense가 다시 fallback을 보인다:
          // https://react.dev/reference/react/Suspense#resetting-suspense-boundaries-on-navigation). 문장은 AI 답(5초까지)을 기다린다
          <Suspense
            key={`${category ?? "all"}-${regionValues(selection)}-${q}-${drop.join(",")}`}
            fallback={
              <>
                {categories}
                <SearchResultsLoading />
              </>
            }
          >
            <SearchArea
              q={q}
              drop={drop}
              category={category}
              region={selection}
              urlRegion={urlRegion}
              sidos={sidos}
              today={today}
              regionsLoaded={regionsLoaded}
            />
          </Suspense>
        ) : (
          <>
            {categories}
            <Results
              filter={{ category, region }}
              category={category}
              region={region}
              q={q}
              drop={drop}
              sidos={sidos}
              today={today}
            />
          </>
        )}
      </main>
      <SiteFooter />
    </SearchRegionProvider>
  );
}
