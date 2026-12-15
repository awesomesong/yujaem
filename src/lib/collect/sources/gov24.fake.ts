// 정부24 공공서비스 가짜 출처: 실제 응답(2026-12-16)과 같은 칸 모양. 두 API를 이은 뒤의 줄을 준다
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { compactDay, fakeSource, shiftDay } from "./fake-days";
import { GOV24_ID, type Gov24Row, normalizeGov24 } from "./gov24";

function row(today: string, id: string, name: string, over: Partial<Gov24Row> = {}): Gov24Row {
  return {
    서비스ID: id,
    서비스명: name,
    서비스목적요약: "미취업 청년의 취업 준비를 돕습니다",
    사용자구분: "개인",
    지원유형: "현물",
    지원내용: "가짜 지원 내용",
    신청기한: "상시신청",
    소관기관명: "대전광역시 유성구",
    소관기관유형: "시군구",
    상세조회URL: `https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?srvcId=${id}`,
    등록일시: `${compactDay(today, -20)}091500`,
    JA0110: 19,
    JA0111: 39,
    JA0327: "Y",
    ...over,
  };
}

/** 남는 4건(유성구 상시, 대전 전체 기간 모름, 서구 날짜, 세종) + 걸러져야 할 4건. 다른 E2E가 개수를 세는 서울과, 항목 없는 지역으로 쓰는 부산은 쓰지 않는다 */
export function gov24FakeRows(today = todayInSeoul()): Gov24Row[] {
  return [
    row(today, "GFAKE0001", "가짜 유성 면접정장 대여"),
    row(today, "GFAKE0002", "가짜 대전 청년 면접수당", {
      신청기한: "예산 소진시까지",
      소관기관명: "대전광역시",
      소관기관유형: "광역시도",
    }),
    row(today, "GFAKE0003", "가짜 대전 서구 자격증 응시료 지원", {
      신청기한: `${shiftDay(today, -30).replaceAll("-", ".")}~${shiftDay(today, 25).replaceAll("-", ".")}`,
      소관기관명: "대전광역시 서구",
    }),
    row(today, "GFAKE0004", "가짜 세종 정장대여", { 소관기관명: "세종특별자치시", 소관기관유형: "광역시도" }),
    row(today, "GFAKE0005", "가짜 청년 창업 취업 지원"),
    row(today, "GFAKE0006", "가짜 기업 인턴 채용 장려금", { 사용자구분: "법인/시설/단체" }),
    row(today, "GFAKE0007", "가짜 청년농업인 취업 정착"),
    row(today, "GFAKE0008", "가짜 마감된 면접비", {
      신청기한: `${shiftDay(today, -60)}~${shiftDay(today, -1)}`,
    }),
  ];
}

/** 전국 사업은 어느 지역을 골라도 보여, 다른 E2E의 개수 점검과 섞이지 않게 기본 줄에서 뺀다 */
export const gov24NationwideFakeRow = (today = todayInSeoul()) =>
  row(today, "GFAKE0009", "가짜 전국 청년 취업 상담", { 소관기관명: "고용노동부", 소관기관유형: "중앙행정기관" });

export const gov24FakeSource = (rows: unknown[] = gov24FakeRows()): Source =>
  fakeSource(GOV24_ID, rows, normalizeGov24);
