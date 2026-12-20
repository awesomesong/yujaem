// 피드 말고 화면들(저장함·상세·없는 주소·약관·탈퇴)의 PC 머리줄. 지역 목록을 못 읽어도 '전국'으로 그리고 화면은 연다.
// 쿠키를 읽으므로 각 화면의 Suspense 안에서 쓴다
import { loadSidos, rememberedRegion } from "@/lib/feed-db";
import { FeedHeader } from "./feed-parts";

export async function PageHeader() {
  const [{ sidos }, region] = await Promise.all([loadSidos(), rememberedRegion()]);
  return <FeedHeader region={region} sidos={sidos} />;
}
