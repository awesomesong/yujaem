// OpenAI 지출 한도에 닿았을 때 슬랙(SLACK_WEBHOOK_URL)으로 하루 한 번 알린다(docs/tech/stack.md '자연어 검색').
// 그날 처음인지는 search_cache 표에 그날 표시를 넣는 데 성공했는지로 본다(여러 요청이 동시에 닿아도 한 번)
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../supabase/database.types";
import { slackAlert } from "../collect/alert";
import { todayInSeoul } from "../format";

export async function alertSpendLimitOnce(db: SupabaseClient<Database>, webhook: string | undefined) {
  if (!webhook) return;
  const { data } = await db
    .from("search_cache")
    .upsert(
      { key: `alert:spend-limit:${todayInSeoul()}`, normalized: "", result: {} },
      { onConflict: "key", ignoreDuplicates: true },
    )
    .select("key");
  if (!data?.length) return;
  try {
    await slackAlert(webhook)("[유잼 검색] OpenAI 지출 한도에 닿아 오늘 문장 검색이 단어 검색으로만 돼요");
  } catch {
    // 알림이 실패해도 검색은 그대로
  }
}
