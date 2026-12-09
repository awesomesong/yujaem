import Image from "next/image";

export type EmptyKind = "no-results" | "saved-empty" | "load-failed" | "offline" | "page-not-found";

/** FeedList 자리에 들어가는 빈 상태·오류. 클레이 아이콘 → 제목 → 한 줄 설명 → 주 버튼(+ 글 버튼) */
export function EmptyState({
  kind,
  title,
  description,
  primary,
  secondary,
  titleAs: Title = "h2",
}: {
  kind: EmptyKind;
  title: string;
  description: string;
  primary: React.ReactNode;
  secondary?: React.ReactNode;
  /** 화면 제목이 따로 없는 화면(없는 주소)은 h1. 한 화면에 h1 하나 */
  titleAs?: "h1" | "h2";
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
      {/* 두 줄이 되면 줄 길이를 맞춘다(검색어가 길면 '없어요'만 둘째 줄에 남던 것) */}
      <Title className="mb-2 text-title-lg text-balance break-keep">{title}</Title>
      <p className="mb-6 text-body-md break-keep text-on-surface-secondary">{description}</p>
      {primary}
      {secondary}
    </section>
  );
}

/** EmptyState의 주 버튼·글 버튼 모양 */
export const emptyPrimary = "h-(--c-button-primary-height) rounded-full bg-accent px-7 text-title-md text-on-accent";
export const emptySecondary = "mt-1 h-11 px-4 text-title-md text-on-surface-muted";
