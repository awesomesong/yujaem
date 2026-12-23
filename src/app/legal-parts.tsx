// /terms·/privacy 공통 화면(design/account-screens.md LegalPage, 시안 mockups/withdraw-and-legal/ 문서 B안).
// 휴대폰 머리줄은 뒤로 + 로고, PC는 피드와 같은 머리줄. 글은 docs/legal/ 원본 그대로

import { ChevronLeft } from "@components/icons";
import { LegalDocBody } from "@components/legal-doc-body";
import { Logo } from "@components/logo";
import { SiteFooter } from "@components/site-footer";
import Link from "next/link";
import { Suspense } from "react";
import type { LegalDoc } from "@/lib/legal-doc";
import { BackButton } from "./feed-parts";
import { PageHeader } from "./page-header";

type Kind = "terms" | "privacy";

const TABS: { kind: Kind; href: string; label: string }[] = [
  { kind: "terms", href: "/terms", label: "이용약관" },
  { kind: "privacy", href: "/privacy", label: "개인정보 처리방침" },
];

function Toc({ doc, className }: { doc: LegalDoc; className: string }) {
  return (
    <nav aria-label="목차" className={className}>
      <p className="mb-1.5 text-title-sm">목차</p>
      <ol className="flex flex-col">
        {doc.toc.map((t, n) => (
          <li key={t.id}>
            {/* replace: 목차 이동은 기록을 남기지 않아 뒤로 한 번이면 약관 밖으로 나간다 */}
            <Link
              href={`#${t.id}`}
              replace
              className="flex min-h-11 items-center text-body-sm text-on-surface-secondary"
            >
              {n + 1}. {t.label.replace(/^\d+\.\s*/, "")}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LegalPage({ doc, kind }: { doc: LegalDoc; kind: Kind }) {
  return (
    <>
      <header className="flex h-(--c-app-header-phone-height) items-center gap-1 pr-2 pl-1 md:hidden">
        <BackButton label="뒤로" className="flex size-11 items-center justify-center">
          <ChevronLeft />
        </BackButton>
        <Link href="/" aria-label="유잼 홈" className="hit-area flex">
          <Logo className="h-5.5 w-auto" />
        </Link>
      </header>
      <div className="hidden md:block">
        <Suspense>
          <PageHeader />
        </Suspense>
      </div>

      <main className="px-margin-phone pt-2 pb-12 md:mx-auto md:grid md:max-w-(--c-legal-page-width) md:grid-cols-[var(--c-legal-toc-width)_minmax(0,1fr)] md:gap-12 md:px-margin md:pt-8">
        <div className="hidden md:block">
          <Toc doc={doc} className="sticky top-8" />
        </div>
        <article className="min-w-0">
          <nav
            aria-label="문서"
            className="mb-6 flex h-(--c-legal-tabs-height) gap-1 rounded-full bg-surface-section p-(--c-legal-tabs-padding)"
          >
            {TABS.map((t) => (
              <Link
                key={t.kind}
                href={t.href}
                replace // 문서 탭 전환도 기록을 남기지 않는다(뒤로 한 번이면 약관 밖으로)
                aria-current={t.kind === kind ? "page" : undefined}
                className={`flex flex-1 items-center justify-center rounded-full text-title-sm ${
                  t.kind === kind ? "bg-surface font-bold text-on-surface" : "text-on-surface-muted"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <h1 className="text-headline-md md:text-headline-display">{doc.title}</h1>
          {doc.effective && (
            <p className="mt-1.5 mb-5 text-body-sm text-on-surface-muted">시행일 {doc.effective.label}</p>
          )}
          <Toc doc={doc} className="mb-8 rounded-lg bg-surface-section p-(--c-legal-toc-padding) md:hidden" />
          <LegalDocBody blocks={doc.blocks} />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
