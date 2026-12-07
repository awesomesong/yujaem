import { notFound, redirect } from "next/navigation";

// 피드 첫 화면은 조각 1에서 만든다. 그 전까지 개발 중에는 컴포넌트 견본으로 보낸다
export default function Home() {
  if (process.env.NODE_ENV === "production") notFound();
  redirect("/dev/components");
}
