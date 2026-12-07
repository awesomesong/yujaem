// 조각 4 출처: 무료 교육·공부·요리. 끝난 강좌가 피드(visible)에 남지 않는지와 고르기 규칙을 확인한다
import { describe, expect, it } from "vitest";
import { isCookingClass } from "./cooking";
import { collect } from "./run";
import { shiftDay } from "./sources/fake-days";
import { lectureCategory, lectureConditions, lectureId, normalizeLecture } from "./sources/lifelong-learning";
import { lifelongLearningFakeRows, lifelongLearningFakeSource } from "./sources/lifelong-learning.fake";
import { seoulBookingCategory } from "./sources/seoul-booking";
import { seoulBookingEducationFakeRows, seoulBookingEducationFakeSource } from "./sources/seoul-booking.fake";
import { memoryStore } from "./store-memory";
import type { RegionHit, RegionLookup, Source } from "./types";

const TODAY = "2026-12-07";
// 한국 시간 정오
const at = (day: string) => new Date(`${day}T03:00:00Z`);

const TABLE: [string, string, string][] = [
  ["서울", "11440", "마포구"],
  ["서울", "11500", "강서구"],
  ["서울", "11620", "관악구"],
  ["경기", "41110", "수원시"],
  ["경북", "47820", "청도군"],
];
const hit = (code: string): RegionHit => ({ sidoCode: code.slice(0, 2), sigunguCode: code });
const region: RegionLookup = (sido, gu) => {
  const row = TABLE.find(([s, , name]) => s === sido && name === gu.trim());
  return row ? hit(row[1]) : null;
};

function harness() {
  const { store, items, runs } = memoryStore();
  const run = (source: Source, day = TODAY) => collect(source, store, { region, now: () => at(day) });
  const byTitle = (title: string) => [...items.values()].find((i) => i.title === title);
  const visible = () => [...items.values()].filter((i) => i.status === "visible").map((i) => i.title);
  return { run, items, runs, byTitle, visible };
}

describe("끝난 강좌는 피드에 보이지 않는다", () => {
  it("접수가 어제 끝난 강좌는 처음부터 들어가지 않는다", async () => {
    const { run, byTitle, runs } = harness();
    await run(lifelongLearningFakeSource(lifelongLearningFakeRows(TODAY)));
    expect(byTitle("가짜 접수 끝난 강좌")).toBeUndefined();
    expect(runs[0].rejected).toMatchObject({ 끝남: 1 });
  });

  it("접수 마감이 남았어도 교육이 끝난 강좌는 들어가지 않는다", () => {
    const [base] = lifelongLearningFakeRows(TODAY);
    const row = { ...base, edcEndDay: shiftDay(TODAY, -100), rceptEndDate: shiftDay(TODAY, 8) };
    expect(normalizeLecture(row, { today: TODAY, region })).toEqual({ rejected: "끝남" });
  });

  it("어제까지 보이던 강좌는 교육이 끝난 날 다음 수집에서 ended가 된다", async () => {
    const { run, byTitle, visible } = harness();
    // 접수 마감이 없는 강좌: 교육 끝나는 날(내일)까지 보인다
    const rows = lifelongLearningFakeRows(TODAY).map((r) =>
      r.lctreNm === "가짜 수원 시민 글쓰기 교실" ? { ...r, rceptEndDate: "", edcEndDay: shiftDay(TODAY, 1) } : r,
    );
    await run(lifelongLearningFakeSource(rows));
    expect(byTitle("가짜 수원 시민 글쓰기 교실")?.status).toBe("visible");

    await run(lifelongLearningFakeSource(rows), shiftDay(TODAY, 2));
    expect(byTitle("가짜 수원 시민 글쓰기 교실")?.status).toBe("ended");
    expect(visible()).not.toContain("가짜 수원 시민 글쓰기 교실");
  });

  it("다음 수집에서 출처에서 빠진(접수가 끝난) 강좌는 gone이 된다", async () => {
    const { run, byTitle } = harness();
    const rows = lifelongLearningFakeRows(TODAY);
    await run(lifelongLearningFakeSource(rows));
    expect(byTitle("가짜 키즈요리교실")?.status).toBe("visible");

    const next = rows.map((r) => (r.lctreNm === "가짜 키즈요리교실" ? { ...r, rceptEndDate: shiftDay(TODAY, -1) } : r));
    await run(lifelongLearningFakeSource(next), shiftDay(TODAY, 1));
    expect(byTitle("가짜 키즈요리교실")?.status).toBe("gone");
    expect(byTitle("가짜 수원 시민 글쓰기 교실")?.status).toBe("visible");
  });
});

