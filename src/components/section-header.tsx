/** 목록 위 제목 줄: 제목 + 개수 + 오른쪽 동작 하나. 끝난 구역은 위에 선 */
export function SectionHeader({
  title,
  count,
  action,
  level = "page",
}: {
  title: string;
  count: number;
  action?: React.ReactNode;
  /** page: 저장함 머리, section: '기간이 끝난 항목' */
  level?: "page" | "section";
}) {
  const Heading = level === "page" ? "h1" : "h2";
  return (
    <div
      className={`flex items-center gap-2.5 ${level === "section" ? "mt-10 border-t border-divider pt-6" : ""} mb-4 md:mb-6`}
    >
      <Heading
        className={
          level === "page" ? "text-headline-md md:text-headline-display" : "text-body-lg-strong md:text-title-lg"
        }
      >
        {title}
      </Heading>
      <span className="text-title-md text-on-surface-muted">{count}개</span>
      <span className="flex-1" />
      {action}
    </div>
  );
}
