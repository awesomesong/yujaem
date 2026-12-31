// 상세(시안 캔버스 '상세 가': DetailA-Phone·DetailA-PC·DetailA-TextCover, DESIGN.md Layout 상세)
// 출처 본문은 옮기지 않고 정보 줄과 출처 이름만, 원문은 아래 줄 '○○에서 보기'로(기관 첫 화면이면 '신청·문의: ○○')

import { DetailActionBar } from "@components/detail-action-bar";
import { DetailInfo, type DetailRow } from "@components/detail-info";
import { FeedCardTextCover } from "@components/feed-card-text-cover";
import { ChevronLeft } from "@components/icons";
import { LibraryList } from "@components/library-list";
import { Logo } from "@components/logo";
import { PosterViewer } from "@components/poster-viewer";
import { SourceLink } from "@components/source-link";
import Link from "next/link";
import type { ReactNode } from "react";
import { BackButton } from "@/app/feed-parts";
import type { LibraryGroup } from "@/lib/book-libraries";
import { category } from "@/lib/categories";
import { dateLine } from "@/lib/format";
import { type FeedItem, priceLabel } from "@/lib/item";

type Detail = FeedItem & {
  libraries: LibraryGroup[];
  timeText?: string | null;
  targetText?: string | null;
  creatorText?: string | null;
  originalUrl: string;
  originalSite: string;
  linksToOriginal?: boolean;
  credit: string;
};

export function ItemDetail({
  item,
  header,
  savedLink,
  saveButton,
}: {
  item: Detail;
  header: ReactNode;
  savedLink: ReactNode;
  saveButton: ReactNode;
}) {
  const c = category(item.category);
  const isBook = item.category === "book";
  // 책은 날짜 줄 없이 장소 자리에 소장 줄(card-copy.md 책). 소장 도서관이 둘 이상이면 그 줄 대신 목록(LibraryList)
  const listed = item.libraries.reduce((n, g) => n + g.libraries.length, 0) > 1;
  const all: DetailRow[] = [
    { kind: "date", value: isBook ? "" : dateLine(item) },
    { kind: "time", value: item.timeText ?? "" },
    { kind: "place", value: listed ? "" : item.place },
    { kind: "audience", value: item.targetText ?? "" },
  ];
  const rows = all.filter((r) => r.value);

  return (
    <>
      {/* 휴대폰: 뒤로 + 로고 + 저장함 */}
      <header className="flex h-(--c-app-header-phone-height) items-center gap-1 pr-2 pl-1 md:hidden">
        <BackButton label="뒤로" className="flex size-11 items-center justify-center">
          <ChevronLeft />
        </BackButton>
        <Link href="/" aria-label="유잼 홈" className="hit-area flex">
          <Logo className="h-5.5 w-auto" />
        </Link>
        <span className="flex-1" />
        {savedLink}
      </header>
      <div className="hidden md:block">{header}</div>

      <main className="pb-28 md:mx-auto md:max-w-container md:px-margin md:pt-5 md:pb-20">
        <BackButton className="hidden h-11 items-center gap-1 text-body-md text-on-surface-secondary md:inline-flex">
          <ChevronLeft />
          뒤로
        </BackButton>
        <div className="grid md:mt-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start md:gap-14">
          {item.imageUrl ? (
            <div className="overflow-hidden bg-surface-section md:rounded-lg">
              <PosterViewer src={item.imageUrl} title={item.title} />
            </div>
          ) : (
            <div className="flex justify-center bg-surface-section py-5 md:rounded-lg md:p-10">
              <div className="relative aspect-[2/3] w-49 overflow-hidden rounded-md md:w-full md:max-w-95">
                <FeedCardTextCover slug={item.category} title={item.title} />
              </div>
            </div>
          )}
          <div className="flex min-w-0 max-w-140 flex-col gap-2 px-margin-phone pt-5 md:gap-3 md:px-0 md:pt-2">
            <span className={`text-label-lg md:text-title-md ${c.ink}`}>{c.name}</span>
            <h1 className="text-headline-md md:text-headline-display">{item.title}</h1>
            {isBook && item.creatorText && (
              <p className="text-body-md text-on-surface-secondary md:text-body-lg">{item.creatorText}</p>
            )}
            {item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <span key={tag} className={`rounded-full px-2 py-0.75 text-label-md ${c.bg} ${c.ink}`}>
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <hr className="mt-2.5 mb-2 border-divider md:mt-4 md:mb-3" />
            {rows.length > 0 && <DetailInfo rows={rows} />}
            {listed && <LibraryList groups={item.libraries} />}
            <DetailActionBar
              price={priceLabel(item.tags)}
              endsOn={item.endsOn}
              periodUnclear={item.periodUnclear}
              saveButton={saveButton}
              sourceLink={
                <SourceLink href={item.originalUrl} siteName={item.originalSite} linkable={item.linksToOriginal} />
              }
            />
            <p className="mt-3.5 text-label-sm text-on-surface-muted">
              정보 출처 <b className="ml-1.5 text-label-md text-on-surface">{item.credit}</b>
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
