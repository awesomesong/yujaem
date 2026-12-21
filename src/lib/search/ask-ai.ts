// AI에게 검색어를 묻고 답을 검사한다(저장은 하지 않는다: memory.ts). docs/tech/stack.md '자연어 검색'
// AI가 지어낸 지역 코드(목록 밖, 시·도와 안 맞는 시·군·구)와 찾을 말 속 분야·지역·날짜·꾸밈말은 버린다
import type { Sido } from "../regions";
import type { AiConditions, AiInterpretation, AiRegions, SearchAi } from "./ai/types";
import { cleanKeywords } from "./understand";

function aiRegions(sidos: Sido[]): AiRegions {
  const real = sidos.filter((s) => s.code !== "all");
  return {
    sido: real.map((s) => ({ code: s.code, name: s.short })),
    sigungu: real.flatMap((s) => s.sigungu.map((g) => ({ code: g.code, name: `${s.short} ${g.name}` }))),
  };
}

function sanitize(c: AiConditions, sidos: Sido[]): AiConditions {
  const sido = sidos.find((s) => s.code !== "all" && s.code === c.sido_code) ?? null;
  const sigunguSido = sidos.find((s) => s.sigungu.some((g) => g.code === c.sigungu_code)) ?? null;
  const sigungu = sigunguSido && (!sido || sigunguSido.code === sido.code) ? c.sigungu_code : null;
  return {
    category: c.category,
    sido_code: sigungu ? (sigunguSido?.code ?? null) : (sido?.code ?? null),
    sigungu_code: sigungu,
    date: c.date,
    keywords: cleanKeywords(c.keywords, sidos).slice(0, 3),
  };
}

/** 실패하면 null(부르는 쪽이 단어 검색으로 넘어간다). 지출 한도면 onSpendLimit을 부른다 */
export async function askAi(
  q: string,
  sidos: Sido[],
  ai: SearchAi,
  onSpendLimit?: () => Promise<void> | void,
): Promise<AiInterpretation | null> {
  const result = await ai(q, aiRegions(sidos));
  if (!result.ok) {
    if (result.reason === "spend_limit") await onSpendLimit?.();
    return null;
  }
  return {
    conditions: sanitize(result.value.conditions, sidos),
    suggestions: result.value.suggestions.map((s) => ({ text: s.text, conditions: sanitize(s.conditions, sidos) })),
  };
}
