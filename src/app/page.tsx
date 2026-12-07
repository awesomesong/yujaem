// 피드 첫 화면(DESIGN.md Layout 검색·피드, 시안 캔버스 SearchFlow-1Feed·CommonPhone·CommonPC)
// 첫 쪽은 서버에서 읽고, 더 불러오기만 클라이언트(FeedMore → /feed/more)
import { EmptyState, emptyPrimary } from "@components/empty-state";
import { FeedList } from "@components/feed-list";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { type CategorySlug, category as categoryInfo } from "@/lib/categories";
import { LOAD_FAILED, noResults } from "@/lib/empty-copy";
import { countFeed, type FeedPage, getFeedPage, parseCategory } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { FeedCardLink, FeedCategories, FeedHeader, FeedMore, FeedSearch } from "./feed-parts";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <FeedHeader />
      <div className="px-margin-phone pt-3 md:mx-auto md:max-w-container md:px-margin md:pt-8">
        <h1 className="mb-4 text-headline-md md:mb-6 md:text-headline-display">
          오늘 서울에서 <br className="md:hidden" />
          무료로 뭐 할까요?
        </h1>
        <FeedSearch />
      </div>
      <Suspense>
        <Feed searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Feed({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const category = parseCategory((await searchParams).category);
  // 오늘(한국 날짜)은 요청마다 정한다
  await connection();
  const today = todayInSeoul();

  let page: FeedPage;
  let total: number;
  try {
    [page, total] = await Promise.all([getFeedPage({ category }), countFeed(category)]);
  } catch {
    return (
      <>
        <FeedCategories selected={category ?? "all"} />
        <main className="md:mx-auto md:max-w-container">
          <EmptyState
            {...LOAD_FAILED}
            primary={
              <Link href={category ? `/?category=${category}` : "/"} className={`${emptyPrimary} content-center`}>
                {LOAD_FAILED.primary}
              </Link>
            }
          />
        </main>
      </>
    );
  }

  return (
    <>
      <FeedCategories selected={category ?? "all"} />
      <main className="px-margin-phone pt-3 pb-16 md:mx-auto md:max-w-container md:px-margin md:pt-7">
        <div className="mb-3.5 hidden items-baseline gap-2.5 md:flex">
          <h2 className="text-title-lg">{category ? categoryInfo(category).name : "전체"}</h2>
          <span className="text-label-xl text-on-surface-muted">{total.toLocaleString("ko-KR")}건</span>
        </div>
        {page.items.length === 0 ? (
          <Empty category={category} />
        ) : (
          <FeedList>
            {page.items.map((item) => (
              <FeedCardLink key={item.id} item={item} today={today} />
            ))}
            <FeedMore key={category ?? "all"} next={page.next} category={category} today={today} />
          </FeedList>
        )}
      </main>
    </>
  );
}

// 지역 고르기(조각 2) 전에는 서울 전체가 가장 넓은 범위라 '다른 분야 보기'만 둔다
function Empty({ category }: { category: CategorySlug | null }) {
  const copy = noResults("서울");
  return (
    <EmptyState
      {...copy}
      primary={
        category ? (
          <Link href="/" className={`${emptyPrimary} content-center`}>
            {copy.secondary}
          </Link>
        ) : null
      }
    />
  );
}
