// 검색어에서 AI 없이 알아듣는 것을 모아 '문장인가'를 정한다. 규칙은 docs/tech/stack.md '자연어 검색'과 spec.md 수용 조건 7
// 날짜 말은 date-words.ts, 분야 이름은 category-words.ts, 지역 이름은 region-words.ts가 알아본다. 여기서는 모으기와 꾸밈말만
// - 날짜 말이 있거나 남은 낱말이 3개 이상이면 문장(AI)으로 본다
import type { CategorySlug } from "../categories";
import type { Region, Sido } from "../regions";
import { CATEGORY_NAMES, matchCategory } from "./category-words";
import { isDateWord, removeNumericDates } from "./date-words";
import { matchRegion, regionNames } from "./region-words";
import { nameForms, splitWords } from "./terms";

// 찾을 말에서 빼는 꾸밈말과 '무료'(모든 항목이 무료라 제목에 없으면 빠진다)
const FILLER_WORDS = new Set([
  "무료",
  "근처",
  "주변",
  "혼자",
  "같이",
  "함께",
  "데이트",
  "추천",
  "갈",
  "가볼",
  "만한",
  "할",
  "하는",
  "좋은",
  "괜찮은",
  "볼",
  "곳",
  "거",
  "것",
  "행사",
]);

export type Understood = {
  category: CategorySlug | null;
  /** 검색어에서 알아들은 지역. 없으면 null(지금 고른 지역을 쓴다) */
  region: Region | null;
  /** 제목·장소에서 찾을 낱말(지역·분야·날짜 말과 꾸밈말을 뺀 것) */
  words: string[];
  /** 일부러 정하지 않은 이름(분야 이름 둘 이상, 여러 시·도에 있는 시·군·구). AI가 덮지 않고 그 낱말로 찾는다 */
  unresolved: { category: boolean; region: boolean; words: string[] };
  /** 날짜 말이 있었는지 */
  hasDate: boolean;
  /** 문장으로 보면 AI에게 보낸다 */
  sentence: boolean;
};

export function understand(q: string, sidos: Sido[], current: Region): Understood {
  const numeric = removeNumericDates(q);
  const words = splitWords(numeric.text);
  const isDate = (w: string) => nameForms(w).some(isDateWord);
  const hasDate = numeric.found || words.some(isDate);
  const category = matchCategory(words);
  const region = matchRegion(words, sidos, current);
  const used = new Set([...category.used, ...region.used]);
  const unused = words.filter((w, i) => !used.has(i) && !isDate(w));
  const unresolved = new Set([...category.unresolved, ...region.unresolved]);
  return {
    category: category.category,
    region: region.region,
    unresolved: {
      category: category.unresolved.size > 0,
      region: region.unresolved.size > 0,
      words: words.filter((_, i) => unresolved.has(i)),
    },
    words: unused.filter((w) => !nameForms(w).some((f) => FILLER_WORDS.has(f))),
    hasDate,
    sentence: hasDate || unused.length >= 3,
  };
}

/** AI가 준 찾을 말에서 분야·지역·날짜 말과 꾸밈말·'무료'를 한 번 더 뺀다(프롬프트만 믿지 않는다) */
export function cleanKeywords(keywords: string[], sidos: Sido[]): string[] {
  const regions = regionNames(sidos);
  return keywords
    .flatMap((k) => splitWords(removeNumericDates(k).text))
    .filter(
      (w) => !nameForms(w).some((f) => isDateWord(f) || FILLER_WORDS.has(f) || CATEGORY_NAMES.has(f) || regions.has(f)),
    );
}
