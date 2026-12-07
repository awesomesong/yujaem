// 서울 공공서비스예약 가짜 출처: 실제 응답(2026-12-07)과 같은 칸 모양
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { fakeSource, shiftDay } from "./fake-days";
import {
  normalizeSeoulBookingCulture,
  normalizeSeoulBookingSport,
  SEOUL_BOOKING_CULTURE_ID,
  SEOUL_BOOKING_SPORT_ID,
  type SeoulBookingRow,
} from "./seoul-booking";

const IMG = "/design/covers/sports.webp";
const PREFACE =
  " 1. 공공시설 예약서비스 이용시 필수 준수사항  모든 서비스의 이용은 담당 기관의 규정에 따릅니다. 시설이용료 납부는 각 관리기관에서 규정에 준 합니다. 2. 시설예약  비회원일 경우에는 실명 확인을 통하여 사용하실 수 있습니다. 3. 상세내용 ";

type Spec = Partial<SeoulBookingRow> & { id: string; name: string; cls: [string, string] };

function row(today: string, { id, name, cls, ...fields }: Spec): SeoulBookingRow {
  return {
    SVCID: id,
    SVCNM: name,
    MAXCLASSNM: cls[0],
    MINCLASSNM: cls[1],
    SVCSTATNM: "접수중",
    PAYATNM: "무료",
    PLACENM: "가짜공원>가짜 쉼터",
    USETGTINFO: " 제한없음",
    SVCURL: `https://yeyak.seoul.go.kr/web/reservation/selectReservView.do?rsv_svc_id=${id}`,
    X: "126.9",
    Y: "37.55",
    SVCOPNBGNDT: `${shiftDay(today, -10)} 00:00:00.0`,
    SVCOPNENDDT: `${shiftDay(today, 25)} 00:00:00.0`,
    RCPTBGNDT: `${shiftDay(today, -10)} 09:00:00.0`,
    RCPTENDDT: `${shiftDay(today, 20)} 17:00:00.0`,
    AREANM: "강서구",
    IMGURL: IMG,
    DTLCONT: `${PREFACE}&nbsp; 가짜 프로그램 안내`,
    ...fields,
  };
}

/** 문화행사: 무료 3건(공원탐방·전시/관람·과천시) + 걸러져야 할 3건 */
export function seoulBookingCultureFakeRows(today = todayInSeoul()): SeoulBookingRow[] {
  return [
    row(today, { id: "SFAKE0001", name: "가짜 한강 생태 탐방", cls: ["문화체험", "공원탐방"] }),
    row(today, { id: "SFAKE0002", name: "가짜 가옥 전시 해설", cls: ["문화체험", "전시/관람"], AREANM: "종로구" }),
    row(today, { id: "SFAKE0003", name: "가짜 대공원 숲 산책", cls: ["문화체험", "산림여가"], AREANM: "과천시" }),
    row(today, { id: "SFAKE0004", name: "가짜 키즈카페", cls: ["문화체험", "서울형키즈카페"] }),
    row(today, { id: "SFAKE0005", name: "가짜 접수 끝난 체험", cls: ["문화체험", "교육체험"], SVCSTATNM: "접수종료" }),
    row(today, {
      id: "SFAKE0006",
      name: "가짜 재료비 체험",
      cls: ["문화체험", "교육체험"],
      DTLCONT: `${PREFACE}재료비 3,000원 현장 납부`,
    }),
  ];
}

/** 체육시설: 무료 2건 + 유료 1건 */
export function seoulBookingSportFakeRows(today = todayInSeoul()): SeoulBookingRow[] {
  return [
    row(today, { id: "SFAKE1001", name: "가짜 족구장 평일", cls: ["체육시설", "족구장"], AREANM: "마포구" }),
    row(today, { id: "SFAKE1002", name: "가짜 배드민턴장", cls: ["체육시설", "배드민턴장"], AREANM: "송파구" }),
    row(today, { id: "SFAKE1003", name: "가짜 유료 테니스장", cls: ["체육시설", "테니스장"], PAYATNM: "유료" }),
  ];
}

export const seoulBookingCultureFakeSource = (rows: unknown[] = seoulBookingCultureFakeRows()): Source =>
  fakeSource(SEOUL_BOOKING_CULTURE_ID, rows, normalizeSeoulBookingCulture);
export const seoulBookingSportFakeSource = (rows: unknown[] = seoulBookingSportFakeRows()): Source =>
  fakeSource(SEOUL_BOOKING_SPORT_ID, rows, normalizeSeoulBookingSport);
