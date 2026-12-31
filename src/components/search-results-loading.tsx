// 검색 결과를 기다리는 동안 결과 자리에 보이는 회색 카드(DESIGN.md SearchResultsLoading, spec.md 수용 조건 7)
import { PageContainer } from "./page-container";
import { SkeletonCards, SkeletonLine } from "./skeleton-cards";

export function SearchResultsLoading() {
  return (
    <PageContainer className="pt-3 pb-16 md:pt-7">
      <p role="status" className="sr-only">
        불러오는 중이에요
      </p>
      <div aria-hidden="true" data-testid="search-skeleton-card">
        <SkeletonLine className="mb-3 text-label-xl" bone="h-3.5 w-24" />
        <SkeletonCards />
      </div>
    </PageContainer>
  );
}
