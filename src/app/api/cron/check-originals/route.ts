// 원문 점검 하루 한 번. ?dry=1이면 아무것도 바꾸지 않고 결과만 돌려준다
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
import { slackAlert } from "@/lib/collect/alert";
import { checkOriginals } from "@/lib/collect/check-originals";
import { supabaseCheckStore } from "@/lib/collect/check-store";
import { adminDb } from "@/lib/supabase/clients";

// 240초에 멈추고 남은 시간에 기록한다(collection.md 1절)
export const maxDuration = 300;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  // 원문 점검은 수집 알림과 다른 채널로. 따로 넣지 않았으면 수집 알림 채널로 보낸다(collection.md 1절)
  const webhook = process.env.SLACK_CHECK_WEBHOOK_URL || process.env.SLACK_WEBHOOK_URL;
  const report = await checkOriginals(supabaseCheckStore(adminDb()), {
    alert: webhook ? slackAlert(webhook) : undefined,
    dry: new URL(request.url).searchParams.get("dry") === "1",
  });
  return Response.json(report);
}
