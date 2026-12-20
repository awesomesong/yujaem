// Codex 검토(review-codex-071721)에서 나온 문제를 재현하고 막는 테스트
import { describe, expect, it } from "vitest";
import { NATIONWIDE, type Sido } from "../regions";
import type { AiInterpretation, SearchAi } from "./ai/types";
import { memoryCache } from "./cache";
import { searchFilter } from "./filter";
import { interpret } from "./interpret";
import { resolveSearchFull } from "./resolve";
import { decodeSearchState, encodeSearchState } from "./state";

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
    // 단어 검색의 추천 받기(/search/suggestions)가 넣은 항목: useConditions false
    await interpret("홍대근처혼자", SIDOS, { ai, cache }, false);
    const sentence = await resolveSearchFull({ ...base, ...noDrop, q: "홍대 근처 혼자", deps: { ai, cache } });
    expect(sentence.region).toEqual({ sido: "11", sigungu: "11440" });
    expect(sentence.category).toBe("exhibition");
    expect(calls).toHaveLength(1);
  });
});

describe("[P1] 다음 쪽은 첫 쪽에서 정한 조건 그대로", () => {
  it("캐시 저장이 실패해도 다음 쪽이 같은 조건으로 이어진다", async () => {
    const broken = { get: async () => null, put: async () => Promise.reject(new Error("캐시 쓰기 실패")) };
    const { ai } = answering();
    const q = "이번 주말 마포구 근처 전시 보기";
    const first = await resolveSearchFull({ ...base, ...noDrop, q, deps: { ai, cache: broken } });
    // 다음 쪽(/feed/more)은 첫 쪽이 넘겨준 조건을 읽는다
    const state = encodeSearchState(searchFilter(first));
    const next = decodeSearchState(state, SIDOS);
    expect(next).toEqual(searchFilter(first));
    expect(next?.region).toEqual({ sido: "11", sigungu: "11440" });
  });
  it("모양이 틀리거나 목록에 없는 값이면 null(다음 쪽 경로가 다시 정한다)", () => {
    const bad = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    expect(decodeSearchState("garbage", SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: "nope", r: "11", t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: null, r: "99999", t: [], d: null }), SIDOS)).toBeNull();
    expect(decodeSearchState(bad({ c: null, r: "11", t: ["a".repeat(100)], d: null }), SIDOS)).toBeNull();
    expect(
      decodeSearchState(bad({ c: null, r: "11", t: [], d: { from: "2026-02-30", to: "2026-03-01" } }), SIDOS),
    ).toBeNull();
    expect(
      decodeSearchState(bad({ c: null, r: "11", t: [], d: { from: "2026-12-27", to: "2026-12-26" } }), SIDOS),
    ).toBeNull();
  });
});
