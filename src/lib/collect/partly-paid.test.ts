// '입장 무료 + 유료 체험'과 고르기 규칙 정리. 규칙은 docs/tech/collection.md 1·3절
import { describe, expect, it } from "vitest";
import { type ItemRow, toFeedItem } from "../feed";
import { priceLabel } from "../item";
import { type CheckStore, type CheckTarget, checkOriginals } from "./check-originals";
import { hasHiddenCost, isThinContent } from "./free-rules";
import { collect, type ItemStore } from "./run";
import { normalizeCultureInfo } from "./sources/culture-info";
import { cultureInfoFakeRaws } from "./sources/culture-info.fake";
import { shiftDay } from "./sources/fake-days";
import { normalizeLecture } from "./sources/lifelong-learning";
import { lifelongLearningFakeRows } from "./sources/lifelong-learning.fake";
import { normalizePublicEvent } from "./sources/public-events";
import { publicEventsFakeRows } from "./sources/public-events.fake";
import { normalizeTourFestival } from "./sources/tour-festival";
import { tourFestivalFakeRaws, tourFestivalFakeSource } from "./sources/tour-festival.fake";
import { memoryStore } from "./store-memory";
import type { NormalizeContext } from "./types";

const TODAY = "2026-12-07";
const hit = { sidoCode: "41", sigunguCode: "41110" };
const ctx: NormalizeContext = { today: TODAY, region: () => hit, regionCode: () => hit };

// 요금 글 예문은 fee-cases.test.ts

// ── 원문 점검 ──
const page = (title: string, body = "") =>
  new Response(`<html><head><title>${title}</title></head><body><h3>${title}</h3>${body}</body></html>`, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });

const target = (over: Partial<CheckTarget> = {}): CheckTarget => ({
  kind: "item",
  id: "a",
  title: "겨울 축제",
  url: "https://a.example/1",
  flagged: false,
  reason: null,
  hasTitle: false,
  failures: 0,
  ...over,
});

function memory(targets: CheckTarget[]) {
  const state = new Map(targets.map((t) => [t.id, { ...t }]));
  const store: CheckStore = {
    targets: async () => [...state.values()].map((t) => ({ ...t })),
    save: async (t, r) => void state.set(t.id, { ...t, ...r }),
    finish: async () => 0,
    saveRun: async () => {},
  };
  return { store, state };
}

const check = (store: CheckStore, answer: () => Response, over: Partial<Parameters<typeof checkOriginals>[1]> = {}) =>
  checkOriginals(store, { fetcher: (async () => answer()) as unknown as typeof fetch, gapMs: 0, ...over });

const PARTLY = "<p>입장 무료, 체험비 5,000원</p>";

describe("원문의 체험 요금", () => {
  it("여행·나들이는 체험 요금만 있으면 '유료 체험'으로 보이고, 전에 숨겼던 것도 다시 보인다", async () => {
    for (const over of [{}, { flagged: true, reason: "유료 문구" as const, hasTitle: true }]) {
      const { store, state } = memory([target({ category: "travel", ...over })]);
      await check(store, () => page("겨울 축제", PARTLY));
      expect(state.get("a")).toMatchObject({ flagged: false, reason: "유료 체험", hasTitle: true });
    }
  });

  it.each(["exhibition", "education", undefined] as const)("다른 분야(%s)는 숨기고 알린다", async (category) => {
    const { store, state } = memory([target({ category })]);
    const sent: string[] = [];
    await check(store, () => page("겨울 축제", PARTLY), { alert: async (t) => void sent.push(t) });
    expect(state.get("a")).toMatchObject({ flagged: true, reason: "유료 문구" });
    expect(sent[0]).toContain("겨울 축제");
  });

  it.each([
    "입장료 5,000원, 체험비 3,000원",
    "입장료 무료(만 6세 이하), 성인 5,000원, 체험비 3,000원",
    "참가비 무료 (산타의 집) 참가비 1인 15,000원",
    "입장 무료, 체험비 5,000원 필수",
  ])("여행·나들이라도 입장료·참가비나 필수 체험비가 있으면 숨기고 알린다: %s", async (text) => {
    const { store, state } = memory([target({ category: "travel", reason: "유료 체험", hasTitle: true })]);
    const sent: string[] = [];
    await check(store, () => page("겨울 축제", text), { alert: async (t) => void sent.push(t) });
    expect(state.get("a")).toMatchObject({ flagged: true, reason: "유료 문구" });
    expect(sent).toHaveLength(1);
  });

  it("오류 화면이거나 열지 못한 날은 '유료 체험'을 지키고, 요금이 사라지면 지운다", async () => {
    const was = { category: "travel", reason: "유료 체험", hasTitle: true } as const;
    const reasonAfter = async (res: () => Response) => {
      const { store, state } = memory([target(was)]);
      await check(store, res);
      return state.get("a")?.reason;
    };
    expect(await reasonAfter(() => page("페이지를 찾을 수 없습니다"))).toBe("유료 체험");
    expect(await reasonAfter(() => new Response("오류", { status: 503 }))).toBe("유료 체험");
    expect(await reasonAfter(() => page("겨울 축제", "전부 무료"))).toBeNull();
  });
});

