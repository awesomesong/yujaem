// 검색어 속 분야 이름(AI 없이 알아보기). 낱말 전체가 이름과 같을 때만('책방'은 '책'이 아님). 서로 다른 분야가 여럿이면 모두(ADR 0012)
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

/** 알아들은 분야(검색어에 나온 순서, 겹치지 않게)와 그 이름이 쓰인 낱말 자리 */
export function matchCategory(words: string[]): { categories: CategorySlug[]; used: Set<number> } {
  const hits = new Map<number, CategorySlug>();
  words.forEach((w, i) => {
    const forms = nameForms(w);
    for (const [slug, names] of Object.entries(CATEGORY_WORDS) as [CategorySlug, string[]][]) {
      if (forms.some((f) => names.includes(f))) hits.set(i, slug);
    }
  });
  return { categories: [...new Set(hits.values())], used: new Set(hits.keys()) };
}
