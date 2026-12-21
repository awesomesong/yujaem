// Codex 검토(review-codex-071721)에서 나온 문제를 재현하고 막는 테스트
import { describe, expect, it } from "vitest";
import { NATIONWIDE, type Sido } from "../regions";
import type { AiInterpretation, SearchAi } from "./ai/types";
import { memoryCache } from "./cache";
import { dateLabel, resolveDate } from "./dates";
import { searchFilter } from "./filter";
import { interpret } from "./interpret";
import { planSearch } from "./plan";
import { resolveSearchFull } from "./resolve";
import { decodeSearchState, encodeSearchState } from "./state";
import { pickSuggestions } from "./suggest";
import { cleanKeywords, understand } from "./understand";

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  { code: "11", short: "서울", sigungu: [{ code: "11440", name: "마포구" }] },
];
const base = { category: null, region: NATIONWIDE, sidos: SIDOS, today: "2026-12-21" } as const;
const noDrop = { drop: [] as never[] };
const MAPO: AiInterpretation = {
  conditions: { category: "exhibition", sido_code: "11", sigungu_code: "11440", date: null, keywords: [] },
  suggestions: [],
};
const answering = (): { ai: SearchAi; calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    ai: async (q) => {
      calls.push(q);
      return { ok: true, value: MAPO };
    },
  };
};

describe("[P1] 띄어쓰기만 다른 단어 검색 뒤 문장 검색", () => {
  it("단어 검색이 추천용으로 넣은 캐시가 있어도 문장 검색은 그 AI 조건을 쓴다(검색 순서와 상관없이 같다)", async () => {
    const cache = memoryCache();
    const { ai, calls } = answering();
    // 단어 검색의 추천 받기(/search/suggestions)가 넣은 기억
    await interpret("홍대근처혼자", SIDOS, { ai, cache });
    const sentence = await resolveSearchFull({ ...base, ...noDrop, q: "홍대 근처 혼자", deps: { ai, cache } });
    expect(sentence.regions).toEqual([{ sido: "11", sigungu: "11440" }]);
    expect(sentence.categories).toEqual(["exhibition"]);
    expect(calls).toHaveLength(1);
  });
});

describe("[P1] 다음 쪽은 첫 쪽에서 정한 조건 그대로", () => {
  it("캐시 저장이 실패해도 다음 쪽이 같은 조건으로 이어진다", async () => {
    const broken = {
      get: async () => null,
      put: async () => Promise.reject(new Error("캐시 쓰기 실패")),
      prune: async () => {},
    };
    const { ai } = answering();
    const q = "이번 주말 마포구 근처 전시 보기";
    const first = await resolveSearchFull({ ...base, ...noDrop, q, deps: { ai, cache: broken } });
    // 다음 쪽(/feed/more)은 첫 쪽이 넘겨준 조건을 읽는다
    const state = encodeSearchState(searchFilter(first));
    const next = decodeSearchState(state, SIDOS);
    expect(next).toEqual(searchFilter(first));
    expect(next?.regions).toEqual([{ sido: "11", sigungu: "11440" }]);
  });
  it("모양이 틀리거나 목록에 없는 값이면 null(다음 쪽 경로가 다시 정한다)", () => {
    const bad = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    expect(decodeSearchState("garbage", SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: ["nope"], r: ["11"], t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: [], r: ["99999"], t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: [], r: ["11"], t: ["a".repeat(100)], d: null }), SIDOS)).toBeNull();
    expect(
      decodeSearchState(bad({ c: [], r: ["11"], t: [], d: { from: "2026-02-30", to: "2026-03-01" } }), SIDOS),
    ).toBeNull();
    expect(
      decodeSearchState(bad({ c: [], r: ["11"], t: [], d: { from: "2026-12-27", to: "2026-12-26" } }), SIDOS),
    ).toBeNull();
  });
});

