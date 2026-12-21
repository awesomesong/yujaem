// 검색어 속 분야 이름(AI 없이 알아보기). 낱말 전체가 이름과 같을 때만('책방'은 '책'이 아님). 서로 다른 분야가 둘 이상이면 쓰지 않는다
import type { CategorySlug } from "../categories";
import { nameForms } from "./terms";

// 분야 이름과 별칭
const CATEGORY_WORDS: Record<CategorySlug, string[]> = {
  study: ["공부"],
  book: ["책", "도서"],
  movie: ["영화"],
  exhibition: ["전시", "공연"],
  education: ["교육", "강좌", "강의"],
  job: ["취업", "일자리"],
  cooking: ["요리"],
  sports: ["운동", "야외", "스포츠"],
  travel: ["여행", "나들이"],
};

export const CATEGORY_NAMES = new Set(Object.values(CATEGORY_WORDS).flat());

/** 알아들은 분야와 그 이름이 쓰인 낱말 자리. 분야가 둘 이상이라 정하지 않았으면 그 자리를 unresolved로 */
export function matchCategory(words: string[]): {
  category: CategorySlug | null;
  used: Set<number>;
  unresolved: Set<number>;
} {
  const hits = new Map<number, CategorySlug>();
  words.forEach((w, i) => {
    for (const [slug, names] of Object.entries(CATEGORY_WORDS) as [CategorySlug, string[]][]) {
      if (nameForms(w).some((f) => names.includes(f))) hits.set(i, slug);
    }
  });
  const found = new Set(hits.values());
  if (found.size > 1) return { category: null, used: new Set(), unresolved: new Set(hits.keys()) };
  if (found.size === 0) return { category: null, used: new Set(), unresolved: new Set() };
  return { category: [...found][0], used: new Set(hits.keys()), unresolved: new Set() };
}
