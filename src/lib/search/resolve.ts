// 검색어 → 실제로 찾을 조건과 딱지. 첫 쪽(page.tsx)과 다음 쪽(/feed/more)이 같은 규칙으로 찾도록 한 곳에 둔다
// 규칙: spec.md 수용 조건 7, docs/tech/stack.md '자연어 검색', decisions/0011
// 1. 캐시에 조건으로 쓸 항목(문장 검색·추천 문장)이 있으면 그대로 쓴다: 추천을 누르면 셀 때와 같은 결과가 나온다
// 2. 없고 문장이면 AI를 부른다(5초). 코드가 알아들은 지역·분야가 AI보다 앞선다
// 3. AI가 실패하면 코드가 알아들은 조건 + 꾸밈말을 뺀 낱말로 찾는다
// 딱지 X로 뺀 조건은 넓힌다(지역은 전국, 분야는 모든 분야, 날짜는 날짜 없이, 찾을 말은 그 말 없이)
import type { CategorySlug } from "../categories";
import { NATIONWIDE, placeName, type Region, type Sido } from "../regions";
import type { AiConditions } from "./ai/types";
import type { CachedSearch } from "./cache";
import { type DateRange, dateLabel, resolveDate } from "./dates";
import { type InterpretDeps, interpret } from "./interpret";
import { recall } from "./memory";
import { toTerms } from "./terms";
import { understand } from "./understand";

export type SearchCondition =
  | { kind: "category"; slug: CategorySlug }
  | { kind: "region" | "date" | "keyword"; label: string };

export type Droppable = "region" | "category" | "date" | `kw:${string}`;

/** 주소의 drop(쉼표로 나눈 뺀 조건). 모르는 값은 무시한다 */
export function parseDrop(value: string | string[] | null | undefined): Droppable[] {
  const raw = Array.isArray(value) ? value[0] : value;
  const parts = (raw ?? "").split(",");
  const fixed = (["region", "category", "date"] as const).filter((d) => parts.includes(d));
  const keywords = parts.filter((p): p is `kw:${string}` => p.startsWith("kw:") && p.length > 3 && p.length <= 23);
  return [...fixed, ...new Set(keywords)];
}

export type ResolvedSearch = {
  category: CategorySlug | null;
  region: Region;
  /** search_items의 p_terms. 비면 조건만으로 찾는다 */
  terms: string[];
  date: DateRange | null;
  /** 알아들어 딱지로 보이는 조건. 뺄 때 쓰는 이름(drop)과 함께 */
  conditions: { condition: SearchCondition; drop: Droppable }[];
  /** 문장으로 보면 AI에게 보낸다 */
  sentence: boolean;
  /** 조건이 어디서 왔나: 코드 규칙(단어 검색이거나 AI 실패) 또는 AI·캐시 */
  source: "code" | "ai";
  /** 추천 문장(셀 때 쓸 조건과 함께). 단어 검색이면 비어 있고 화면이 따로 받는다 */
  suggestions: { text: string; conditions: AiConditions }[];
};

type Args = {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  region: Region;
  sidos: Sido[];
  today: string;
};

/** AI 없이: 코드가 알아들은 지역·분야와 낱말(AI가 실패했을 때도 이것) */
export function resolveSearch({ q, drop, category, region, sidos }: Omit<Args, "today">): ResolvedSearch {
  const u = understand(q, sidos, region);
  return build({
    drop,
    category,
    region,
    sidos,
    today: "",
    found: { region: u.region, category: u.category, date: null, keywords: u.words },
    sentence: u.sentence,
    fromAi: false,
    suggestions: [],
  });
}

