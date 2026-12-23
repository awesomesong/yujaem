// 없는 주소·내려간 항목(시안 캔버스 Error-NotFound): AppHeader만 두고 EmptyState

import { EmptyState, emptyPrimary } from "@components/empty-state";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PAGE_NOT_FOUND } from "@/lib/empty-copy";
import { PageHeader } from "./page-header";

export const metadata: Metadata = { title: PAGE_NOT_FOUND.title };

export default function NotFound() {
  return (
    <>
      <Suspense>
        <PageHeader />
      </Suspense>
      <main className="md:mx-auto md:max-w-container">
        <EmptyState
          {...PAGE_NOT_FOUND}
          titleAs="h1"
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
