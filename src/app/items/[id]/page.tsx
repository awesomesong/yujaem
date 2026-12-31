import { ItemDetail } from "@components/item-detail";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { PAGE_NOT_FOUND } from "@/lib/empty-copy";
import { getItem as fetchItem } from "@/lib/feed-db";
import { itemMetadata } from "@/lib/item-metadata";
import { ItemSaveButton, SavedListLink } from "../../feed-parts";
import { PageHeader } from "../../page-header";

// 탭 제목과 본문이 같은 요청에서 항목을 한 번만 읽게
const getItem = cache(fetchItem);

export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = await getItem(id);
  if (!item) return { title: PAGE_NOT_FOUND.title };
  return itemMetadata(id, item);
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
  return (
    <ItemDetail
      item={item}
      header={<PageHeader />}
      savedLink={<SavedListLink className="flex size-11 items-center justify-center" />}
      saveButton={<ItemSaveButton item={item} variant="detail" />}
    />
  );
}
