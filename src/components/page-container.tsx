import type { ReactNode } from "react";

/** 피드·저장함의 본문 폭. 화면마다 다른 위아래 간격은 사용하는 쪽에서 정한다. */
export function PageContainer({
  as: Tag = "div",
  className = "",
  children,
}: {
  as?: "div" | "main";
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={`px-margin-phone md:mx-auto md:max-w-container md:px-margin ${className}`}>{children}</Tag>;
}
