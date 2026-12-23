// 저장함(시안 캔버스 '저장함 나', DESIGN.md Layout 저장함)
// 진행 중은 종료 임박순(상시는 맨 뒤) 또는 최근 저장순, 끝난 항목은 맨 아래 구역 + '모두 지우기'
import { EmptyState, emptyPrimary } from "@components/empty-state";
import { FeedList } from "@components/feed-list";
import { FeedLoading } from "@components/feed-loading";
import { SectionHeader } from "@components/section-header";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { LOAD_FAILED, SAVED_EMPTY } from "@/lib/empty-copy";
import { getSidoList } from "@/lib/feed-db";
import { todayInSeoul } from "@/lib/format";
import { pickRegion, REGION_COOKIE } from "@/lib/regions";
import { parseSort, splitSaved } from "@/lib/saved";
import { listSaved } from "@/lib/saves-db";
import { currentUser } from "@/lib/supabase/server";
import { FeedCardLink, FeedHeader } from "../feed-parts";
import { AskLogin, ClearEnded, SortMenu } from "./saved-parts";

export const metadata: Metadata = { title: "저장함" };

export default function SavedPage({ searchParams }: PageProps<"/saved">) {
  return (
    <Suspense fallback={<FeedLoading variant="saved" />}>
      <Saved searchParams={searchParams} />
    </Suspense>
  );
}

const main = "px-margin-phone pt-4 pb-16 md:mx-auto md:max-w-container md:px-margin md:pt-8";

async function Saved({ searchParams }: Pick<PageProps<"/saved">, "searchParams">) {
  const sort = parseSort((await searchParams).sort);
  await connection();
  const today = todayInSeoul();
  const sidos = await getSidoList();
  const region = pickRegion(null, (await cookies()).get(REGION_COOKIE)?.value, sidos);
  const header = <FeedHeader region={region} sidos={sidos} />;

  if (!(await currentUser())) {
    return (
      <>
        {header}
        <main className={main}>
          <h1 className="text-headline-md md:text-headline-display">저장함</h1>
          <AskLogin />
        </main>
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
      <main className={main}>
        <SectionHeader title="저장함" count={entries.length} action={entries.length > 0 && <SortMenu sort={sort} />} />
        {entries.length === 0 ? (
          <EmptyState
            {...SAVED_EMPTY}
            primary={
              <Link href="/" className={`${emptyPrimary} content-center`}>
                {SAVED_EMPTY.primary}
              </Link>
            }
          />
        ) : (
          <>
            {ongoing.length > 0 && (
              <FeedList>
                {ongoing.map((item) => (
                  <FeedCardLink key={item.id} item={item} today={today} showDday />
                ))}
              </FeedList>
            )}
            {ended.length > 0 && (
              <>
                <SectionHeader
                  level="section"
                  title="기간이 끝난 항목"
                  count={ended.length}
                  action={<ClearEnded ids={ended.map((item) => item.id)} />}
                />
                <FeedList>
                  {ended.map((item) => (
                    <FeedCardLink key={item.id} item={item} today={today} ended />
                  ))}
                </FeedList>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
