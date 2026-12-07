import { ChevronRight } from "./icons";

/** '○○에서 보기' 원문 버튼. 원문을 새 창으로 연다. 바깥 링크도 오른쪽 꺾쇠(anti-slop.md) */
export function SourceLink({ href, siteName }: { href: string; siteName: string }) {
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
