// 검색어를 DB 검색 함수(search_items)에 넘길 낱말로 나눈다. 규칙은 docs/tech/stack.md '검색'
// 낱말마다 제목이나 장소에 있어야 하고(낱말끼리는 모두), 조사가 붙은 낱말은 뗀 꼴과 OR로 찾는다('전시회를' → '전시회를|전시회')

const MAX_WORDS = 8;

// 흔한 조사. 긴 것부터 맞춘다. 떼고 남는 말이 2자 이상일 때만 뗀다('도서관'처럼 조사와 같은 글자로 끝나는 말도 원형을 함께 찾으므로 빠지지 않는다)
const PARTICLES = [
  "에서는",
  "에서도",
  "으로는",
  "에서",
  "에게",
  "으로",
  "까지",
  "부터",
  "처럼",
  "이랑",
  "하고",
  "을",
  "를",
  "이",
  "가",
  "은",
  "는",
  "에",
  "로",
  "와",
  "과",
  "도",
  "만",
  "의",
  "랑",
];

/** 검색어 → 낱말. 전각·반각을 맞추고 문장부호·기호는 띄어쓰기로 본다(개수는 자르지 않는다: 지역·분야·날짜 말을 다 알아낸 뒤 toTerms에서 자른다) */
export function splitWords(q: string): string[] {
  return q
    .normalize("NFKC")
    .replace(/[\p{P}\p{S}]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** 조사가 붙었으면 '원형|뗀 꼴', 아니면 원형 */
export function particleForms(word: string): string {
  for (const p of PARTICLES) {
    if (word.endsWith(p) && word.length - p.length >= 2) return `${word}|${word.slice(0, -p.length)}`;
  }
  return word;
}

/** search_items의 p_terms(낱말 8개까지) */
export const toTerms = (words: string[]) => words.slice(0, MAX_WORDS).map(particleForms);
