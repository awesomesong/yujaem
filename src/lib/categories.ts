// 분야 11개 + 전체. slug는 DESIGN.md 색 토큰(cat-<slug>)·그림 파일 이름과 같다.
// Tailwind가 클래스를 찾을 수 있게 클래스 이름을 문자열 그대로 적는다.

export const CATEGORIES = [
  {
    slug: "study",
    name: "공부",
    bg: "bg-cat-study",
    ink: "text-cat-study-ink",
  },
  { slug: "book", name: "책", bg: "bg-cat-book", ink: "text-cat-book-ink" },
  {
    slug: "movie",
    name: "영화",
    bg: "bg-cat-movie",
    ink: "text-cat-movie-ink",
  },
  {
    slug: "exhibition",
    name: "전시·공연",
    bg: "bg-cat-exhibition",
    ink: "text-cat-exhibition-ink",
  },
  {
    slug: "education",
    name: "무료 교육",
    bg: "bg-cat-education",
    ink: "text-cat-education-ink",
  },
  { slug: "job", name: "취업", bg: "bg-cat-job", ink: "text-cat-job-ink" },
  {
    slug: "trend",
    name: "트렌드",
    bg: "bg-cat-trend",
    ink: "text-cat-trend-ink",
  },
  {
    slug: "space",
    name: "공간",
    bg: "bg-cat-space",
    ink: "text-cat-space-ink",
  },
  {
    slug: "cooking",
    name: "요리",
    bg: "bg-cat-cooking",
    ink: "text-cat-cooking-ink",
  },
  {
    slug: "sports",
    name: "운동·야외",
    bg: "bg-cat-sports",
    ink: "text-cat-sports-ink",
  },
  {
    slug: "travel",
    name: "여행·나들이",
    bg: "bg-cat-travel",
    ink: "text-cat-travel-ink",
  },
] as const;

export type Category = (typeof CATEGORIES)[number];
export type CategorySlug = Category["slug"];
export type CategoryFilterValue = CategorySlug | "all";

const bySlug = new Map<string, Category>(CATEGORIES.map((c) => [c.slug, c]));

export function category(slug: CategorySlug): Category {
  const found = bySlug.get(slug);
  if (!found) throw new Error(`없는 분야: ${slug}`);
  return found;
}

/** 분야 줄 3D 아이콘 (docs/design/assets/categories) */
export const categoryIcon = (slug: CategoryFilterValue) => `/design/categories/${slug}.webp`;

/** 글자 표지 3D 그림 (docs/design/assets/covers) */
export const coverArt = (slug: CategorySlug) => `/design/covers/${slug}.webp`;