describe("[P2] 숫자 날짜는 찾을 말에서 뺀다", () => {
  it("'1/12 전시'·'12.25 공연'의 숫자는 찾을 말이 아니고, 날짜가 아닌 숫자는 남긴다", () => {
    expect(understand("1/12 서울 사진전", SIDOS, NATIONWIDE).words).toEqual(["사진전"]);
    expect(understand("12.25 크리스마스", SIDOS, NATIONWIDE).words).toEqual(["크리스마스"]);
    expect(understand("2026 박람회", SIDOS, NATIONWIDE).words).toEqual(["2026", "박람회"]);
  });
});

describe("[P2] 검색 화면 계획", () => {
  const plan = (q: string, deps: Parameters<typeof planSearch>[0]["deps"], drop: never[] = []) =>
    planSearch({ ...base, region: { sido: "11", sigungu: "11440" }, category: null, q, drop, deps });
  it("단어 검색은 추천이 캐시에 있어도 결과를 먼저 보이고 추천은 뒤에 받는다", async () => {
    const cache = memoryCache();
    const { ai } = answering();
    await interpret("사진전", SIDOS, { ai, cache });
    expect((await plan("사진전", { ai, cache })).suggestions.mode).toBe("deferred");
  });
  it("AI가 실패한 문장 검색은 추천 줄이 없다(AI를 다시 부르지 않는다)", async () => {
    const failing: SearchAi = async () => ({ ok: false, reason: "timeout" });
    expect(
      (await plan("이번 주말 마포구 근처 혼자 전시", { ai: failing, cache: memoryCache() })).suggestions.mode,
    ).toBe("none");
  });
  it("검색어에서 알아들은 지역이 있으면 '넓혀 보기'는 그 지역 딱지를 뺀 전국, 고른 분야만 주소에 남는다", async () => {
    const p = await plan("서울 전시", { ai: null, cache: null });
    expect(p.empty.widen?.label).toBe("전국 보기");
    const href = new URL(p.empty.widen?.href ?? "", "http://x");
    expect(href.searchParams.get("drop")).toBe("region");
    expect(href.searchParams.get("category")).toBeNull();
    expect(href.searchParams.get("q")).toBe("서울 전시");
    expect(new URL(p.empty.clearHref, "http://x").searchParams.get("q")).toBeNull();
  });
  it("검색어에 지역이 없으면 고른 지역을 한 단계 넓힌다", async () => {
    const p = await plan("사진전", { ai: null, cache: null });
    expect(p.empty.widen?.label).toBe("서울 전체 보기");
  });
});

describe("[P1] 검색어의 시·도 안에서 AI가 알아들은 시·군·구는 남긴다", () => {
  it("'이번 주말 서울 홍대 전시': 코드는 서울, AI는 마포구 → 마포구", async () => {
    const { ai } = answering();
    const s = await resolveSearchFull({
      ...base,
      ...noDrop,
      q: "이번 주말 서울 홍대 전시",
      deps: { ai, cache: memoryCache() },
    });
    expect(s.regions).toEqual([{ sido: "11", sigungu: "11440" }]);
  });
  it("AI의 시·군·구가 검색어의 시·도 밖이면 검색어의 시·도를 따른다", async () => {
    const busanAi: SearchAi = async () => ({
      ok: true,
      value: { ...MAPO, conditions: { ...MAPO.conditions, sido_code: "26", sigungu_code: "26350" } },
    });
    const sidos: Sido[] = [...SIDOS, { code: "26", short: "부산", sigungu: [{ code: "26350", name: "해운대구" }] }];
    const s = await resolveSearchFull({
      ...base,
      ...noDrop,
      sidos,
      q: "이번 주말 서울 바다 전시",
      deps: { ai: busanAi, cache: memoryCache() },
    });
    expect(s.regions).toEqual([{ sido: "11", sigungu: null }]);
  });
});