/** 캐시·AI까지 쓴다 */
export async function resolveSearchFull(args: Args & { deps: InterpretDeps }): Promise<ResolvedSearch> {
  const { q, sidos, region, deps } = args;
  const u = understand(q, sidos, region);
  const hit = await recall(q, deps.cache);
  // 문장 검색이면 단어 검색이 추천만 받으려 넣은 항목(useConditions false)이어도 같은 문장을 AI가 해석한 것이라 그 조건을 쓴다.
  // 안 그러면 '홍대근처혼자' 다음 '홍대 근처 혼자'만 단어 검색으로 떨어져 검색 순서에 따라 결과가 갈린다(Codex 검토 P1)
  let ai: CachedSearch | null = hit && (hit.useConditions || u.sentence) ? hit : null;
  if (!hit && u.sentence) ai = await interpret(q, sidos, deps, true);
  if (!ai) {
    const base = resolveSearch(args);
    return { ...base, suggestions: hit?.suggestions ?? [] };
  }
  const c = ai.conditions;
  const aiRegion: Region | null = c.sigungu_code
    ? { sido: c.sido_code ?? "", sigungu: c.sigungu_code }
    : c.sido_code
      ? { sido: c.sido_code, sigungu: null }
      : null;
  return build({
    ...args,
    found: {
      // 코드가 일부러 정하지 않은 분야·지역은 AI가 정하지 않고, 그 이름은 찾을 말로 남긴다(stack.md, Codex 검토 P1)
      region: u.unresolved.region ? u.region : pickRegion(u.region, aiRegion),
      category: u.unresolved.category ? u.category : (u.category ?? c.category),
      date: c.date,
      keywords: [...new Set([...u.unresolved.words, ...c.keywords])],
    },
    sentence: u.sentence,
    fromAi: true,
    suggestions: ai.suggestions,
  });
}

/**
 * 코드가 알아들은 지역이 AI보다 앞선다. 단 코드가 시·도만 알아들었고 AI의 시·군·구가 그 시·도 안이면 더 좁은 AI 쪽을 쓴다
 * ('이번 주말 서울 홍대 전시' → 마포구, Codex 검토 P1). AI의 시·군·구가 다른 시·도면 검색어의 시·도를 따른다
 */
function pickRegion(code: Region | null, ai: Region | null): Region | null {
  if (!code) return ai;
  if (!code.sigungu && ai?.sigungu && ai.sido === code.sido) return ai;
  return code;
}

function build({
  drop,
  category,
  region,
  sidos,
  today,
  found,
  sentence,
  fromAi,
  suggestions,
}: Omit<Args, "q"> & {
  found: { region: Region | null; category: CategorySlug | null; date: AiConditions["date"]; keywords: string[] };
  sentence: boolean;
  fromAi: boolean;
  suggestions: ResolvedSearch["suggestions"];
}): ResolvedSearch {
  const conditions: ResolvedSearch["conditions"] = [];
  let nextRegion = region;
  if (drop.includes("region")) nextRegion = NATIONWIDE;
  else if (found.region) {
    nextRegion = found.region;
    conditions.push({ condition: { kind: "region", label: placeName(found.region, sidos) }, drop: "region" });
  }
  let nextCategory = category;
  if (drop.includes("category")) nextCategory = null;
  else if (found.category) {
    nextCategory = found.category;
    conditions.push({ condition: { kind: "category", slug: found.category }, drop: "category" });
  }
  let date: DateRange | null = null;
  if (found.date && !drop.includes("date") && today) {
    date = resolveDate(found.date, today);
    if (date) conditions.push({ condition: { kind: "date", label: dateLabel(found.date) }, drop: "date" });
  }
  const keywords = found.keywords.filter((k) => !drop.includes(`kw:${k}`));
  // 찾을 말 딱지는 AI·캐시에서 온 조건일 때만 보인다(단어 검색은 검색 칸에 낱말이 그대로 보인다)
  if (fromAi) {
    for (const k of keywords) conditions.push({ condition: { kind: "keyword", label: k }, drop: `kw:${k}` });
  }
  return {
    category: nextCategory,
    region: nextRegion,
    terms: toTerms(keywords),
    date,
    conditions,
    sentence,
    source: fromAi ? "ai" : "code",
    suggestions,
  };
}
