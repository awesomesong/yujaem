// 온통청년 청년정책 가짜 출처: 실제 응답(2026-12-16)과 같은 칸 모양
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { compactDay, fakeSource, shiftDay } from "./fake-days";
import { normalizeYouth, YOUTH_ID, type YouthRow } from "./youth";

function row(today: string, id: string, name: string, over: Partial<YouthRow> = {}): YouthRow {
  return {
    plcyNo: `9026120100540021${id}`,
    plcyNm: name,
    plcyExplnCn: "미취업 청년의 구직 활동을 돕습니다",
    plcySprtCn: "가짜 지원 내용",
    mclsfNm: "취업",
    jobCd: "0013010",
    sprtTrgtMinAge: "19",
    sprtTrgtMaxAge: "39",
    aplyPrdSeCd: "0057002",
    aplyYmd: "",
    bizPrdEndYmd: "        ",
    zipCd: "51150",
    pvsnInstGroupCd: "0054002",
    sprvsnInstCdNm: "강원특별자치도 강릉시",
    frstRegDt: `${shiftDay(today, -20)} 09:15:00`,
    ...over,
  };
}

/** 남는 2건(강릉 상시, 강릉 날짜) + 걸러져야 할 4건. 강릉은 다른 E2E가 개수를 세지 않는 곳 */
export function youthFakeRows(today = todayInSeoul()): YouthRow[] {
  return [
    row(today, "0001", "가짜 강릉 이력서 사진 촬영"),
    row(today, "0002", "가짜 강릉 청년 취업 특강", {
      aplyPrdSeCd: "0057001",
      aplyYmd: `${compactDay(today, -10)} ~ ${compactDay(today, 25)}`,
    }),
    row(today, "0003", "가짜 청년 창업 지원", { mclsfNm: "창업" }),
    row(today, "0004", "가짜 기업 청년일자리도약장려금"),
    row(today, "0005", "가짜 청년농업인 취업 정착"),
    row(today, "0006", "가짜 마감된 면접비", { aplyPrdSeCd: "0057003" }),
  ];
}

/** 전국 사업은 어느 지역을 골라도 보여, 다른 E2E의 개수 점검과 섞이지 않게 기본 줄에서 뺀다 */
export const youthNationwideFakeRow = (today = todayInSeoul()) =>
  row(today, "0007", "가짜 전국 청년 일경험", { pvsnInstGroupCd: "0054001", sprvsnInstCdNm: "고용노동부" });

export const youthFakeSource = (rows: unknown[] = youthFakeRows()): Source =>
  fakeSource(YOUTH_ID, rows, normalizeYouth);
