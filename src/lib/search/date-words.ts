// 검색어 속 날짜 말(AI 없이 알아보기). 날짜를 어떻게 알아보는지는 이 파일 한 곳에서 정한다
// - 숫자 날짜('2026년 12월 25일', '2026.12.25', '12/25', '12월', '25일')는 바로 뒤의 조사('에'·'부터'·'까지')와 함께 낱말로 나누기 전에 통째로 뗀다
//   (나누면 '2026년'·'1'·'12'가 찾을 말로 남는다, Codex 검토). 날짜가 아닌 숫자('2026 박람회')는 남긴다
// - 말 날짜('오늘', '이번 주말', '다음 달')는 낱말 하나하나를 조사를 뗀 꼴로 본다
// 날짜 범위로 바꾸는 것은 dates.ts(AI가 준 날짜 종류 → 날짜)

// 월은 1~12, 일은 1~31만. 앞에 다른 숫자가 붙지 않고, 뒤(조사 뒤)에서 낱말이 끝나야 날짜다('2026 일자리'의 '26 일'·'3일간'은 아님)
const MONTH = "(?:1[0-2]|0?[1-9])";
const DAY = "(?:3[01]|[12]\\d|0?[1-9])";
const DATE_FORMS = [
  `\\d{4}\\s*년(?:\\s*${MONTH}\\s*월)?(?:\\s*${DAY}\\s*일)?`,
  `\\d{4}\\s*[./-]\\s*${MONTH}\\s*[./-]\\s*${DAY}`,
  `${MONTH}\\s*월(?:\\s*${DAY}\\s*일)?`,
  `${DAY}\\s*일`,
  `${MONTH}\\s*[/.]\\s*${DAY}`,
];
const DATE_PARTICLES = "에서|에는|부터|까지|에|엔|의";
const NUMERIC_DATE = new RegExp(
  `(?<!\\d)(?:${DATE_FORMS.join("|")})(?:${DATE_PARTICLES})?(?=$|[\\s\\p{P}\\p{S}])`,
  "gu",
);

const DATE_WORDS = new Set(["오늘", "내일", "모레", "주말", "평일", "이번", "다음", "금주", "주", "달"]);

/** 숫자 날짜를 뗀 검색어와, 뗀 것이 있었는지 */
export function removeNumericDates(q: string): { text: string; found: boolean } {
  const text = q.normalize("NFKC").replace(NUMERIC_DATE, " ");
  return { text, found: text !== q.normalize("NFKC") };
}

/** 말 날짜인가(조사를 뗀 꼴 하나를 넣는다) */
export const isDateWord = (form: string) => DATE_WORDS.has(form) || /^(이번|다음)(주|주말|달)$/.test(form);
