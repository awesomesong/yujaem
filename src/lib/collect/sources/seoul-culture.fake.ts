// 서울 문화행사 가짜 출처: 실제 응답(2026-12-07)과 같은 칸 모양. 테스트와 개발용 수집(?fake=1)에서 쓴다.
// 날짜는 오늘을 기준으로 만들어 언제 돌려도 끝나지 않는다
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { normalizeSeoulCulture, SEOUL_CULTURE_ID, type SeoulCultureRow } from "./seoul-culture";

// 사진 자리: 바깥 주소를 부르지 않게 저장소 안 사진 같은 그림(실제 출처는 culture.seoul.go.kr 썸네일 주소)
const IMG = "/design/samples/exhibition.webp";

function shift(today: string, days: number) {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type Spec = Partial<SeoulCultureRow> & { code: number; title: string; start: number; end: number; reg: number };

function row(today: string, { code, title, start: startDay, end: endDay, reg, ...fields }: Spec): SeoulCultureRow {
  const start = shift(today, startDay);
  const end = shift(today, endDay);
  return {
    CODENAME: "전시/미술",
    GUNAME: "마포구",
    DATE: `${start}~${end}`,
    PLACE: "가짜 미술관",
    ORG_NAME: "기타",
    USE_TRGT: "누구나",
    USE_FEE: "",
    PLAYER: "",
    PROGRAM: "",
    ETC_DESC: "",
    ORG_LINK: "",
    MAIN_IMG: IMG,
    STRTDATE: `${start} 00:00:00.0`,
    END_DATE: `${end} 00:00:00.0`,
    LOT: "126.9",
    LAT: "37.55",
    IS_FREE: "무료",
    PRO_TIME: "10:00~18:00",
    ...fields,
    TITLE: title,
    RGSTDATE: shift(today, reg),
    HMPG_ADDR: `https://culture.seoul.go.kr/culture/culture/cultureEvent/view.do?cultcode=${code}&menuNo=200009`,
  };
}

/** 무료 전시 30건(더 불러오기 확인용, 피드 한 쪽 24건보다 많게) + 걸러져야 할 6건 */
export function seoulCultureFakeRows(today = todayInSeoul()): SeoulCultureRow[] {
  const free = Array.from({ length: 30 }, (_, i) =>
    row(today, {
      code: 900000 + i,
      title: `가짜 무료 전시 ${String(i + 1).padStart(2, "0")}`,
      start: -3,
      end: 10 + i,
      reg: -i,
      // 사진 없는 항목: 글자 표지
      ...(i % 4 === 1 ? { MAIN_IMG: "" } : {}),
      ...(i === 2 ? { CODENAME: "콘서트", GUNAME: "종로구", PLACE: "가짜 공연장", PRO_TIME: "" } : {}),
    }),
  );
  return [
    ...free,
    row(today, {
      code: 900100,
      title: "가짜 유료 공연",
      start: 0,
      end: 5,
      reg: 0,
      IS_FREE: "유료",
      USE_FEE: "R석 30,000원",
    }),
    row(today, { code: 900101, title: "가짜 끝난 전시", start: -20, end: -1, reg: 0 }),
    row(today, { code: 900102, title: "가짜 기타 행사", start: 0, end: 5, reg: 0, CODENAME: "기타" }),
    row(today, {
      code: 900103,
      title: "가짜 재료비 체험",
      start: 0,
      end: 5,
      reg: 0,
      USE_FEE: "무료(재료비 5,000원 별도)",
    }),
    row(today, { code: 900104, title: "가짜 지역 모름 전시", start: 0, end: 5, reg: 0, GUNAME: "" }),
    row(today, { code: 900105, title: "가짜 무료 교육", start: 0, end: 5, reg: -30, CODENAME: "교육/체험" }),
  ];
}

export function seoulCultureFakeSource(rows: unknown[] = seoulCultureFakeRows()): Source {
  return {
    id: SEOUL_CULTURE_ID,
    async *fetchPages() {
      yield rows;
    },
    normalize: normalizeSeoulCulture,
  };
}