describe("[P2] 낱말 8개 제한은 조건을 알아낸 뒤에", () => {
  it("9번째 낱말인 '전시'도 분야로 알아듣는다", () => {
    const u = understand("이번 주말 서울 홍대 근처에서 혼자 갈 만한 전시", SIDOS, NATIONWIDE);
    expect(u.categories).toEqual(["exhibition"]);
    expect(u.regions).toEqual([{ sido: "11", sigungu: null }]);
  });
});

describe("[P2] '모레'·'다음 달'도 날짜로 푼다", () => {
  it("모레는 오늘+2일, 다음 달은 다음 달 1일~말일", () => {
    expect(resolveDate({ kind: "day_after_tomorrow", year: null, month: null, day: null }, "2026-12-30")).toEqual({
      from: "2027-01-01",
      to: "2027-01-01",
    });
    expect(resolveDate({ kind: "next_month", year: null, month: null, day: null }, "2026-12-21")).toEqual({
      from: "2027-01-01",
      to: "2027-01-31",
    });
    expect(dateLabel({ kind: "day_after_tomorrow", year: null, month: null, day: null })).toBe("모레");
    expect(dateLabel({ kind: "next_month", year: null, month: null, day: null })).toBe("다음 달");
  });
});

describe("[P2] 캐시에 조건이 없는 추천은 보이지 않는다", () => {
  it("추천 문장의 캐시 저장이 실패했으면 누를 때와 같다고 보장할 수 없어 뺀다", async () => {
    const failing = memoryCache();
    failing.put = async () => {
      throw new Error("저장 실패");
    };
    const picked = await pickSuggestions({
      ...base,
      q: "q",
      suggestions: [{ text: "이번 주말 서울 가짜 미술관 전시", conditions: MAPO.conditions }],
      cache: failing,
      exists: async () => true,
    });
    expect(picked).toEqual([]);
  });
});

describe("[P2 3차] 한 글자 분야 이름 뒤의 조사", () => {
  it("'책을 빌리고 싶어'는 책 분야", () => {
    expect(understand("책을 빌리고 싶어", SIDOS, NATIONWIDE).categories).toEqual(["book"]);
  });
});

describe("[P2 3차] 연도까지 쓴 날짜는 찾을 말에서 통째로 뺀다", () => {
  it("'2026년 12월 25일 전시'·'2026.12.25 전시'에 찾을 말이 남지 않는다", () => {
    for (const q of ["2026년 12월 25일 전시", "2026.12.25 전시", "2026-12-25 전시"]) {
      const u = understand(q, SIDOS, NATIONWIDE);
      expect(u.words, q).toEqual([]);
      expect(u.hasDate, q).toBe(true);
    }
  });
});

describe("[P2 3차] 검색 기억 저장은 결과를 기다리게 하지 않는다", () => {
  it("저장이 끝나지 않아도 문장 검색 조건은 바로 나온다", async () => {
    const stuck = memoryCache();
    stuck.put = () => new Promise(() => {});
    const { ai } = answering();
    const later: (() => Promise<void>)[] = [];
    const done = resolveSearchFull({
      ...base,
      ...noDrop,
      q: "이번 주말 마포구 근처 혼자 전시",
      deps: { ai, cache: stuck, later: (task) => later.push(task) },
    });
    const winner = await Promise.race([done.then(() => "결과"), new Promise((r) => setTimeout(() => r("멈춤"), 300))]);
    expect(winner).toBe("결과");
    expect(later.length).toBeGreaterThan(0);
  });
});

