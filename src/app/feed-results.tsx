// 피드·검색의 결과 자리: 개수 줄 + 카드 격자, 또는 빈 화면·읽기 실패(DESIGN.md Layout, empty-copy.ts)
import { EmptyState, emptyPrimary, emptySecondary } from "@components/empty-state";
import { FeedList } from "@components/feed-list";
import Link from "next/link";
import { type CategorySlug, category as categoryInfo } from "@/lib/categories";
import { LOAD_FAILED, noResults, searchNoResults } from "@/lib/empty-copy";
import {
  countFeed,
  countSearch,
  type FeedFilter,
  type FeedPage,
  getFeedPage,
  getSearchPage,
  isSearchFilter,
} from "@/lib/feed-db";
import { feedHref } from "@/lib/feed-href";
import { placeName, type Region, regionValues, type Sido, widen, widenLabel } from "@/lib/regions";
import type { SearchFilter } from "@/lib/search/conditions";
import type { SearchPlan } from "@/lib/search/plan";
import type { Droppable } from "@/lib/search/resolve";
import { encodeSearchState } from "@/lib/search/state";
import { FeedCardLink, FeedMore } from "./feed-parts";

/** 결과 자리: 개수 줄 + 격자(또는 빈 화면·읽기 실패). 검색이면 '무료 항목 N개', 피드면 PC에서 분야 이름 + 건수 */
export async function Results({
  filter,
  category,
  region,
  q,
  drop,
  sidos,
  today,
  empty,
}: {
  /** 피드(고른 분야·지역) 또는 검색 결과(search/filter.ts) */
  filter: FeedFilter | SearchFilter;
  category: CategorySlug | null;
  region: Region;
  q: string | null;
  drop: readonly Droppable[];
  sidos: Sido[];
  today: string;
  /** 검색 결과 0개 화면의 링크(search/plan.ts) */
  empty?: SearchPlan["empty"];
}) {
  const search = isSearchFilter(filter) ? filter : null;
  const searching = search !== null;
  const selection = search?.regions ?? region;
  let page: FeedPage | null = null;
  let total = 0;
  try {
    [page, total] = isSearchFilter(filter)
      ? await Promise.all([getSearchPage(filter), countSearch(filter)])
      : await Promise.all([getFeedPage(filter), countFeed(filter)]);
  } catch {
    page = null;
  }
  if (!page) {
    return (
      <div className="md:mx-auto md:max-w-container">
        <EmptyState
          {...LOAD_FAILED}
          primary={
            <Link
              href={feedHref({ region: selection, category, q, drop })}
              className={`${emptyPrimary} content-center`}
            >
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
        empty && q ? (
          <SearchEmpty q={q} links={empty} />
        ) : (
          <Empty category={category} region={region} q={q} sidos={sidos} />
        )
      ) : (
        <FeedList>
          {page.items.map((item) => (
            <FeedCardLink key={item.id} item={item} today={today} />
          ))}
          <FeedMore
            key={`${category ?? "all"}-${regionValues(selection)}-${q ?? ""}-${drop.join(",")}`}
            next={page.next}
            category={category}
            region={regionValues(selection)}
            q={q}
            drop={drop}
            state={search ? encodeSearchState(search) : null}
            today={today}
          />
        </FeedList>
      )}
    </div>
  );
}

/** 검색 0개: 지역 문구('…엔 아직 무료 항목이 없어요')를 쓰면 지역이 빈 것처럼 읽혀 검색어를 보인다. 링크는 search/plan.ts가 정한다 */
function SearchEmpty({ q, links }: { q: string; links: SearchPlan["empty"] }) {
  const copy = searchNoResults(q, links.widen?.label ?? "");
  return (
    <EmptyState
      {...copy}
      primary={
        <Link href={links.clearHref} className={`${emptyPrimary} content-center`}>
          {copy.primary}
        </Link>
      }
      secondary={
        links.widen ? (
          <Link href={links.widen.href} className={`${emptySecondary} content-center`}>
            {copy.secondary}
          </Link>
        ) : null
      }
    />
  );
}

/** 피드 항목 0개: 한 단계 넓힌 지역(시안 Error-NoResults), 분야를 골랐으면 '다른 분야 보기'도 */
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
