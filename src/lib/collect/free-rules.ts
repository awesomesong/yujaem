// 모든 출처에 같은 재료비 규칙. docs/tech/collection.md 3절
// '실비'는 이름 등에 섞이지 않게 '실비 5,000원'·'실비(…)'·'실비 부담'처럼 요금 말로 쓰인 것만
const COST_WORDS = ["재료비", "재료 구입", "재료 실비", "자부담", "보증금"];
const COST_PATTERNS = [/실비\s*[\d(:]/, /실비\s*(부담|별도|있음|청구)/];
const NO_COST = ["재료비 없음", "재료비없음", "재료 제공", "재료제공", "보증금 없음", "자부담 없음"];

/** 요금 칸이 무료여도 글에 재료비·보증금이 있으면 true. 없다고 밝힌 말은 빼고 본다 */
export function hasHiddenCost(...texts: (string | null | undefined)[]) {
  const text = texts
    .filter(Boolean)
    .join(" ")
    .replace(new RegExp(NO_COST.join("|"), "g"), "");
  return COST_WORDS.some((w) => text.includes(w)) || COST_PATTERNS.some((re) => re.test(text));
}
