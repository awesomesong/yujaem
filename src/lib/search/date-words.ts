// 검색어 속 날짜 말(AI 없이 알아보기). 날짜를 어떻게 알아보는지는 이 파일 한 곳에서 정한다
// - 숫자 날짜('2026년 12월 25일', '2026.12.25', '12/25', '12월', '25일')는 바로 뒤의 조사('에'·'부터'·'까지')와 함께 낱말로 나누기 전에 통째로 뗀다
//   (나누면 '2026년'·'1'·'12'가 찾을 말로 남는다, Codex 검토). 날짜가 아닌 숫자('2026 박람회')는 남긴다
// - 말 날짜('오늘', '이번 주말', '다음 달')는 낱말 하나하나를 조사를 뗀 꼴로 본다
// 날짜 범위로 바꾸는 것은 dates.ts(AI가 준 날짜 종류 → 날짜)

const DATE_FORMS = [
  String.raw`\d{4}\s*년(?:\s*\d{1,2}\s*월)?(?:\s*\d{1,2}\s*일)?`,
  String.raw`\d{4}\s*[./-]\s*\d{1,2}\s*[./-]\s*\d{1,2}`,
  String.raw`\d{1,2}\s*월(?:\s*\d{1,2}\s*일)?`,
  String.raw`\d{1,2}\s*일`,
  String.raw`\d{1,2}\s*[/.]\s*\d{1,2}`,
];
const DATE_PARTICLES = "에서|에는|부터|까지|에|엔|의";
const NUMERIC_DATE = new RegExp(`(?:${DATE_FORMS.join("|")})(?:${DATE_PARTICLES})?`, "g");

const DATE_WORDS = new Set(["오늘", "내일", "모레", "주말", "평일", "이번", "다음", "금주", "주", "달"]);

/** 숫자 날짜를 뗀 검색어와, 뗀 것이 있었는지 */
export function removeNumericDates(q: string): { text: string; found: boolean } {
  const text = q.normalize("NFKC").replace(NUMERIC_DATE, " ");
  return { text, found: text !== q.normalize("NFKC") };
}

/** 말 날짜인가(조사를 뗀 꼴 하나를 넣는다) */
export const isDateWord = (form: string) => DATE_WORDS.has(form) || /^(이번|다음)(주|주말|달)$/.test(form);
