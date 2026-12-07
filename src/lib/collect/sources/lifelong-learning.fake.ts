// 전국평생학습강좌 가짜 출처: 실제 응답(2026-12-07)과 같은 칸 모양
import { todayInSeoul } from "../../format";
import type { Source } from "../types";
import { fakeSource, shiftDay } from "./fake-days";
import { type LectureRow, LIFELONG_LEARNING_ID, normalizeLecture } from "./lifelong-learning";

type Spec = Partial<LectureRow> & { name: string; apply: number; end: number };

function row(today: string, { name, apply, end, ...fields }: Spec): LectureRow {
  return {
    lctreNm: name,
    instrctrNm: "가짜 강사",
    edcStartDay: shiftDay(today, apply + 3),
    edcEndDay: shiftDay(today, end),
    edcStartTime: "10:00",
    edcColseTime: "12:00",
    lctreCo: "가짜 강좌 소개",
    edcTrgetType: "성인",
    edcMthType: "오프라인",
    operDay: "화",
    edcPlace: "가짜 평생학습관 2층",
    psncpa: "20",
    lctreCost: "0",
    edcRdnmadr: "경기도 수원시 팔달구 가짜로 3",
    operInstitutionNm: "가짜 수원시평생학습관",
    rceptStartDate: shiftDay(today, -5),
    rceptEndDate: shiftDay(today, apply),
    rceptMthType: "온라인",
    slctnMthType: "선착순",
    homepageUrl: "https://learning.example.go.kr",
    insttCode: "3740000",
    insttNm: "경기도 수원시",
    ...fields,
  };
}

/** 보이는 4건(오프라인·온라인·지역 주민 온라인·요리) + 걸러져야 할 5건 */
export function lifelongLearningFakeRows(today = todayInSeoul()): LectureRow[] {
  return [
    row(today, { name: "가짜 수원 시민 글쓰기 교실", apply: 3, end: 30, psncpa: "30" }),
    row(today, {
      name: "가짜 온라인 파이썬 입문",
      apply: 10,
      end: 60,
      edcMthType: "온라인",
      edcPlace: "",
      psncpa: "999999",
      slctnMthType: "추첨",
    }),
    row(today, {
      name: "가짜 청도 온라인 역사 강좌",
      apply: 10,
      end: 40,
      edcMthType: "온라인",
      edcTrgetType: "청도군민",
      edcRdnmadr: "경상북도 청도군 화양읍 가짜로 4",
      operInstitutionNm: "가짜 청도군평생학습센터",
    }),
    row(today, { name: "가짜 키즈요리교실", apply: 2, end: 20, edcTrgetType: "초등학생" }),
    row(today, { name: "가짜 유료 도예 강좌", apply: 3, end: 30, lctreCost: "50000" }),
    row(today, { name: "가짜 접수 끝난 강좌", apply: -1, end: 10 }),
    row(today, { name: "가짜 재료비 공예 강좌", apply: 3, end: 30, lctreCo: "재료비 1만원 별도" }),
    row(today, { name: "가짜 누리집 없는 강좌", apply: 3, end: 30, homepageUrl: "" }),
    row(today, { name: "가짜 주소 없는 강좌", apply: 3, end: 30, edcRdnmadr: "" }),
  ];
}

export const lifelongLearningFakeSource = (rows: unknown[] = lifelongLearningFakeRows()): Source =>
  fakeSource(LIFELONG_LEARNING_ID, rows, normalizeLecture);