describe("전국평생학습강좌", () => {
  it("무료·접수 중·링크·지역이 있는 것만, 거른 이유별로 센다", async () => {
    const { run, runs, visible } = harness();
    await run(lifelongLearningFakeSource(lifelongLearningFakeRows(TODAY)));
    expect(visible().sort()).toEqual(
      [
        "가짜 수원 시민 글쓰기 교실",
        "가짜 온라인 파이썬 입문",
        "가짜 청도 온라인 역사 강좌",
        "가짜 키즈요리교실",
      ].sort(),
    );
    expect(runs[0]).toMatchObject({ received: 9, free: 4 });
    expect(runs[0].rejected).toEqual({ 유료: 1, 끝남: 1, 재료비: 1, "링크 없음": 1, "지역 모름": 1 });
  });

  it("분야: 오프라인 → 무료 교육, 온라인 → 공부, 요리 수업 → 요리", async () => {
    const { run, byTitle } = harness();
    await run(lifelongLearningFakeSource(lifelongLearningFakeRows(TODAY)));
    expect(byTitle("가짜 수원 시민 글쓰기 교실")?.category).toBe("education");
    expect(byTitle("가짜 온라인 파이썬 입문")?.category).toBe("study");
    expect(byTitle("가짜 키즈요리교실")?.category).toBe("cooking");
    expect(lectureCategory("New 제빵기능사 실기", "온라인")).toBe("cooking");
    expect(lectureCategory("혼합 강좌", "혼합")).toBe("education");
  });

  it("지역: 오프라인은 주소의 시·군·구, 일반 온라인은 지역 없음, 지역 주민 대상 온라인은 운영 기관 시·군·구", async () => {
    const { run, byTitle } = harness();
    await run(lifelongLearningFakeSource(lifelongLearningFakeRows(TODAY)));
    expect(byTitle("가짜 수원 시민 글쓰기 교실")).toMatchObject({ sigunguCode: "41110", isOnline: false });
    expect(byTitle("가짜 온라인 파이썬 입문")).toMatchObject({
      sidoCode: null,
      sigunguCode: null,
      isOnline: true,
      address: null,
      placeName: "가짜 수원시평생학습관",
    });
    expect(byTitle("가짜 청도 온라인 역사 강좌")).toMatchObject({ sigunguCode: "47820", isOnline: false });
  });

  it("딱지: 신청 필요 + 선착순 정원(999999는 정원 없음) 또는 추첨", () => {
    expect(lectureConditions({ rceptMthType: "방문+전화+인터넷", slctnMthType: "선착순", psncpa: "30" })).toEqual([
      "신청 필요",
      "선착순 30명",
    ]);
    expect(lectureConditions({ rceptMthType: "온라인", slctnMthType: "선착순", psncpa: "999999" })).toEqual([
      "신청 필요",
      "선착순",
    ]);
    expect(lectureConditions({ rceptMthType: "", slctnMthType: "추첨", psncpa: "10" })).toEqual(["추첨"]);
    expect(lectureConditions({ rceptMthType: "", slctnMthType: "", psncpa: "" })).toEqual([]);
  });

  it("요금 칸 0·'무료'만 통과하고, 원문은 운영 기관 누리집", () => {
    const [base] = lifelongLearningFakeRows(TODAY);
    const ctx = { today: TODAY, region };
    expect(normalizeLecture({ ...base, lctreCost: "무료" }, ctx)).toMatchObject({
      originalSite: "가짜 수원시평생학습관",
    });
    expect(normalizeLecture({ ...base, lctreCost: "1,000" }, ctx)).toEqual({ rejected: "유료" });
    expect(normalizeLecture({ ...base, homepageUrl: "learning.example.go.kr" }, ctx)).toMatchObject({
      originalUrl: "http://learning.example.go.kr/",
    });
  });

  it("고유 번호가 없어 기관·강좌명·시작일·장소로 같은 id를 만든다", () => {
    const [a] = lifelongLearningFakeRows(TODAY);
    const same = { ...a, lctreCost: "무료" };
    expect(lectureId(a)).toBe(lectureId(same));
    expect(lectureId(a)).not.toBe(lectureId({ ...a, edcPlace: "다른 곳" }));
    expect(lectureId(a)).not.toBe(lectureId({ ...a, edcStartTime: "19:00" }));
  });
});

describe("요리 수업 말", () => {
  it("직접 만드는 수업만 요리, 실제 응답의 비슷한 말은 요리가 아님", () => {
    for (const t of [
      "키즈요리교실",
      "그림책과 함께하는 쿠킹 클래스",
      "미니 케이크 꾸미기",
      "크리스마스 베이킹 편",
      "제과기능사 실기",
      "전통 떡 만들기",
    ])
      expect(isCookingClass(t), t).toBe(true);
    for (const t of [
      "크리스마스 쿠키는 핑계고 - 경제 티톡",
      "커피박을 이용한 새활용 인테리어 소품 만들기",
      "꼼지락 공방 -복조리 만들기-",
      "알고 먹는 재미있는 음식궁합",
      "청년 커피 창업 교육",
      "떡잎 관찰 교실",
      "요리조리 과학 놀이",
    ])
      expect(isCookingClass(t), t).toBe(false);
  });
});

describe("서울 공공서비스예약 교육", () => {
  it("무료·접수 중만, 요리 수업은 요리, 나머지는 소분류와 상관없이 무료 교육", async () => {
    const { run, runs, byTitle, visible } = harness();
    await run(seoulBookingEducationFakeSource(seoulBookingEducationFakeRows(TODAY)));
    expect(visible()).toHaveLength(3);
    expect(runs[0].rejected).toEqual({ 유료: 1, 끝남: 1 });
    expect(byTitle("가짜 청년 재무 상담 특강")).toMatchObject({ category: "education", sigunguCode: "11440" });
    expect(byTitle("가짜 습지 생태 교실")?.category).toBe("education");
    expect(byTitle("가짜 미니 케이크 꾸미기 원데이 클래스")).toMatchObject({
      category: "cooking",
      sigunguCode: "11620",
      conditions: ["신청 필요"],
      originalSite: "서울시 공공서비스예약",
    });
    expect(seoulBookingCategory("education", "기타", "가짜")).toBe("education");
    expect(seoulBookingCategory("culture", "교육체험", "요리 교실")).toBe("education");
  });
});
