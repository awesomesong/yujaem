// 상세(시안 캔버스 '상세 가': DetailA-Phone·DetailA-PC·DetailA-TextCover, DESIGN.md Layout 상세)
// 출처 본문은 옮기지 않고 정보 줄과 출처 이름만, 원문은 아래 줄 '○○에서 보기'로

import { DetailActionBar } from "@components/detail-action-bar";
import { DetailInfo, type DetailRow } from "@components/detail-info";
import { FeedCardTextCover } from "@components/feed-card-text-cover";
import { ChevronLeft } from "@components/icons";
import { Logo } from "@components/logo";
import { PosterViewer } from "@components/poster-viewer";
import { SourceLink } from "@components/source-link";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { category } from "@/lib/categories";
import { PAGE_NOT_FOUND } from "@/lib/empty-copy";
import { getItem as fetchItem } from "@/lib/feed-db";
import { dateLine } from "@/lib/format";
import { OPEN_GRAPH_BASE, SITE_OG_IMAGE } from "@/lib/site";
import { BackButton, ItemSaveButton, SavedListLink } from "../../feed-parts";
import { PageHeader } from "../../page-header";

// 탭 제목과 본문이 같은 요청에서 항목을 한 번만 읽게
const getItem = cache(fetchItem);

export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = await getItem(id);
  if (!item) return { title: PAGE_NOT_FOUND.title };
  // 설명은 화면의 정보 줄 사실만 잇는다(소개 문장은 쓰지 않는다). 책은 날짜 대신 저자·출판사
  const description = [
    category(item.category).name,
    item.category === "book" ? item.creatorText : dateLine(item),
    item.place,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    title: item.title,
    description,
    alternates: { canonical: `/items/${id}` },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      title: item.title,
      description,
      url: `/items/${id}`,
      // 사진 없는 항목은 사이트 공유 사진으로(화면의 openGraph가 위의 사진 파일을 덮어 빠지지 않게)
      images: [item.imageUrl ?? SITE_OG_IMAGE],
    },
  };
}

export default function ItemPage({ params }: PageProps<"/items/[id]">) {
  return (
    <Suspense>
      <Item params={params} />
    </Suspense>
  );
}

async function Item({ params }: Pick<PageProps<"/items/[id]">, "params">) {
  const item = await getItem((await params).id);
  if (!item) notFound();
  // PC 머리줄의 지역 버튼: 기억한 지역을 보이고, 바꾸면 그 지역 피드로
  const c = category(item.category);
  const isBook = item.category === "book";
  // 책은 날짜 줄 없이 장소 자리에 소장 줄(card-copy.md 책)
  const all: DetailRow[] = [
    { kind: "date", value: isBook ? "" : dateLine(item) },
    { kind: "time", value: item.timeText ?? "" },
    { kind: "place", value: item.place },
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
        <SavedListLink className="flex size-11 items-center justify-center" />
      </header>
      <div className="hidden md:block">
        <PageHeader />
      </div>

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
          <div className="flex max-w-140 flex-col gap-2 px-margin-phone pt-5 md:gap-3 md:px-0 md:pt-2">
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
            <DetailInfo rows={rows} />
            <DetailActionBar
              endsOn={item.endsOn}
              periodUnclear={item.periodUnclear}
              saveButton={<ItemSaveButton item={item} variant="detail" />}
              sourceLink={<SourceLink href={item.originalUrl} siteName={item.originalSite} />}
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
