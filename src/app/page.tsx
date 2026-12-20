// 피드 첫 화면(DESIGN.md Layout 검색·피드, 시안 캔버스 SearchFlow-1Feed·CommonPhone·CommonPC)
// 첫 쪽은 서버에서 읽고, 더 불러오기만 클라이언트(FeedMore → /feed/more)
// 지역은 주소 → 쿠키 → 전국 순이라 머리줄·제목까지 요청마다 그린다
import { EmptyState, emptyPrimary, emptySecondary } from "@components/empty-state";
import { FeedList } from "@components/feed-list";
import { SearchResultsLoading } from "@components/search-results-loading";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { type CategorySlug, category as categoryInfo } from "@/lib/categories";
import { LOAD_FAILED, noResults, searchNoResults } from "@/lib/empty-copy";
import { countFeed, type FeedFilter, type FeedPage, getFeedPage, getSidoList, parseCategory } from "@/lib/feed-db";
import { feedHref } from "@/lib/feed-href";
import { todayInSeoul } from "@/lib/format";
import {
  pickRegion,
  placeName,
  REGION_COOKIE,
  type Region,
  regionValue,
  type Sido,
  widen,
  widenLabel,
} from "@/lib/regions";
import { parseQuery } from "@/lib/search";
import { type Droppable, parseDrop, resolveSearch } from "@/lib/search/resolve";
import {
  FeedCardLink,
  FeedCategories,
  FeedHeader,
  FeedMore,
  FeedSearch,
  RememberRegion,
  SearchResultConditions,
} from "./feed-parts";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense>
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
  let sidos: Sido[] = [{ code: "all", short: "전국", sigungu: [] }];
  let regionsLoaded = true;
  try {
    sidos = await getSidoList();
  } catch {
    regionsLoaded = false;
  }
  const region = pickRegion(one(params.region), (await cookies()).get(REGION_COOKIE)?.value, sidos);
  // 검색이면 검색어에서 알아들은 지역·분야가 고른 것보다 앞서고, 딱지 X로 뺀 조건은 넓힌다(search/resolve.ts)
  const drop = parseDrop(params.drop);
  const search = q ? resolveSearch({ q, drop, category, region, sidos }) : null;
  const filter = {
    category: search?.category ?? category,
    region: search?.region ?? region,
    search: search ? { terms: search.terms } : null,
  };

  // 검색어·조건이 바뀌면 결과 자리만 회색 카드로 바꾸고 새로 읽는다(key가 바뀌면 Suspense가 다시 fallback을 보인다:
  // https://react.dev/reference/react/Suspense#resetting-suspense-boundaries-on-navigation). 첫 화면 피드는 지금처럼 읽는다
  const resultsKey = `${filter.category ?? "all"}-${regionValue(filter.region)}-${q ?? ""}-${drop.join(",")}`;
  const results = (
    <Results
      filter={filter}
      searching={search !== null}
      category={category}
      region={region}
      q={q}
      drop={drop}
      sidos={sidos}
      today={today}
    />
  );

  return (
    <>
      {regionsLoaded && <RememberRegion region={region} />}
      <FeedHeader region={region} sidos={sidos} category={category} q={q} />
      {/* 제목·검색·분야·목록을 한 main에 둔다: 제목이 영역 밖에 있으면 화면 낭독기로 본문 영역에 갈 때 제목을 건너뛴다 */}
      <main>
        {/* 검색 결과(DESIGN.md Layout 검색): 검색 칸 → 딱지 줄 → '무료 항목 N개' → 격자. 첫 화면의 제목·분야 줄은 없다 */}
        <div className="px-margin-phone pt-3 md:mx-auto md:max-w-container md:px-margin md:pt-8">
          {search && q ? (
            <h1 className="sr-only">'{q}' 검색 결과</h1>
          ) : (
            <h1 className="mb-4 text-headline-md md:mb-6 md:text-headline-display">
              오늘 {placeName(region, sidos)}에서 <br className="md:hidden" />
              무료로 뭐 할까요?
            </h1>
          )}
          <FeedSearch region={region} category={category} q={q} />
          {search && q && search.conditions.length > 0 && (
            <div className="mt-3 md:mt-4">
              <SearchResultConditions
                conditions={search.conditions}
                region={region}
                category={category}
                q={q}
                drop={drop}
              />
            </div>
          )}
        </div>
        {!search && <FeedCategories selected={category ?? "all"} region={region} q={q} />}
        {search ? (
          <Suspense key={resultsKey} fallback={<SearchResultsLoading />}>
            {results}
          </Suspense>
        ) : (
          results
        )}
      </main>
    </>
  );
}

