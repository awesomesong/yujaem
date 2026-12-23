import { contactLine } from "@/lib/source-link";
import { ChevronRight } from "./icons";

/**
 * '○○에서 보기' 원문 버튼. 원문을 새 창으로 연다. 바깥 링크도 오른쪽 꺾쇠(anti-slop.md).
 * linkable이 아니면(원문 주소가 기관 누리집 첫 화면) 같은 자리에 누를 수 없는 '신청·문의: ○○'
 */
export function SourceLink({
  href,
  siteName,
  linkable = true,
}: {
  href: string;
  siteName: string;
  linkable?: boolean;
}) {
  if (!linkable) {
    return (
      <p className="line-clamp-2 min-w-0 flex-1 break-keep text-center text-body-md text-on-surface-secondary">
        {contactLine(siteName)}
      </p>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-(--c-button-primary-height) min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-title-md text-on-accent"
    >
      <span className="truncate">{siteName}에서 보기</span>
      <ChevronRight size={18} strokeWidth={2.5} className="flex-none" />
    </a>
  );
}