// ── 딱지 ──
const row: ItemRow = {
  id: "0b7a4c1e-1f0c-4a59-9d1e-6a3f2c9b8e11",
  category: "travel",
  title: "겨울 축제",
  image_url: null,
  starts_on: "2026-12-03",
  ends_on: "2026-12-28",
  place_name: null,
  is_online: false,
  conditions: ["신청 필요"],
  listed_on: "2026-12-05",
  regions: null,
};

describe("딱지", () => {
  it("원문 점검이 '유료 체험'이면 두 딱지를 앞에 더하고, 수집 딱지와 겹치면 하나만", () => {
    expect(toFeedItem({ ...row, check_reason: "유료 체험" }).tags).toEqual(["입장 무료", "유료 체험", "신청 필요"]);
    const both = { ...row, conditions: ["입장 무료", "유료 체험"], check_reason: "유료 체험" };
    expect(toFeedItem(both).tags).toEqual(["입장 무료", "유료 체험"]);
    expect(toFeedItem({ ...row, check_reason: "링크 죽음" }).tags).toEqual(["신청 필요"]);
    expect(toFeedItem(row).tags).toEqual(["신청 필요"]);
  });

  it("상세 아래 줄의 '무료'는 유료 체험이면 '입장 무료'", () => {
    expect(priceLabel(["입장 무료", "유료 체험"])).toBe("입장 무료");
    expect(priceLabel(["신청 필요"])).toBe("무료");
  });
});

// ── 수집 ──
const festival = (usetime: string, program = "") => {
  const [raw] = tourFestivalFakeRaws(TODAY);
  return { ...raw, intro: { ...raw.intro, usetimefestival: usetime, program } };
};

describe("관광공사 축제 요금", () => {
  it("유료 체험은 거르지 않고 딱지를 담고, 유료는 거른다", () => {
    expect(normalizeTourFestival(festival("무료(체험 일부 유료)"), ctx)).toMatchObject({
      conditions: ["입장 무료", "유료 체험"],
    });
    expect(normalizeTourFestival(festival("무료"), ctx)).toMatchObject({ conditions: [] });
    expect(normalizeTourFestival(festival("무료(일부 유료)"), ctx)).toMatchObject({
      conditions: ["입장 무료", "유료 체험"],
    });
    expect(normalizeTourFestival(festival("무료(입장료 3,000원)"), ctx)).toMatchObject({ rejected: "유료" });
  });

  it("'체험 재료비'도 거른다", () => {
    expect(normalizeTourFestival(festival("무료(체험 재료비 3,000원)"), ctx)).toMatchObject({ rejected: "유료" });
    expect(normalizeTourFestival(festival("무료", "도자기 만들기(체험재료비 별도)"), ctx)).toEqual({
      rejected: "재료비",
    });
    expect(normalizeTourFestival(festival("무료", "재료비 5,000원"), ctx)).toEqual({ rejected: "재료비" });
  });

  it.each(["체험 재료비 없음", "체험 재료비 무료", "체험 재료비 0원"])("'%s'는 비용이 아니다", (program) => {
    expect(normalizeTourFestival(festival("무료", program), ctx)).toMatchObject({ conditions: [] });
  });
});