/** 결과 자리: 개수 줄 + 격자(또는 빈 화면·읽기 실패). 검색이면 '무료 항목 N개', 피드면 PC에서 분야 이름 + 건수 */
async function Results({
  filter,
  searching,
  category,
  region,
  q,
  drop,
  sidos,
  today,
}: {
  filter: FeedFilter;
  searching: boolean;
  category: CategorySlug | null;
  region: Region;
  q: string | null;
  drop: readonly Droppable[];
  sidos: Sido[];
  today: string;
}) {
  let page: FeedPage | null = null;
  let total = 0;
  try {
    [page, total] = await Promise.all([getFeedPage(filter), countFeed(filter)]);
  } catch {
    page = null;
  }
  if (!page) {
    return (
      <div className="md:mx-auto md:max-w-container">
        <EmptyState
          {...LOAD_FAILED}
          primary={
            <Link href={feedHref({ region, category, q, drop })} className={`${emptyPrimary} content-center`}>
              {LOAD_FAILED.primary}
            </Link>
          }
        />
      </div>
    );
  }
  return (
    <div className="px-margin-phone pt-3 pb-16 md:mx-auto md:max-w-container md:px-margin md:pt-7">
      {searching ? (
        <p className="mb-3 text-label-xl text-on-surface-muted">무료 항목 {total.toLocaleString("ko-KR")}개</p>
      ) : (
        <div className="mb-3.5 hidden items-baseline gap-2.5 md:flex">
          <h2 className="text-title-lg">{category ? categoryInfo(category).name : "전체"}</h2>
          <span className="text-label-xl text-on-surface-muted">{total.toLocaleString("ko-KR")}건</span>
        </div>
      )}
      {page.items.length === 0 ? (
        <Empty category={filter.category} region={filter.region} q={q} sidos={sidos} />
      ) : (
        <FeedList>
          {page.items.map((item) => (
            <FeedCardLink key={item.id} item={item} today={today} />
          ))}
          <FeedMore
            key={`${category ?? "all"}-${regionValue(region)}-${q ?? ""}-${drop.join(",")}`}
            next={page.next}
            category={category}
            region={regionValue(region)}
            q={q}
            drop={drop}
            today={today}
          />
        </FeedList>
      )}
    </div>
  );
}

/** 항목 0개: 한 단계 넓힌 지역(시안 Error-NoResults), 분야를 골랐으면 '다른 분야 보기'도 */
function Empty({
  category,
  region,
  q,
  sidos,
}: {
  category: CategorySlug | null;
  region: Region;
  q: string | null;
  sidos: Sido[];
}) {
  const wider = widen(region);
  if (q) {
    // 검색 0개: 지역 문구('…엔 아직 무료 항목이 없어요')를 쓰면 지역이 빈 것처럼 읽힌다
    const copy = searchNoResults(q, wider ? widenLabel(wider, sidos) : "");
    return (
      <EmptyState
        {...copy}
        primary={
          <Link href={feedHref({ region, category, q: null })} className={`${emptyPrimary} content-center`}>
            {copy.primary}
          </Link>
        }
        secondary={
          wider ? (
            <Link href={feedHref({ region: wider, category, q })} className={`${emptySecondary} content-center`}>
              {copy.secondary}
            </Link>
          ) : null
        }
      />
    );
  }
  const copy = noResults(placeName(region, sidos), wider ? widenLabel(wider, sidos) : "");
  return (
    <EmptyState
      {...copy}
      primary={
        wider ? (
          <Link href={feedHref({ region: wider, category, q })} className={`${emptyPrimary} content-center`}>
            {copy.primary}
          </Link>
        ) : null
      }
      secondary={
        category ? (
          <Link href={feedHref({ region, category: null, q })} className={`${emptySecondary} content-center`}>
            {copy.secondary}
          </Link>
        ) : null
      }
    />
  );
}
