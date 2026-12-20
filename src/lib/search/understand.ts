// 검색어에서 AI 없이 알아듣는 것: 지역 이름·분야 이름·날짜 말. 규칙은 docs/tech/stack.md '자연어 검색'과 spec.md 수용 조건 7
// - 낱말 전체가 이름과 같을 때만 바꾼다('책방'은 '책'이 아님). 조사는 떼고 본다('서울에서' → 서울)
// - 시·군·구 이름이 여러 시·도에 있으면('중구') 검색어의 시·도, 없으면 지금 고른 시·도 안의 것만 쓰고, 그래도 없으면 낱말로 둔다
// - 분야 이름이 둘 이상이면 분야 조건 없이 낱말로 둔다
// - 날짜 말이 있거나 남은 낱말이 3개 이상이면 문장(AI)으로 본다
import type { CategorySlug } from "../categories";
import type { Region, Sido } from "../regions";
import { particleForms, splitWords } from "./terms";

// 분야 이름과 별칭. 낱말 전체가 같을 때만 바꾼다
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

// 날짜 말. 띄어쓰기를 지운 검색어에서 찾는다('이번 주말' → '이번주말')
const DATE_PATTERN =
  /오늘|내일|모레|주말|평일|이번주|다음주|금주|이번달|다음달|\d{1,2}월|\d{1,2}일|\d{1,2}\s*[/.]\s*\d{1,2}/;
const DATE_WORDS = new Set(["오늘", "내일", "모레", "주말", "평일", "이번", "다음", "금주", "주", "달"]);
const isDateWord = (w: string) =>
  DATE_WORDS.has(w) || /^(이번|다음)(주|주말|달)$|^\d{1,2}(월|일)$|^\d{1,2}월\d{1,2}일$/.test(w);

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
  /** 날짜 말이 있었는지 */
  hasDate: boolean;
  /** 문장으로 보면 AI에게 보낸다 */
  sentence: boolean;
};

/** 조사를 뗀 꼴들(원형 먼저) */
const forms = (word: string) => particleForms(word).split("|");

const stripSuffix = (name: string) => name.replace(/(구|군|시)$/, "");

// 숫자로 쓴 날짜('1/12', '12.25'). 낱말로 나누면 '1'·'12'가 찾을 말로 남으므로 나누기 전에 뗀다(Codex 검토 P2). 날짜가 아닌 숫자('2026')는 남긴다
const NUMERIC_DATE = /\d{1,2}\s*[/.]\s*\d{1,2}/g;

export function understand(q: string, sidos: Sido[], current: Region): Understood {
  const words = splitWords(q.replace(NUMERIC_DATE, " "));
  const hasDate = DATE_PATTERN.test(q.normalize("NFKC").replace(/\s+/g, ""));

  // 분야: 서로 다른 분야가 둘 이상이면 쓰지 않는다
  const categoryHits = new Map<number, CategorySlug>();
  words.forEach((w, i) => {
    for (const [slug, names] of Object.entries(CATEGORY_WORDS) as [CategorySlug, string[]][]) {
      if (forms(w).some((f) => names.includes(f))) categoryHits.set(i, slug);
    }
  });
  const categories = new Set(categoryHits.values());
  const category = categories.size === 1 ? [...categories][0] : null;

  // 지역: 시·도 먼저, 그다음 시·군·구(시·도가 정해지면 그 안에서)
  const realSidos = sidos.filter((s) => s.code !== "all");
  const sidoHits = new Map<number, string>();
  words.forEach((w, i) => {
    const found = realSidos.find((s) => forms(w).some((f) => f === s.short || f === `${s.short}시`));
    if (found) sidoHits.set(i, found.code);
  });
  const sidoCodes = new Set(sidoHits.values());
  const querySido = sidoCodes.size === 1 ? [...sidoCodes][0] : null;

  const sigunguHits = new Map<number, { sido: string; code: string }>();
  words.forEach((w, i) => {
    if (sidoHits.has(i)) return;
    const matches = realSidos.flatMap((s) =>
      s.sigungu
        .filter((g) => forms(w).some((f) => f === g.name || (f.length >= 2 && f === stripSuffix(g.name))))
        .map((g) => ({ sido: s.code, code: g.code })),
    );
    const within = (sido: string | null) => (sido ? matches.filter((m) => m.sido === sido) : []);
    const pick =
      matches.length === 1
        ? matches[0]
        : ((within(querySido).length === 1 ? within(querySido)[0] : null) ??
          (within(current.sido).length === 1 ? within(current.sido)[0] : null));
    if (pick && (!querySido || pick.sido === querySido)) sigunguHits.set(i, pick);
  });
  const sigungus = [...new Map([...sigunguHits.values()].map((g) => [g.code, g])).values()];
  const sigungu = sigungus.length === 1 ? sigungus[0] : null;

  let region: Region | null = null;
  const used = new Set<number>();
  if (sigungu) {
    region = { sido: sigungu.sido, sigungu: sigungu.code };
    for (const [i, g] of sigunguHits) if (g.code === sigungu.code) used.add(i);
    for (const [i, code] of sidoHits) if (code === sigungu.sido) used.add(i);
  } else if (querySido && sigunguHits.size === 0) {
    region = { sido: querySido, sigungu: null };
    for (const i of sidoHits.keys()) used.add(i);
  }
  if (category) for (const i of categoryHits.keys()) used.add(i);

  const rest = words.filter((w, i) => !used.has(i) && !forms(w).some((f) => isDateWord(f) || FILLER_WORDS.has(f)));
  const restBeforeFiller = words.filter((w, i) => !used.has(i) && !forms(w).some(isDateWord));
  return {
    category,
    region,
    words: rest,
    hasDate,
    sentence: hasDate || restBeforeFiller.length >= 3,
  };
}

/** AI가 준 찾을 말에서 분야·지역·날짜 말과 꾸밈말·'무료'를 한 번 더 뺀다(프롬프트만 믿지 않는다) */
export function cleanKeywords(keywords: string[], sidos: Sido[]): string[] {
  const regionNames = new Set(
    sidos.flatMap((s) => [s.short, `${s.short}시`, ...s.sigungu.flatMap((g) => [g.name, stripSuffix(g.name)])]),
  );
  const categoryNames = new Set(Object.values(CATEGORY_WORDS).flat());
  return keywords
    .flatMap((k) => splitWords(k))
    .filter(
      (w) => !forms(w).some((f) => isDateWord(f) || FILLER_WORDS.has(f) || categoryNames.has(f) || regionNames.has(f)),
    );
}
