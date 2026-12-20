// 검색어 → 실제로 찾을 조건과 딱지. 첫 쪽(page.tsx)과 다음 쪽(/feed/more)이 같은 규칙으로 찾도록 한 곳에 둔다
// 규칙: spec.md 수용 조건 7, docs/tech/stack.md '자연어 검색', decisions/0011
// - 딱지 X로 뺀 조건은 넓힌다(지역은 전국, 분야는 모든 분야). 검색어에 없던 조건은 지금 고른 분야·지역을 따른다
import type { CategorySlug } from "../categories";
import { NATIONWIDE, placeName, type Region, type Sido } from "../regions";
import { toTerms } from "./terms";
import { understand } from "./understand";

export type SearchCondition =
  | { kind: "category"; slug: CategorySlug }
  | { kind: "region" | "date" | "keyword"; label: string };

const DROPPABLE = ["region", "category"] as const;
export type Droppable = (typeof DROPPABLE)[number];

/** 주소의 drop(쉼표로 나눈 뺀 조건). 모르는 값은 무시한다 */
export function parseDrop(value: string | string[] | null | undefined): Droppable[] {
  const raw = Array.isArray(value) ? value[0] : value;
  const parts = (raw ?? "").split(",");
  return DROPPABLE.filter((d) => parts.includes(d));
}

export type ResolvedSearch = {
  category: CategorySlug | null;
  region: Region;
  /** search_items의 p_terms. 비면 조건만으로 찾는다 */
  terms: string[];
  /** 알아들어 딱지로 보이는 조건. 뺄 때 쓰는 이름(drop)과 함께 */
  conditions: { condition: SearchCondition; drop: Droppable }[];
  /** 문장으로 보면 AI에게 보낸다(조각 7 뒤 단계) */
  sentence: boolean;
};

export function resolveSearch({
  q,
  drop,
  category,
  region,
  sidos,
}: {
  q: string;
  drop: Droppable[];
  category: CategorySlug | null;
  region: Region;
  sidos: Sido[];
}): ResolvedSearch {
  const u = understand(q, sidos, region);
  const conditions: ResolvedSearch["conditions"] = [];
  let nextRegion = region;
  if (drop.includes("region")) nextRegion = NATIONWIDE;
  else if (u.region) {
    nextRegion = u.region;
    conditions.push({ condition: { kind: "region", label: placeName(u.region, sidos) }, drop: "region" });
  }
  let nextCategory = category;
  if (drop.includes("category")) nextCategory = null;
  else if (u.category) {
    nextCategory = u.category;
    conditions.push({ condition: { kind: "category", slug: u.category }, drop: "category" });
  }
  return { category: nextCategory, region: nextRegion, terms: toTerms(u.words), conditions, sentence: u.sentence };
}
