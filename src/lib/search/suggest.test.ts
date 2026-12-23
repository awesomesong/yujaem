import { describe, expect, it } from "vitest";
import { NATIONWIDE, type Sido } from "../regions";
import { fakeSearchAi } from "./ai/fake";
import { memoryCache } from "./cache";
import { interpret } from "./interpret";
import { resolveSearchFull } from "./resolve";
import { pickSuggestions } from "./suggest";

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
];
const TODAY = "2026-12-21";
const Q = "이번 주말 마포구에서 혼자 갈 만한 전시";
const base = { category: null, region: NATIONWIDE, sidos: SIDOS, today: TODAY } as const;

const COND = { category: null, sido_code: null, sigungu_code: null, date: null, keywords: ["x"] };

describe("문장 검색 연결", () => {
  it("같은 문장을 두 번 찾으면 AI는 한 번만(띄어쓰기만 달라도)", async () => {
    const { ai, calls } = fakeSearchAi();
    const deps = { ai, cache: memoryCache() };
    await resolveSearchFull({ ...base, q: Q, drop: [], deps });
    await resolveSearchFull({ ...base, q: `${Q.replace(/ /g, "")}!`, drop: [], deps });
    expect(calls).toHaveLength(1);
  });
  it("AI 조건이 딱지(지역·분야·날짜)가 되고 날짜는 한국 날짜 범위로 풀린다", async () => {
    const { ai } = fakeSearchAi();
    const s = await resolveSearchFull({ ...base, q: Q, drop: [], deps: { ai, cache: memoryCache() } });
    expect(s.regions).toEqual([{ sido: "11", sigungu: "11440" }]);
    expect(s.categories).toEqual(["exhibition"]);
    expect(s.date).toEqual({ from: "2026-12-26", to: "2026-12-27" });
    expect(s.conditions.map((c) => c.drop)).toEqual(["region", "category", "date"]);
  });
  it("AI가 실패하면 코드가 알아들은 조건과 꾸밈말을 뺀 낱말, 실패는 캐시에 남지 않는다", async () => {
    const { ai, calls } = fakeSearchAi();
    const cache = memoryCache();
    const s = await resolveSearchFull({ ...base, q: "서울 홍대 근처 실패 전시", drop: [], deps: { ai, cache } });
    expect(s.regions).toEqual([{ sido: "11", sigungu: null }]);
    expect(s.categories).toEqual(["exhibition"]);
    expect(s.terms).toEqual(["홍대", "실패"]);
    expect(s.conditions.map((c) => c.drop)).toEqual(["region", "category"]);
    expect(cache.rows.size).toBe(0);
    await resolveSearchFull({ ...base, q: "서울 홍대 근처 실패 전시", drop: [], deps: { ai, cache } });
    expect(calls).toHaveLength(2);
  });
  it("지출 한도면 알림을 부르고 단어 검색으로", async () => {
    const { ai } = fakeSearchAi();
    let alerts = 0;
    const s = await resolveSearchFull({
      ...base,
      q: "이번 주말 한도 넘은 전시 문장",
      drop: [],
      deps: { ai, cache: memoryCache(), onSpendLimit: () => void alerts++ },
    });
    expect(alerts).toBe(1);
    expect(s.date).toBeNull();
  });
  it("딱지 X로 뺀 날짜·찾을 말은 빼고 찾는다", async () => {
    const { ai } = fakeSearchAi();
    const deps = { ai, cache: memoryCache() };
    const s = await resolveSearchFull({ ...base, q: Q, drop: ["date", "region"], deps });
    expect(s.date).toBeNull();
    expect(s.regions).toEqual([NATIONWIDE]);
    expect(s.conditions.map((c) => c.drop)).toEqual(["category"]);
  });
});

describe("추천 문장 고르기", () => {
  it("결과가 있는 추천만 앞에서 3개, 셀 때와 누를 때 조건이 같다", async () => {
    const { ai } = fakeSearchAi();
    const cache = memoryCache();
    const first = await interpret(Q, SIDOS, { ai, cache });
    const counts = new Map([
      ["exhibition", 3],
      ["movie", 0],
    ]);
    const exists = async (s: { categories: string[] }) => (counts.get(s.categories[0] ?? "") ?? 5) > 0;
    const picked = await pickSuggestions({ ...base, q: Q, suggestions: first?.suggestions ?? [], cache, exists });
    expect(picked).toEqual(["이번 주말 마포구 전시", "서울 가짜 미술관 전시"]);
    // 누르면 AI 없이 셀 때와 같은 규칙으로 찾는다: 문장 추천은 기억의 조건, 단어 추천('서울 가짜 미술관 전시')은 글자 그대로
    const { ai: noAi, calls } = fakeSearchAi();
    const sentence = await resolveSearchFull({ ...base, q: picked[0], drop: [], deps: { ai: noAi, cache } });
    const word = await resolveSearchFull({ ...base, q: picked[1], drop: [], deps: { ai: noAi, cache } });
    expect(calls).toHaveLength(0);
    expect(sentence.source).toBe("ai");
    expect(word.terms).toEqual(["가짜", "미술관"]);
    expect(word.categories).toEqual(["exhibition"]);
  });
  it("모두 0개면 빈 줄(줄을 숨긴다)", async () => {
    const picked = await pickSuggestions({
      ...base,
      q: "q",
      suggestions: [
        { text: "a b", conditions: COND },
        { text: "c d", conditions: COND },
      ],
      cache: memoryCache(),
      exists: async () => false,
    });
    expect(picked).toEqual([]);
  });
});
