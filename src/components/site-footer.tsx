// 피드 맨 아래 문서 링크와 운영자·문의(design/account-screens.md SiteFooter). 개인정보 처리방침은 이용약관보다 굵게(개인정보위 작성지침 88쪽)
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mb-8 px-margin-phone md:mx-auto md:max-w-container md:px-margin">
      <div className="rounded-lg bg-surface-section p-(--c-site-footer-padding) text-body-sm text-on-surface-muted">
        <nav aria-label="약관" className="-mt-3 mb-1 flex gap-4">
          <Link href="/terms" className="flex min-h-11 items-center text-title-sm text-on-surface-secondary">
            이용약관
          </Link>
          <Link href="/privacy" className="flex min-h-11 items-center text-title-sm font-bold text-on-surface">
            개인정보 처리방침
          </Link>
        </nav>
        <p>운영자 강송희</p>
        <p>
          문의 <a href="mailto:kshs24820@gmail.com">kshs24820@gmail.com</a> ·{" "}
          <a href="tel:010-8802-4820">010-8802-4820</a>
        </p>
      </div>
    </footer>
  );
}