describe("[P1 4차] 코드가 알아낸 이름·정하지 않은 이름은 AI가 덮지 않는다", () => {
  const educationAi: SearchAi = async () => ({
    ok: true,
    value: {
      conditions: { ...MAPO.conditions, sido_code: null, sigungu_code: null, category: "education", keywords: [] },
      suggestions: [],
    },
  });
  it("'오늘 취업 교육': 분야가 둘이면 두 분야 그대로(AI의 교육 하나로 바꾸지 않는다, ADR 0012)", async () => {
    const s = await resolveSearchFull({
      ...base,
      ...noDrop,
      q: "오늘 취업 교육",
      deps: { ai: educationAi, cache: memoryCache() },
    });
    expect(s.categories).toEqual(["job", "education"]);
    expect(s.terms).toEqual([]);
  });
  it("'오늘 중구 전시': 중구가 여러 시·도에 있으면 AI가 고른 구를 쓰지 않고 낱말로 찾는다", async () => {
    const sidos: Sido[] = [
      ...SIDOS,
      { code: "26", short: "부산", sigungu: [{ code: "26110", name: "중구" }] },
      { code: "27", short: "대구", sigungu: [{ code: "27110", name: "중구" }] },
    ];
    const jungAi: SearchAi = async () => ({
      ok: true,
      value: {
        conditions: { ...MAPO.conditions, sido_code: "26", sigungu_code: "26110", keywords: [] },
        suggestions: [],
      },
    });
    const s = await resolveSearchFull({
      ...base,
      ...noDrop,
      sidos,
      q: "오늘 중구 전시",
      deps: { ai: jungAi, cache: memoryCache() },
    });
    expect(s.regions).toEqual([NATIONWIDE]);
    expect(s.terms).toEqual(["중구"]);
  });
});

describe("[P2 4차] 숫자 날짜 뒤의 조사도 뗀다", () => {
  it("'12월 25일에'·'12/25에'·'25일부터' 뒤에 조사가 찾을 말로 남지 않는다", () => {
    for (const q of ["12월 25일에 사진전", "12/25에 사진전", "25일부터 사진전", "2026년 12월까지 사진전"]) {
      expect(understand(q, SIDOS, NATIONWIDE).words, q).toEqual(["사진전"]);
    }
  });
});

describe("[P2 4차] 지출 한도 알림은 결과를 기다리게 하지 않는다", () => {
  it("알림이 끝나지 않아도 단어 검색 결과로 바로 넘어가고, 알림은 결과 뒤로 미룬다", async () => {
    const limited: SearchAi = async () => ({ ok: false, reason: "spend_limit" });
    const later: (() => Promise<void>)[] = [];
    const done = resolveSearchFull({
      ...base,
      ...noDrop,
      q: "이번 주말 마포구 근처 혼자 전시",
      deps: {
        ai: limited,
        cache: memoryCache(),
        onSpendLimit: () => new Promise(() => {}),
        later: (t) => later.push(t),
      },
    });
    const winner = await Promise.race([done.then(() => "결과"), new Promise((r) => setTimeout(() => r("멈춤"), 300))]);
    expect(winner).toBe("결과");
    expect(later).toHaveLength(1);
  });
});

describe("[P2 5차] 숫자 날짜는 다른 숫자·글자에 붙지 않은 것만", () => {
  it("'2026 일자리'는 날짜가 없고 일자리 분야, 날짜가 아닌 숫자는 그대로", () => {
    const u = understand("2026 일자리", SIDOS, NATIONWIDE);
    expect(u.hasDate).toBe(false);
    expect(u.categories).toEqual(["job"]);
    expect(u.words).toEqual(["2026"]);
    expect(understand("13월 사진전", SIDOS, NATIONWIDE).hasDate).toBe(false);
    expect(understand("3일간 사진전", SIDOS, NATIONWIDE).words).toEqual(["3일간", "사진전"]);
  });
});

describe("[P2 5차] 실제 시·군·구 이름이 시·도 별칭보다 먼저", () => {
  it("'제주시 전시'는 제주시(서귀포시 빼고)", () => {
    const sidos: Sido[] = [
      ...SIDOS,
      {
        code: "50",
        short: "제주",
        sigungu: [
          { code: "50110", name: "제주시" },
          { code: "50130", name: "서귀포시" },
        ],
      },
    ];
    expect(understand("제주시 전시", sidos, NATIONWIDE).regions).toEqual([{ sido: "50", sigungu: "50110" }]);
    expect(understand("제주 전시", sidos, NATIONWIDE).regions).toEqual([{ sido: "50", sigungu: null }]);
  });
});

