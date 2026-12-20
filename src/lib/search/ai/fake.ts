// 테스트·개발용 가짜 문장 검색 AI. 정해 둔 문장만 알아듣고, '실패'·'한도'가 들어간 문장은 실패한다. 부른 횟수를 센다
import type { AiConditions, AiInterpretation, AiResult, SearchAi } from "./types";

const none: AiConditions = { category: null, sido_code: null, sigungu_code: null, date: null, keywords: [] };

export const FAKE_ANSWERS: Record<string, AiInterpretation> = {
  "이번 주말 마포구에서 혼자 갈 만한 전시": {
    conditions: {
      ...none,
      category: "exhibition",
      sido_code: "11",
      sigungu_code: "11440",
      date: { kind: "this_weekend", year: null, month: null, day: null },
    },
    suggestions: [
      {
        text: "이번 주말 마포구 전시",
        conditions: {
          ...none,
          category: "exhibition",
          sido_code: "11",
          sigungu_code: "11440",
          date: { kind: "this_weekend", year: null, month: null, day: null },
        },
      },
      {
        text: "이번 주말 마포구 영화",
        conditions: {
          ...none,
          category: "movie",
          sido_code: "11",
          sigungu_code: "11440",
          date: { kind: "this_weekend", year: null, month: null, day: null },
        },
      },
      {
        text: "서울 가짜 미술관 전시",
        conditions: { ...none, category: "exhibition", sido_code: "11", keywords: ["가짜"] },
      },
    ],
  },
};

export function fakeSearchAi({ delayMs = 0 }: { delayMs?: number } = {}) {
  const calls: string[] = [];
  const ai: SearchAi = async (q) => {
    calls.push(q);
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (q.includes("한도")) return { ok: false, reason: "spend_limit" } satisfies AiResult;
    if (q.includes("실패")) return { ok: false, reason: "error" } satisfies AiResult;
    const answer = FAKE_ANSWERS[q.trim()];
    return answer ? { ok: true, value: answer } : { ok: true, value: { conditions: none, suggestions: [] } };
  };
  return { ai, calls };
}