describe("유료 체험 축제의 소개 글에 꼭 내는 돈", () => {
  it.each([
    "참가자 전원 체험비 5,000원 필수",
    "체험 프로그램 참여 필수",
    "입장료 3,000원 / 체험 5,000원",
    "참가비 10,000원",
  ])("거른다: %s", (program) => {
    expect(normalizeTourFestival(festival("무료(체험 유료)", program), ctx)).toMatchObject({ rejected: "유료" });
    const [raw] = cultureInfoFakeRaws(TODAY);
    const culture = {
      list: { ...raw.list, realmName: "행사/축제" },
      detail: { ...raw.detail, price: "무료(체험 유료)" },
    };
    expect(normalizeCultureInfo({ ...culture, detail: { ...culture.detail, contents1: program } }, ctx)).toMatchObject({
      rejected: "유료",
    });
  });
  it("고르는 체험이면 딱지를 달고 남긴다", () => {
    expect(normalizeTourFestival(festival("무료(체험 유료)", "떡메치기 체험 5,000원, 버스킹 공연"), ctx)).toMatchObject(
      {
        conditions: ["입장 무료", "유료 체험"],
      },
    );
  });
});

describe("한눈에보는문화정보 유료 체험", () => {
  const culture = (realm: string, price: string) => {
    const [raw] = cultureInfoFakeRaws(TODAY);
    return { list: { ...raw.list, realmName: realm }, detail: { ...raw.detail, price } };
  };
  it("여행·나들이면 같은 딱지로 남기고, 아니면 유료로 거른다", () => {
    expect(normalizeCultureInfo(culture("행사/축제", "무료(체험 일부 유료)"), ctx)).toMatchObject({
      category: "travel",
      conditions: ["입장 무료", "유료 체험"],
    });
    expect(normalizeCultureInfo(culture("전시", "무료(체험 일부 유료)"), ctx)).toMatchObject({ rejected: "유료" });
  });
  it("'무료(일부 유료)'도 골라서 하는 것으로 보아 같은 딱지로 남긴다", () => {
    expect(normalizeCultureInfo(culture("행사/축제", "무료(일부 유료)"), ctx)).toMatchObject({
      conditions: ["입장 무료", "유료 체험"],
    });
  });
});

describe("재료비가 없다고 밝힌 말", () => {
  it("칸마다 따로 본다", () => {
    expect(hasHiddenCost("재료비 무료", "겨울 미술 교실")).toBe(false);
    expect(hasHiddenCost("재료비 무료", "재료비 5,000원")).toBe(true);
  });
  it.each(["재료비 무료", "재료비 0원", "재료비: 없음", "재료비 없음"])("비용이 아니다: %s", (text) => {
    expect(hasHiddenCost(text)).toBe(false);
  });
  it.each([
    "재료비 무료, 보증금 10,000원",
    "재료비 0원 / 재료 구입 5,000원",
    "재료비: 없음, 자부담 있음",
    "재료비 0원~5,000원",
    "재료비 무료 또는 5,000원",
    "재료비 무료 아님",
    "재료비 무료가 아닙니다",
  ])("뒤에 진짜 비용이 있으면 거른다: %s", (text) => {
    expect(hasHiddenCost(text)).toBe(true);
  });
});

