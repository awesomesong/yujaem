// 검색어 → 실제로 찾을 조건과 딱지. 첫 쪽(page.tsx)과 다음 쪽(/feed/more)이 같은 규칙으로 찾도록 한 곳에 둔다
// 규칙: spec.md 수용 조건 7, docs/tech/stack.md '자연어 검색', decisions/0011
// 1. 단어 검색은 코드 규칙으로만 찾는다(기억·AI를 보지 않는다)
// 2. 문장 검색은 기억에 있으면 그 조건, 없으면 AI(5초). 코드가 알아들은 지역·분야가 AI보다 앞선다. 추천을 누르면 셀 때와 같은 기억을 쓴다
// 3. AI가 실패하면 코드가 알아들은 조건 + 꾸밈말을 뺀 낱말로 찾는다
// 딱지 X로 뺀 조건은 넓힌다(지역은 전국, 분야는 모든 분야, 날짜는 날짜 없이, 찾을 말은 그 말 없이)
// 분야 막대를 누르면 검색어의 분야를 통째로 빼고(drop의 category) 누른 분야로 찾는다. 딱지 X는 고른 분야도 지워 모든 분야가 된다
// 지역·분야 이름이 여럿이면 그중 어느 하나에 맞는 항목을 찾고 이름마다 딱지를 보인다. 딱지 X는 그 이름 하나만 빼고, 다 빼면 넓힌다(ADR 0012)
import { CATEGORIES, type CategorySlug } from "../categories";
import {
  isRegionCode,
  NATIONWIDE,
  placeName,
  type Region,
  regionValue,
  type SearchRegion,
  type Sido,
  singleRegion,
} from "../regions";
import type { AiConditions } from "./ai/types";
import { type DateRange, dateLabel, resolveDate } from "./dates";
import { type InterpretDeps, interpret } from "./interpret";
import { toTerms } from "./terms";
import { understand } from "./understand";

export type SearchCondition =
  | { kind: "category"; slug: CategorySlug }
  | { kind: "region" | "date" | "keyword"; label: string };

/**
 * 뺀 조건의 이름. 'region'·'category'는 검색어의 지역·분야를 모두 뺀다(이름이 하나일 때의 딱지, '전국 보기' 링크).
 * 이름이 여럿이면 딱지마다 'region:<지역 코드>'·'category:<분야>'로 그 이름 하나만 뺀다
 */
export type Droppable =
  | "picked" // 기존 공유 주소의 지역 선택 표시
  | "region"
  | "category"
  | "date"
  | `region:${string}`
  | `category:${CategorySlug}`
  | `kw:${string}`;

const SLUGS = new Set<string>(CATEGORIES.map((c) => c.slug));
const isRegionDrop = (p: string): p is `region:${string}` =>
  p.startsWith("region:") && isRegionCode(p.slice("region:".length));
const isCategoryDrop = (p: string): p is `category:${CategorySlug}` =>
  p.startsWith("category:") && SLUGS.has(p.slice("category:".length));
const isKeywordDrop = (p: string): p is `kw:${string}` => p.startsWith("kw:") && p.length > 3 && p.length <= 23;

/** 주소의 drop(쉼표로 나눈 뺀 조건). 모르는 값은 무시한다 */
export function parseDrop(value: string | string[] | null | undefined, urlRegion?: SearchRegion | null): Droppable[] {
  const raw = Array.isArray(value) ? value[0] : value;
  const parts = (raw ?? "").split(",");
  const fixed = (["region", "category", "date"] as const).filter((d) => parts.includes(d));
  const names = parts.filter((p) => isRegionDrop(p) || isCategoryDrop(p)) as Droppable[];
  const keywords = parts.filter(isKeywordDrop);
  const dropped: Droppable[] = [...fixed, ...new Set(names), ...new Set(keywords)];
  // 기존 공유 주소의 picked는 유효한 단일 지역이 있을 때만 받아들인다.
  if (urlRegion && !Array.isArray(urlRegion) && parts.includes("picked") && !parts.includes("region")) {
    return withPicked(dropped, "picked");
  }
  return dropped;
}

const dropKind = (d: Droppable) => (d === "picked" ? "region" : d.split(":", 1)[0]);

/** 직접 선택하면 같은 종류의 개별 제거 기록도 새 선택 하나로 대체한다. */
function withPicked(drop: readonly Droppable[], value: "region" | "category" | "picked"): Droppable[] {
  const kind = dropKind(value);
  return [...drop.filter((d) => dropKind(d) !== kind), value];
}

export const withPickedRegion = (drop: readonly Droppable[]) => withPicked(drop, "region");
export const withPickedCategory = (drop: readonly Droppable[]) => withPicked(drop, "category");

