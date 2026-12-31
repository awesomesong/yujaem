import { notFound } from "next/navigation";
import { Recommendations } from "./recommendations";

export const metadata = { title: "추천", robots: { index: false } };

export default function RecommendationsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Recommendations />;
}