describe("평생학습: 이미 시작한 오프라인 강좌", () => {
  const [base] = lifelongLearningFakeRows(TODAY);
  it("시작일이 오늘보다 앞이면 거르고, 오늘 시작은 남긴다", () => {
    expect(normalizeLecture({ ...base, edcStartDay: shiftDay(TODAY, -1) }, ctx)).toEqual({ rejected: "이미 시작" });
    expect(normalizeLecture({ ...base, edcStartDay: TODAY }, ctx)).toMatchObject({ startsOn: TODAY });
    expect(normalizeLecture({ ...base, edcMthType: "혼합", edcStartDay: shiftDay(TODAY, -1) }, ctx)).toEqual({
      rejected: "이미 시작",
    });
  });
  it("온라인은 그대로", () => {
    expect(normalizeLecture({ ...base, edcMthType: "온라인", edcStartDay: shiftDay(TODAY, -10) }, ctx)).toMatchObject({
      isOnline: true,
    });
  });
});

describe("정보 부족", () => {
  it("비교는 글자·숫자만", () => {
    expect(isThinContent("", "겨울 음악회")).toBe(true);
    expect(isThinContent(" 겨울-음악회! ", "겨울 음악회")).toBe(true);
    expect(isThinContent("클래식", "겨울 음악회")).toBe(false);
  });
  it("공연행사: 내용이 비었거나 제목뿐이면 거른다", () => {
    const [base] = publicEventsFakeRows(TODAY);
    expect(normalizePublicEvent({ ...base, eventCo: "" }, ctx)).toEqual({ rejected: "정보 부족" });
    expect(normalizePublicEvent({ ...base, eventCo: `[${base.eventNm}]` }, ctx)).toEqual({ rejected: "정보 부족" });
    expect(normalizePublicEvent(base, ctx)).toMatchObject({ title: base.eventNm });
  });
  it("평생학습: 내용이 비었거나 제목뿐이면 거른다", () => {
    const [base] = lifelongLearningFakeRows(TODAY);
    expect(normalizeLecture({ ...base, lctreCo: "" }, ctx)).toEqual({ rejected: "정보 부족" });
    expect(normalizeLecture({ ...base, lctreCo: base.lctreNm }, ctx)).toEqual({ rejected: "정보 부족" });
  });
});

describe("요금이 애매해 거른 행사", () => {
  const at = () => new Date("2026-12-07T03:00:00Z");
  const named = (title: string, usetime: string) => {
    const raw = festival(usetime);
    return { ...raw, list: { ...raw.list, title, contentid: title } };
  };
  const go = async (store: ItemStore, raws: unknown[]) => {
    const sent: string[] = [];
    const run = await collect(tourFestivalFakeSource(raws), store, {
      region: () => hit,
      regionCode: () => hit,
      now: at,
      alert: async (t) => void sent.push(t),
    });
    return { run, sent };
  };

  it("'무료'가 있는 글만 제목과 함께 남기고, 어제 없던 것만 알린다", async () => {
    const { store } = memoryStore();
    const first = await go(store, [
      named("가", "입장료 무료 (일부 좌석 유료)"),
      named("나", "성인 5,000원"),
      named("다", "무료"),
    ]);
    expect(first.run.unclearFees).toEqual(["가 | 입장료 무료 (일부 좌석 유료)"]);
    expect(first.run.rejected).toMatchObject({ 유료: 2 });
    expect(first.sent).toHaveLength(1);
    expect(first.sent[0]).toContain("• 가 | 입장료 무료 (일부 좌석 유료)");

    const same = await go(store, [named("가", "입장료 무료 (일부 좌석 유료)")]);
    expect(same.sent).toHaveLength(0);
    const next = await go(store, [named("가", "입장료 무료 (일부 좌석 유료)"), named("라", "무료(65세 이상)")]);
    expect(next.sent).toHaveLength(1);
    expect(next.sent[0]).toContain("라 | 무료(65세 이상)");
    expect(next.sent[0]).not.toContain("• 가");
  });

  it("지난 기록을 못 읽어도 수집은 성공한다", async () => {
    const { store } = memoryStore();
    const broken = { ...store, lastUnclearFees: () => Promise.reject(new Error("DB 오류")) };
    const { run, sent } = await go(broken, [named("가", "입장료 무료 (일부 좌석 유료)"), named("다", "무료")]);
    expect(run).toMatchObject({ error: null, inserted: 1 });
    expect(sent).toHaveLength(0);
  });
});