export type ResolvedSearch = {
  /** 이 중 어느 하나에 맞는 분야. 비면 모든 분야 */
  categories: CategorySlug[];
  /** 분야 막대에서 하나만 표시할 수 있을 때의 선택값 */
  selectedCategory: CategorySlug | null;
  /** 이 중 어느 하나에 맞는 지역(늘 하나 이상, 전국이면 [NATIONWIDE]) */
  regions: Region[];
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

export type SearchArgs = {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  region: SearchRegion;
  /** 쿠키의 기본 지역과 구별한다. 지역을 뺀 주소에 지역 값이 없으면 전국이다. */
  urlRegion?: SearchRegion | null;
  sidos: Sido[];
  today: string;
};

const readQuery = ({ q, sidos, region }: SearchArgs) => understand(q, sidos, singleRegion(region));

/** 머리줄과 분야 막대는 문장 검색이어도 AI를 기다리지 않는다. */
export function resolveByCode(args: SearchArgs, u = readQuery(args)): ResolvedSearch {
  return build({
    ...args,
    found: { regions: u.regions, categories: u.categories, date: null, keywords: u.words },
    sentence: u.sentence,
    fromAi: false,
    suggestions: [],
  });
}

/** 머리줄의 해석을 결과에서도 재사용한다. */
export function prepareSearch(args: SearchArgs) {
  const understood = readQuery(args);
  return { ...args, understood, code: resolveByCode(args, understood) };
}

export type PreparedSearch = ReturnType<typeof prepareSearch>;

/** 문장 검색이면 기억·AI까지 쓴다. 조건을 쓸지는 검색어가 정한다: 단어 검색은 기억이 있어도 글자 그대로 찾는다(검색 순서와 상관없이 같은 결과) */
export async function resolveSearchFull(
  args: SearchArgs & { deps: InterpretDeps },
  preview?: PreparedSearch,
): Promise<ResolvedSearch> {
  const { q, sidos, deps } = args;
  const u = preview?.understood ?? readQuery(args);
  const ai = u.sentence ? await interpret(q, sidos, deps) : null;
  if (!ai) return preview?.code ?? resolveByCode(args, u);
  const c = ai.conditions;
  const aiRegion: Region | null = c.sigungu_code
    ? { sido: c.sido_code ?? "", sigungu: c.sigungu_code }
    : c.sido_code
      ? { sido: c.sido_code, sigungu: null }
      : null;
  return build({
    ...args,
    found: {
      // 코드가 알아낸 이름(여럿이어도)이 AI보다 앞선다. 어느 곳인지 모르는 지역 이름은 AI가 정하지 않고 찾을 말로 남긴다(stack.md, ADR 0012)
      regions: u.unresolved.region ? u.regions : pickRegions(u.regions, aiRegion),
      categories: u.categories.length > 0 ? u.categories : c.category ? [c.category] : [],
      date: c.date,
      keywords: [...new Set([...u.unresolved.words, ...c.keywords])],
    },
    sentence: u.sentence,
    fromAi: true,
    suggestions: ai.suggestions,
  });
}

/**
 * 코드가 알아들은 지역이 AI보다 앞선다. 단 코드가 시·도 하나만 알아들었고 AI의 시·군·구가 그 시·도 안이면 더 좁은 AI 쪽을 쓴다
 * ('이번 주말 서울 홍대 전시' → 마포구, Codex 검토 P1). AI의 시·군·구가 다른 시·도면 검색어의 시·도를 따른다.
 * 코드가 지역을 여럿 알아냈으면 AI가 바꾸지 않는다(ADR 0012)
 */
function pickRegions(code: Region[], ai: Region | null): Region[] {
  if (code.length === 0) return ai ? [ai] : [];
  const [only] = code;
  if (code.length === 1 && !only.sigungu && ai?.sigungu && ai.sido === only.sido) return [ai];
  return code;
}

/**
 * 찾을 이름(지역 또는 분야)과 딱지. 검색어에 이름이 없으면 고른 것(selected), all을 뺐으면 replaced, 이름을 하나씩 다 뺐으면 넓힌 것(cleared).
 * 둘 다 검색어에서 온 이름이 아니라 딱지가 없다. 딱지의 뺄 이름은 이름이 하나면 all('region'·'category'), 여럿이면 이름마다(one)
 */
function keepNames<T>(
  found: T[],
  drop: Droppable[],
  {
    all,
    one,
    selected,
    replaced = selected,
    cleared,
  }: { all: Droppable; one: (name: T) => Droppable; selected: T[]; replaced?: T[]; cleared: T[] },
): { names: T[]; tags: { name: T; drop: Droppable }[] } {
  if (drop.includes(all)) return { names: replaced, tags: [] };
  if (found.length === 0) return { names: selected, tags: [] };
  const tags = found
    .map((name) => ({ name, drop: found.length === 1 ? all : one(name) }))
    .filter((t) => !drop.includes(t.drop));
  return { names: tags.length > 0 ? tags.map((t) => t.name) : cleared, tags };
}

function build({
  drop,
  category,
  region,
  urlRegion,
  sidos,
  today,
  found,
  sentence,
  fromAi,
  suggestions,
}: Omit<SearchArgs, "q"> & {
  found: { regions: Region[]; categories: CategorySlug[]; date: AiConditions["date"]; keywords: string[] };
  sentence: boolean;
  fromAi: boolean;
  suggestions: ResolvedSearch["suggestions"];
}): ResolvedSearch {
  const selected = Array.isArray(region) ? region : [region];
  const regions = keepNames(drop.includes("picked") ? [] : found.regions, drop, {
    all: "region",
    one: (r) => `region:${regionValue(r)}`,
    selected,
    replaced: [urlRegion && !Array.isArray(urlRegion) ? urlRegion : NATIONWIDE],
    cleared: [NATIONWIDE],
  });
  const categories = keepNames(found.categories, drop, {
    all: "category",
    one: (c) => `category:${c}`,
    selected: category ? [category] : [],
    cleared: [],
  });
  const conditions: ResolvedSearch["conditions"] = [];
  for (const t of regions.tags) {
    conditions.push({ condition: { kind: "region", label: placeName(t.name, sidos) }, drop: t.drop });
  }
  for (const t of categories.tags) conditions.push({ condition: { kind: "category", slug: t.name }, drop: t.drop });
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
    categories: categories.names,
    selectedCategory: categories.names.length === 1 ? categories.names[0] : null,
    regions: regions.names,
    terms: toTerms(keywords),
    date,
    conditions,
    sentence,
    source: fromAi ? "ai" : "code",
    suggestions,
  };
}
