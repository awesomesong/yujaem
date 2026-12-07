import Image from "next/image";

export type EmptyKind = "no-results" | "saved-empty" | "load-failed" | "offline" | "page-not-found";

/** FeedList 자리에 들어가는 빈 상태·오류. 클레이 아이콘 → 제목 → 한 줄 설명 → 주 버튼(+ 글 버튼) */
export function EmptyState({
  kind,
  title,
  description,
  primary,
  secondary,
}: {
  kind: EmptyKind;
  title: string;
  description: string;
  primary: React.ReactNode;
  secondary?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col items-center px-4 pt-10 pb-14 text-center">
      <Image
        src={`/design/states/${kind}.webp`}
        alt=""
        width={180}
        height={180}
        className="mb-5 size-35 object-contain md:size-45"
      />
      <h2 className="mb-2 text-title-lg break-keep">{title}</h2>
      <p className="mb-6 text-body-md break-keep text-on-surface-secondary">{description}</p>
      {primary}
      {secondary}
    </section>
  );
}

/** EmptyState의 주 버튼·글 버튼 모양 */
export const emptyPrimary = "h-(--c-button-primary-height) rounded-full bg-accent px-7 text-title-md text-on-accent";
export const emptySecondary = "mt-1 h-11 px-4 text-title-md text-on-surface-muted";
