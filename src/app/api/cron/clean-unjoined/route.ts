// 가입 전 계정 정리 하루 한 번: 소셜 로그인만 하고 하루 넘게 약관에 동의하지 않은 계정을 지운다(정의는 unjoined_users 한 곳).
// 동의 창을 닫지 않고 떠난 사람, 닫을 때 지우기에 실패한 사람이 남기 때문이다. 결과는 개수만 돌려준다(개인정보 없음)
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
import { deleteUnjoined } from "@/lib/delete-account";
import { adminDb } from "@/lib/supabase/clients";

const IDLE = "24 hours";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  const { data, error } = await adminDb().rpc("unjoined_users", { idle: IDLE });
  if (error) return new Response("목록을 읽지 못함", { status: 500 });
  let deleted = 0;
  let failed = 0;
  // 하나가 실패해도 나머지는 계속한다. 남은 계정은 다음 날 다시 지운다
  for (const { user_id } of data) {
    try {
      if (await deleteUnjoined(user_id, IDLE)) deleted += 1;
    } catch {
      failed += 1;
    }
  }
  return Response.json({ deleted, failed });
}
