import { EmptyState, emptyPrimary } from "@components/empty-state";
import { FeedList } from "@components/feed-list";
import { PageContainer } from "@components/page-container";
import { SectionHeader } from "@components/section-header";
import Link from "next/link";
import type { ReactNode } from "react";
import { SAVED_EMPTY } from "@/lib/empty-copy";
import type { FeedItem } from "@/lib/item";

export function SavedMain({ children }: { children: ReactNode }) {
  return (
    <PageContainer as="main" className="pt-4 pb-16 md:pt-8">
      {children}
    </PageContainer>
  );
}

export function SavedSections({
  ongoing,
  ended,
  sortMenu,
  clearEnded,
  card,
}: {
  ongoing: FeedItem[];
  ended: FeedItem[];
  sortMenu: ReactNode;
  clearEnded: ReactNode;
  card: (item: FeedItem, ended: boolean) => ReactNode;
}) {
  const count = ongoing.length + ended.length;
  return (
    <>
      <SectionHeader title="저장함" count={count} action={count > 0 && sortMenu} />
      {count === 0 && (
        <EmptyState
          {...SAVED_EMPTY}
          primary={
            <Link href="/" className={`${emptyPrimary} content-center`}>
              {SAVED_EMPTY.primary}
            </Link>
          }
        />
      )}
      {ongoing.length > 0 && <FeedList>{ongoing.map((item) => card(item, false))}</FeedList>}
      {ended.length > 0 && (
        <>
          <SectionHeader level="section" title="기간이 끝난 항목" count={ended.length} action={clearEnded} />
          <FeedList>{ended.map((item) => card(item, true))}</FeedList>
        </>
      )}
    </>
  );
}