describe("[P2 5차] 단어 검색이 넣은 기억이 있어도 추천은 보인다", () => {
  it("'서울 전시'가 추천 받기용(조건 없음)으로 있으면 추천 조건으로 바꿔 넣고 보인다", async () => {
    const cache = memoryCache();
    const { ai } = answering();
    await interpret("서울 전시", SIDOS, { ai, cache });
    const picked = await pickSuggestions({
      ...base,
      q: "다른 검색",
      suggestions: [{ text: "서울 전시", conditions: MAPO.conditions }],
      cache,
      exists: async () => true,
    });
    expect(picked).toEqual(["서울 전시"]);
  });
});

describe("[P1 6차] 조사를 떼면 지역 줄임말이 되는 보통 낱말", () => {
  const sidos: Sido[] = [...SIDOS, { code: "41", short: "경기", sigungu: [{ code: "41280", name: "고양시" }] }];
  it("'고양이 전시'는 고양시가 아니고 '고양이'로 찾는다", () => {
    const u = understand("고양이 전시", sidos, NATIONWIDE);
    expect(u.regions).toEqual([]);
    expect(u.words).toEqual(["고양이"]);
  });
  it("AI가 준 찾을 말 '고양이'도 지우지 않는다", () => {
    expect(cleanKeywords(["고양이", "고양시"], sidos)).toEqual(["고양이"]);
  });
  it("줄임말 그대로('고양 전시'), 온 이름에 조사('고양시에서 전시')는 지역", () => {
    expect(understand("고양 전시", sidos, NATIONWIDE).regions).toEqual([{ sido: "41", sigungu: "41280" }]);
    expect(understand("고양시에서 전시", sidos, NATIONWIDE).regions).toEqual([{ sido: "41", sigungu: "41280" }]);
  });
});

describe("[P2 6차] 조건을 쓸지는 검색어가 정한다(검색 순서와 상관없이 같은 결과)", () => {
  it("문장 검색을 먼저 해도, 붙여 쓴 단어 검색은 글자 그대로 찾는다", async () => {
    const cache = memoryCache();
    const { ai } = answering();
    const deps = { ai, cache };
    const before = await resolveSearchFull({ ...base, ...noDrop, q: "홍대근처혼자", deps });
    await resolveSearchFull({ ...base, ...noDrop, q: "홍대 근처 혼자", deps });
    const after = await resolveSearchFull({ ...base, ...noDrop, q: "홍대근처혼자", deps });
    expect(after.source).toBe("code");
    expect(searchFilter(after)).toEqual(searchFilter(before));
  });
});

describe("[P2 7차] 줄임말 뒤 장소 조사, AI 찾을 말 속 '전국'", () => {
  const sidos: Sido[] = [...SIDOS, { code: "41", short: "경기", sigungu: [{ code: "41280", name: "고양시" }] }];
  it("'마포에서 전시'·'고양에서 공연'은 지역, '고양이'는 아니다", () => {
    expect(understand("마포에서 전시", sidos, NATIONWIDE).regions).toEqual([{ sido: "11", sigungu: "11440" }]);
    expect(understand("고양에서 공연", sidos, NATIONWIDE).regions).toEqual([{ sido: "41", sigungu: "41280" }]);
    expect(understand("고양이 전시", sidos, NATIONWIDE).regions).toEqual([]);
  });
  it("AI가 준 찾을 말에서 '전국'도 뺀다", () => {
    expect(cleanKeywords(["전국", "전국에서", "사진"], sidos)).toEqual(["사진"]);
  });
});
