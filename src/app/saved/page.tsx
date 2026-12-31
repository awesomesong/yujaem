// 저장함(시안 캔버스 '저장함 나', DESIGN.md Layout 저장함)
// 진행 중은 종료 임박순(상시는 맨 뒤) 또는 최근 저장순, 끝난 항목은 맨 아래 구역 + '모두 지우기'

import { EmptyState, emptyPrimary } from "@components/empty-state";
import { FeedLoading } from "@components/feed-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { LOAD_FAILED } from "@/lib/empty-copy";
import { todayInSeoul } from "@/lib/format";
import { parseSort, splitSaved } from "@/lib/saved";
import { listSaved } from "@/lib/saves-db";
import { currentUser } from "@/lib/supabase/server";
import { FeedCardLink } from "../feed-parts";
import { PageHeader } from "../page-header";
import { AskLogin, ClearEnded, SortMenu } from "./saved-parts";
import { SavedMain, SavedSections } from "./saved-sections";

export const metadata: Metadata = { title: "저장함" };

export default function SavedPage({ searchParams }: PageProps<"/saved">) {
  return (
    <Suspense fallback={<FeedLoading variant="saved" />}>
      <Saved searchParams={searchParams} />
    </Suspense>
  );
}

async function Saved({ searchParams }: Pick<PageProps<"/saved">, "searchParams">) {
  const sort = parseSort((await searchParams).sort);
  await connection();
  const today = todayInSeoul();
  const header = <PageHeader />;

  const user = await currentUser();
  if (!user) {
    return (
      <>
        {header}
        <SavedMain>
          <h1 className="text-headline-md md:text-headline-display">저장함</h1>
          <AskLogin />
        </SavedMain>
      </>
    );
  }

  let entries: Awaited<ReturnType<typeof listSaved>>;
  try {
    entries = await listSaved();
  } catch {
    return (
      <>
        {header}
        <main className="md:mx-auto md:max-w-container">
          <EmptyState
            {...LOAD_FAILED}
            primary={
              <Link href="/saved" className={`${emptyPrimary} content-center`}>
                {LOAD_FAILED.primary}
              </Link>
            }
          />
        </main>
      </>
    );
  }

  const { ongoing, ended } = splitSaved(entries, today, sort);
  return (
    <>
      {header}
      <SavedMain>
        <SavedSections
          ongoing={ongoing}
          ended={ended}
          sortMenu={<SortMenu sort={sort} />}
          clearEnded={<ClearEnded userId={user.id} ids={ended.map((item) => item.id)} />}
          card={(item, ended) => (
            <FeedCardLink key={item.id} item={item} today={today} showDday={!ended} ended={ended} />
          )}
        />
      </SavedMain>
    </>
  );
}
