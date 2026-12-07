// 없는 주소·내려간 항목(시안 캔버스 Error-NotFound): AppHeader만 두고 EmptyState
import { EmptyState, emptyPrimary } from "@components/empty-state";
import Link from "next/link";
import { PAGE_NOT_FOUND } from "@/lib/empty-copy";
import { FeedHeader } from "./feed-parts";

export default function NotFound() {
  return (
    <>
      <FeedHeader />
      <main className="md:mx-auto md:max-w-container">
        <EmptyState
          {...PAGE_NOT_FOUND}
          primary={
            <Link href="/" className={`${emptyPrimary} content-center`}>
              {PAGE_NOT_FOUND.primary}
            </Link>
          }
        />
      </main>
    </>
  );
}
