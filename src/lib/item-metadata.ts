// 상세 화면의 검색 결과·공유 미리보기 정보(src/app/items/[id]/page.tsx generateMetadata)
import type { Metadata } from "next";
import { category } from "./categories";
import { dateLine } from "./format";
import type { FeedItem } from "./item";
import { OPEN_GRAPH_BASE, SITE_NAME, SITE_OG_IMAGE } from "./site";

type MetaItem = Pick<
  FeedItem,
  "category" | "title" | "imageUrl" | "startsOn" | "endsOn" | "periodUnclear" | "place"
> & {
  startsAt?: string | null;
  creatorText?: string | null;
};

export function itemMetadata(id: string, item: MetaItem): Metadata {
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
      // 카톡 미리보기 제목은 탭 제목처럼 '행사 이름 · 유잼'(사용자 결정). og 제목에는 layout의 제목 틀이 붙지 않아 직접 붙인다
      title: `${item.title} · ${SITE_NAME}`,
      description,
      url: `/items/${id}`,
      // 사진 없는 항목은 사이트 공유 사진으로(화면의 openGraph가 layout·파일 사진을 덮어 빠지지 않게)
      images: [item.imageUrl ?? SITE_OG_IMAGE],
    },
  };
}
