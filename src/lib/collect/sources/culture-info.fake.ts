// 한눈에보는문화정보 가짜 출처: 목록(period2)과 상세(detail2) 칸 모양 그대로, 상세를 붙인 원본으로 준다
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { CULTURE_INFO_ID, type CultureInfoRaw, normalizeCultureInfo } from "./culture-info";
import { compactDay, fakeSource } from "./fake-days";

type Spec = {
  seq: string;
  title: string;
  realm?: string;
  area?: string;
  sigungu?: string;
  price?: string;
  url?: string;
};

function raw(
  today: string,
  { seq, title, realm = "전시", area = "대구", sigungu = "중구", price = "무료", url }: Spec,
) {
  return {
    list: {
      seq,
      title,
      startDate: compactDay(today, -5),
      endDate: compactDay(today, 20),
      place: "가짜 문화센터",
      realmName: realm,
      area,
      sigungu,
      gpsX: "128.6",
      gpsY: "35.87",
    },
    detail: {
      price,
      url: url ?? `https://example.or.kr/show/${seq}`,
      placeUrl: "",
      placeAddr: `${area} ${sigungu} 가짜로 3`,
      contents1: "",
    },
  } satisfies CultureInfoRaw;
}

/** 무료 3건(대구 전시, 옛 이름 '광주' 교육, 세종 축제) + 걸러져야 할 4건 */
export function cultureInfoFakeRaws(today = todayInSeoul()): CultureInfoRaw[] {
  return [
    raw(today, { seq: "990001", title: "가짜 대구 무료 전시 &lt;빛&gt;" }),
    raw(today, { seq: "990002", title: "가짜 광주 무료 체험", realm: "교육/체험", area: "광주", sigungu: "북구" }),
    raw(today, { seq: "990003", title: "가짜 세종 무료 축제", realm: "행사/축제", area: "세종", sigungu: "세종시" }),
    raw(today, { seq: "990004", title: "가짜 유료 공연", realm: "연극", price: "전석 30,000원" }),
    raw(today, { seq: "990005", title: "가짜 무료 표기 유료", price: "무료 (일부 좌석 5,000원)" }),
    raw(today, { seq: "990006", title: "가짜 아동 행사", realm: "아동/가족" }),
    raw(today, { seq: "990007", title: "가짜 링크 없는 전시", url: "" }),
  ];
}

export const cultureInfoFakeSource = (raws: unknown[] = cultureInfoFakeRaws()): Source =>
  fakeSource(CULTURE_INFO_ID, raws, normalizeCultureInfo);
