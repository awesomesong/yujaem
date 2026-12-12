// 관광공사 축제 가짜 출처: 목록(searchFestival2)·상세(detailIntro2·detailCommon2) 칸 모양 그대로, 상세를 붙인 원본으로 준다
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { compactDay, fakeSource } from "./fake-days";
import { normalizeTourFestival, TOUR_FESTIVAL_ID, type TourFestivalRaw } from "./tour-festival";

// 사진 자리: 바깥 주소를 부르지 않게 저장소 안 그림(실제는 tong.visitkorea.or.kr)
const IMG = "/design/samples/travel.webp";

type Spec = {
  id: string;
  title: string;
  usetime?: string;
  homepage?: string;
  commonHomepage?: string;
  code?: [string, string];
  addr1?: string;
  copyright?: string;
  progress?: string;
};

function raw(today: string, s: Spec): TourFestivalRaw {
  const [regn, signgu] = s.code ?? ["51", "150"];
  return {
    list: {
      contentid: s.id,
      title: s.title,
      addr1: s.addr1 ?? "강원특별자치도 강릉시 가짜로 4",
      addr2: "",
      eventstartdate: compactDay(today, 3),
      eventenddate: compactDay(today, 12),
      firstimage: IMG,
      cpyrhtDivCd: s.copyright ?? "Type3",
      lDongRegnCd: regn,
      lDongSignguCd: signgu,
      mapx: "128.9",
      mapy: "37.75",
      progresstype: s.progress ?? "",
    },
    intro: {
      usetimefestival: s.usetime ?? "무료",
      eventhomepage: s.homepage ?? `<a href="https://example.or.kr/festa/${s.id}" target="_blank">누리집</a>`,
      eventplace: "가짜 해변",
      playtime: "10:00~18:00",
      agelimit: "",
      program: "",
      progresstype: s.progress ?? "",
    },
    common: s.commonHomepage === undefined ? null : { homepage: s.commonHomepage },
  };
}

/** 무료 4건(강릉 Type3 사진, 수원 일반구 코드, 누리집은 기본 정보에만, 사진 허락 없음 → 글자 표지) + 걸러져야 할 3건 */
export function tourFestivalFakeRaws(today = todayInSeoul()): TourFestivalRaw[] {
  return [
    raw(today, { id: "880001", title: "가짜 강릉 무료 해변 축제" }),
    raw(today, {
      id: "880002",
      title: "가짜 수원 무료 등불 축제",
      code: ["41", "111"],
      addr1: "경기도 수원시 장안구 가짜로 5",
      copyright: "Type1",
    }),
    raw(today, { id: "880003", title: "가짜 무료 별빛 축제", homepage: "", commonHomepage: "www.example.or.kr" }),
    raw(today, { id: "880004", title: "가짜 일부 유료 축제", usetime: "무료(체험 일부 유료)" }),
    raw(today, { id: "880005", title: "가짜 취소된 축제", progress: "취소" }),
    raw(today, { id: "880006", title: "가짜 누리집 없는 축제", homepage: "", commonHomepage: "" }),
    raw(today, { id: "880007", title: "가짜 사진 허락 없는 축제", copyright: "" }),
  ];
}

export const tourFestivalFakeSource = (raws: unknown[] = tourFestivalFakeRaws()): Source =>
  fakeSource(TOUR_FESTIVAL_ID, raws, normalizeTourFestival);
