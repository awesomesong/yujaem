import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Showcase } from "./showcase";

export const metadata: Metadata = {
  title: "컴포넌트 견본 · 유잼",
  robots: { index: false },
};

/** 공통 컴포넌트와 상태를 한곳에 늘어놓은 개발용 페이지. 운영 빌드에서는 없다 */
export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Showcase />;
}
