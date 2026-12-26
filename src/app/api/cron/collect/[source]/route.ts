// 출처별 하루 한 번 수집. Vercel Cron이 Authorization: Bearer CRON_SECRET로 부른다
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
// ?dry=1이면 저장·알림 없이 고르기 결과의 수만 돌려준다(규칙을 바꾼 뒤 실제 출처로 확인)
import { slackAlert } from "@/lib/collect/alert";
import { collect } from "@/lib/collect/run";
import { CULTURE_INFO_ID, cultureInfoSource } from "@/lib/collect/sources/culture-info";
import { GOV24_ID, gov24Source } from "@/lib/collect/sources/gov24";
import { LIBRARY_ID, librarySource } from "@/lib/collect/sources/library";
import { LIFELONG_LEARNING_ID, lifelongLearningSource } from "@/lib/collect/sources/lifelong-learning";
import { PUBLIC_EVENTS_ID, publicEventsSource } from "@/lib/collect/sources/public-events";
import {
  SEOUL_BOOKING_CULTURE_ID,
  SEOUL_BOOKING_EDUCATION_ID,
  SEOUL_BOOKING_SPORT_ID,
  seoulBookingSource,
} from "@/lib/collect/sources/seoul-booking";
import { SEOUL_CULTURE_ID, seoulCultureSource } from "@/lib/collect/sources/seoul-culture";
import { TOUR_FESTIVAL_ID, tourFestivalSource } from "@/lib/collect/sources/tour-festival";
import { YOUTH_ID, youthSource } from "@/lib/collect/sources/youth";
import { memoryStore } from "@/lib/collect/store-memory";
import { loadRegions, supabaseStore } from "@/lib/collect/store-supabase";
import type { Source } from "@/lib/collect/types";
import { adminDb } from "@/lib/supabase/clients";

// 300초까지(collection.md 2절)
export const maxDuration = 300;

/** 출처마다 키 이름(.env.example). 앞 이름부터 찾고, 공공데이터포털 출처는 마지막에 DATA_GO_KR_KEY */
function key(...names: string[]) {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  throw new Error(`${names[0]} 환경 변수가 없음`);
}

const SOURCES: Record<string, () => Source> = {
  [SEOUL_CULTURE_ID]: () => seoulCultureSource(key("SEOUL_CULTURE_INFO_API_KEY", "SEOUL_OPENAPI_KEY")),
  [PUBLIC_EVENTS_ID]: () => publicEventsSource(key("EVENTS_API_KEY", "DATA_GO_KR_KEY")),
  // CULTURE_INFO_API_KEY는 INFO_API_KEY의 옛 이름
  [CULTURE_INFO_ID]: () => cultureInfoSource(key("INFO_API_KEY", "CULTURE_INFO_API_KEY", "DATA_GO_KR_KEY")),
  [TOUR_FESTIVAL_ID]: () => tourFestivalSource(key("SIGHTSEEING_API_KEY", "DATA_GO_KR_KEY")),
  [SEOUL_BOOKING_CULTURE_ID]: () =>
    seoulBookingSource("culture", key("SEOUL_CULTURE_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
  [SEOUL_BOOKING_SPORT_ID]: () => seoulBookingSource("sport", key("SEOUL_SPORT_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
  [LIFELONG_LEARNING_ID]: () => lifelongLearningSource(key("EDUCATION_API_KEY", "DATA_GO_KR_KEY")),
  [SEOUL_BOOKING_EDUCATION_ID]: () =>
    seoulBookingSource("education", key("SEOUL_EDUCATION_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
  [GOV24_ID]: () => gov24Source(key("KOREA_PUBLIC_SERVICE_API_KEY", "DATA_GO_KR_KEY")),
  [YOUTH_ID]: () => youthSource(key("YOUTH_API_KEY")),
  [LIBRARY_ID]: () => librarySource(key("LIBRARY_API_KEY")),
};

export async function GET(request: Request, ctx: RouteContext<"/api/cron/collect/[source]">) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  const { source: id } = await ctx.params;
  const params = new URL(request.url).searchParams;
  // 이전 테스트 요청이 실수로 외부 API를 호출하거나 DB에 쓰지 않도록 거절한다.
  if (params.has("fake")) return new Response(null, { status: 400 });
  const entry = Object.hasOwn(SOURCES, id) ? SOURCES[id] : undefined;
  if (!entry) return new Response("없는 출처", { status: 404 });

  const db = adminDb();
  const source = entry();
  // ?dry=1: 지역 표만 읽고 메모리 저장소로 돌려 DB에 쓰지 않고 알리지 않는다. 받은 수·남는 수·거른 이유별 수·애매한 요금 글만
  if (params.get("dry") === "1") {
    const run = await collect(source, memoryStore().store, await loadRegions(db));
    return Response.json(
      { received: run.received, free: run.free, rejected: run.rejected, unclearFees: run.unclearFees },
      { status: run.error ? 500 : 200 },
    );
  }
  // 알림은 슬랙 웹훅 주소가 있을 때만(.env.example). 요금이 애매해 뺀 행사는 원문 점검과 같은 채널로 보낸다(collection.md 1절)
  const webhook = process.env.SLACK_WEBHOOK_URL;
  const alert = webhook ? slackAlert(webhook) : undefined;
  const feeWebhook = process.env.SLACK_CHECK_WEBHOOK_URL || webhook;
  const run = await collect(source, supabaseStore(db), {
    ...(await loadRegions(db)),
    alert,
    feeAlert: feeWebhook ? slackAlert(feeWebhook) : undefined,
  });
  return Response.json(run, { status: run.error ? 500 : 200 });
}
