// 같은 문장 캐시: AI가 바꾼 조건·추천을 정규화한 검색어 키로 저장해 다시 부르지 않는다(docs/tech/stack.md '자연어 검색')
// 키: NFKC, 영문 소문자, 문장부호·공백 빼기. 단 숫자와 숫자 사이는 구분자 하나로 남겨 '1/12'와 '11/2'가 갈린다. 프롬프트 버전·모델이 바뀌면 새 키
import { createHash } from "node:crypto";
import { MODEL, PROMPT_VERSION } from "./ai/schema";
import type { AiInterpretation } from "./ai/types";

export function normalizeQuery(q: string) {
  return q
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, " ")
    .trim()
    .replace(/(?<=\d) (?=\d)/g, "|")
    .replace(/ /g, "");
}

export const cacheKey = (normalized: string) =>
  createHash("sha256").update(`${PROMPT_VERSION}:${MODEL}:${normalized}`).digest("hex");

/** useConditions: 이 검색어를 조건으로 찾을지(문장 검색·추천 문장은 true, 단어 검색이 추천만 받으려 넣은 항목은 false) */
export type CachedSearch = AiInterpretation & { useConditions: boolean };

export interface SearchCache {
  /** 있으면 마지막으로 쓴 때를 고친다 */
  get(key: string): Promise<CachedSearch | null>;
  /** 이미 있으면 덮어쓰지 않는다 */
  put(key: string, normalized: string, value: CachedSearch): Promise<void>;
}

export function memoryCache(): SearchCache & { rows: Map<string, CachedSearch> } {
  const rows = new Map<string, CachedSearch>();
  return {
    rows,
    get: async (key) => rows.get(key) ?? null,
    put: async (key, _normalized, value) => {
      if (!rows.has(key)) rows.set(key, value);
    },
  };
}
