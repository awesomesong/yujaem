// 출처별 하루 한 번 수집. Vercel Cron이 Authorization: Bearer CRON_SECRET로 부른다
// https://vercel.com/docs/cron-jobs/manage-cron-jobs
// 개발에서만 ?fake=1이면 가짜 출처를 쓴다(E2E와 화면 확인용, 실제 출처를 부르지 않음)
import { slackAlert } from "@/lib/collect/alert";
import { collect } from "@/lib/collect/run";
import { CULTURE_INFO_ID, cultureInfoSource } from "@/lib/collect/sources/culture-info";
import { cultureInfoFakeSource } from "@/lib/collect/sources/culture-info.fake";
import { GOV24_ID, gov24Source } from "@/lib/collect/sources/gov24";
import { gov24FakeSource } from "@/lib/collect/sources/gov24.fake";
import { LIBRARY_ID, librarySource } from "@/lib/collect/sources/library";
import { libraryFakeSource } from "@/lib/collect/sources/library.fake";
import { LIFELONG_LEARNING_ID, lifelongLearningSource } from "@/lib/collect/sources/lifelong-learning";
import { lifelongLearningFakeSource } from "@/lib/collect/sources/lifelong-learning.fake";
import { PUBLIC_EVENTS_ID, publicEventsSource } from "@/lib/collect/sources/public-events";
import { publicEventsFakeSource } from "@/lib/collect/sources/public-events.fake";
import {
  SEOUL_BOOKING_CULTURE_ID,
  SEOUL_BOOKING_EDUCATION_ID,
  SEOUL_BOOKING_SPORT_ID,
  seoulBookingSource,
} from "@/lib/collect/sources/seoul-booking";
import {
  seoulBookingCultureFakeSource,
  seoulBookingEducationFakeSource,
  seoulBookingSportFakeSource,
} from "@/lib/collect/sources/seoul-booking.fake";
import { SEOUL_CULTURE_ID, seoulCultureSource } from "@/lib/collect/sources/seoul-culture";
import { seoulCultureFakeSource } from "@/lib/collect/sources/seoul-culture.fake";
import { TOUR_FESTIVAL_ID, tourFestivalSource } from "@/lib/collect/sources/tour-festival";
import { tourFestivalFakeSource } from "@/lib/collect/sources/tour-festival.fake";
import { YOUTH_ID, youthSource } from "@/lib/collect/sources/youth";
import { youthFakeSource } from "@/lib/collect/sources/youth.fake";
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

const SOURCES: Record<string, { real: () => Source; fake: () => Source }> = {
  [SEOUL_CULTURE_ID]: {
    real: () => seoulCultureSource(key("SEOUL_CULTURE_INFO_API_KEY", "SEOUL_OPENAPI_KEY")),
    fake: () => seoulCultureFakeSource(),
  },
  [PUBLIC_EVENTS_ID]: {
    real: () => publicEventsSource(key("EVENTS_API_KEY", "DATA_GO_KR_KEY")),
    fake: () => publicEventsFakeSource(),
  },
  [CULTURE_INFO_ID]: {
    // CULTURE_INFO_API_KEY는 INFO_API_KEY의 옛 이름
    real: () => cultureInfoSource(key("INFO_API_KEY", "CULTURE_INFO_API_KEY", "DATA_GO_KR_KEY")),
    fake: () => cultureInfoFakeSource(),
  },
  [TOUR_FESTIVAL_ID]: {
    real: () => tourFestivalSource(key("SIGHTSEEING_API_KEY", "DATA_GO_KR_KEY")),
    fake: () => tourFestivalFakeSource(),
  },
  [SEOUL_BOOKING_CULTURE_ID]: {
    real: () => seoulBookingSource("culture", key("SEOUL_CULTURE_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
    fake: () => seoulBookingCultureFakeSource(),
  },
  [SEOUL_BOOKING_SPORT_ID]: {
    real: () => seoulBookingSource("sport", key("SEOUL_SPORT_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
    fake: () => seoulBookingSportFakeSource(),
  },
  [LIFELONG_LEARNING_ID]: {
    real: () => lifelongLearningSource(key("EDUCATION_API_KEY", "DATA_GO_KR_KEY")),
    fake: () => lifelongLearningFakeSource(),
  },
  [SEOUL_BOOKING_EDUCATION_ID]: {
    real: () => seoulBookingSource("education", key("SEOUL_EDUCATION_BOOKING_API_KEY", "SEOUL_OPENAPI_KEY")),
    fake: () => seoulBookingEducationFakeSource(),
  },
  [GOV24_ID]: {
    real: () => gov24Source(key("KOREA_PUBLIC_SERVICE_API_KEY", "DATA_GO_KR_KEY")),
    fake: () => gov24FakeSource(),
  },
  [YOUTH_ID]: {
    real: () => youthSource(key("YOUTH_API_KEY")),
    fake: () => youthFakeSource(),
  },
  [LIBRARY_ID]: {
    real: () => librarySource(key("LIBRARY_API_KEY")),
    fake: () => libraryFakeSource(),
  },
};

export async function GET(request: Request, ctx: RouteContext<"/api/cron/collect/[source]">) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("권한 없음", { status: 401 });
  }
  const { source: id } = await ctx.params;
  const fake = process.env.NODE_ENV !== "production" && new URL(request.url).searchParams.get("fake") === "1";
  const entry = Object.hasOwn(SOURCES, id) ? SOURCES[id] : undefined;
  if (!entry) return new Response("없는 출처", { status: 404 });

  const db = adminDb();
  // 깨진 글자 알림은 슬랙 웹훅 주소가 있을 때만(.env.example)
  const webhook = process.env.SLACK_WEBHOOK_URL;
  const alert = webhook ? slackAlert(webhook) : undefined;
  const run = await collect(fake ? entry.fake() : entry.real(), supabaseStore(db), {
    ...(await loadRegions(db)),
    alert,
  });
  return Response.json(run, { status: run.error ? 500 : 200 });
}
