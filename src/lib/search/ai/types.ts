// 문장 검색 AI의 모양. 실제는 openai.ts, 테스트는 fake.ts(docs/tech/stack.md '자연어 검색')
import type { CategorySlug } from "../../categories";
import type { DateCondition } from "../dates";

export type AiConditions = {
  category: CategorySlug | null;
  sido_code: string | null;
  sigungu_code: string | null;
  date: DateCondition | null;
  keywords: string[];
};
export type AiSuggestion = { text: string; conditions: AiConditions };
export type AiInterpretation = { conditions: AiConditions; suggestions: AiSuggestion[] };

/** 실패 이유. 어떤 실패든 화면은 단어 검색으로 넘어가고, 지출 한도만 슬랙으로 알린다 */
export type AiFailure = "timeout" | "refusal" | "incomplete" | "spend_limit" | "error";
export type AiResult = { ok: true; value: AiInterpretation } | { ok: false; reason: AiFailure };

/** 지역 목록(코드와 이름). 스키마 enum과 프롬프트에 넣는다 */
export type AiRegions = { sido: { code: string; name: string }[]; sigungu: { code: string; name: string }[] };

export type SearchAi = (q: string, regions: AiRegions) => Promise<AiResult>;
