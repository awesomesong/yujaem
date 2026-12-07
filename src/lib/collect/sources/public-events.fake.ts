// 전국공연행사 가짜 출처: 실제 응답(2026-12-07)과 같은 칸 모양. 서울 밖(경기 수원·부산) 항목으로 지역 거르기를 확인한다
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { fakeSource, shiftDay } from "./fake-days";
import { normalizePublicEvent, PUBLIC_EVENTS_ID, type PublicEventRow } from "./public-events";

type Spec = Partial<PublicEventRow> & { name: string; start: number; end: number };

function row(today: string, { name, start, end, ...fields }: Spec): PublicEventRow {
  return {
    eventNm: name,
    opar: "가짜 아트홀 대공연장",
    eventCo: "클래식",
    eventStartDate: shiftDay(today, start),
    eventEndDate: shiftDay(today, end),
    eventStartTime: "19:30",
    eventEndTime: "21:00",
    chrgeInfo: "무료",
    mnnstNm: "가짜 아트홀",
    auspcInsttNm: "경기도 수원시청",
    admfee: "",
    entncAge: "초등학생 이상",
    dscntInfo: "",
    atpn: "",
    homepageUrl: "www.example.go.kr/arthall",
    rdnmadr: "경기도 수원시 팔달구 가짜로 1",
    lnmadr: "경기도 수원시 팔달구 가짜동 1",
    latitude: "37.27",
    longitude: "127.01",
    insttCode: "3740000",
    insttNm: "경기도 수원시",
    ...fields,
  };
}

/** 무료 3건(수원 2·부산 1) + 걸러져야 할 4건 */
export function publicEventsFakeRows(today = todayInSeoul()): PublicEventRow[] {
  return [
    row(today, { name: "가짜 수원 무료 음악회 <겨울>", start: 2, end: 2 }),
    row(today, { name: "가짜 수원 무료 국악 공연", start: 5, end: 6, homepageUrl: "https://example.go.kr/gugak" }),
    row(today, {
      name: "가짜 부산 무료 연극",
      start: 1,
      end: 3,
      rdnmadr: "부산광역시 해운대구 가짜로 2",
      lnmadr: "",
      mnnstNm: "가짜 해운대문화회관",
    }),
    row(today, { name: "가짜 유료 공연", start: 1, end: 1, chrgeInfo: "유료", admfee: "전석 10,000원" }),
    row(today, { name: "가짜 지난 공연", start: -400, end: -399 }),
    row(today, { name: "가짜 링크 없는 공연", start: 1, end: 1, homepageUrl: "" }),
    row(today, { name: "가짜 주소 없는 공연", start: 1, end: 1, rdnmadr: "", lnmadr: "" }),
  ];
}

export const publicEventsFakeSource = (rows: unknown[] = publicEventsFakeRows()): Source =>
  fakeSource(PUBLIC_EVENTS_ID, rows, normalizePublicEvent);
