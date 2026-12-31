import type { ReactNode } from "react";
import { type CategorySlug, category as categoryInfo } from "@/lib/categories";
import { PageContainer } from "./page-container";

type IntroProps = { children: ReactNode } & (
  | { place: string; q?: string | null; title?: never }
  | { title: string; place?: never; q?: never }
);

export function FeedIntro({ place, q, title, children }: IntroProps) {
  return (
    <PageContainer className="pt-3 md:pt-8">
      {q ? (
        <h1 className="sr-only">'{q}' 검색 결과</h1>
      ) : (
        <h1 className="mb-4 text-headline-md md:mb-6 md:text-headline-display">
          {title ?? (
            <>
              오늘 {place}에서 <br className="md:hidden" />
              무료로 뭐 할까요?
            </>
          )}
        </h1>
      )}
      {children}
    </PageContainer>
  );
}

export function SearchExtras({ children }: { children: ReactNode }) {
  return <PageContainer className="flex flex-col gap-3 pt-3 md:gap-4 md:pt-4">{children}</PageContainer>;
}

export function FeedResults({
  searching,
  category,
  total,
  children,
}: {
  searching?: boolean;
  category?: CategorySlug | null;
  total: number;
  children: ReactNode;
}) {
  return (
    <PageContainer className="pt-3 pb-16 md:pt-7">
      {searching ? (
        <p className="mb-3 text-label-xl text-on-surface-muted">무료 항목 {total.toLocaleString("ko-KR")}개</p>
      ) : (
        <div className="mb-3.5 hidden items-baseline gap-2.5 md:flex">
          <h2 className="text-title-lg">{category ? categoryInfo(category).name : "전체"}</h2>
          <span className="text-label-xl text-on-surface-muted">{total.toLocaleString("ko-KR")}건</span>
        </div>
      )}
      {children}
    </PageContainer>
  );
}
