// 모든 출처와 원문 점검이 함께 쓰는 고르기 규칙: 재료비, 요금 판정, 정보 부족. docs/tech/collection.md 1·3절
import { plainText } from "./text";
import type { Rejected } from "./types";

// '실비'는 이름 등에 섞이지 않게 '실비 5,000원'·'실비(…)'·'실비 부담'처럼 요금 말로 쓰인 것만
const COST_WORDS = ["재료비", "재료 구입", "재료 실비", "자부담", "보증금"];
const COST_PATTERNS = [/실비\s*[\d(:]/, /실비\s*(부담|별도|있음|청구)/];
// '재료비 무료'·'재료비 0원'은 거기서 말이 끝날 때만 없다고 밝힌 것이다('재료비 0원~5,000원', '재료비 무료 아님'은 아니다)
const NO_COST =
  /재료비\s*(?:없음|[:：]\s*없음|[:：]?\s*(?:무료|0\s*원)(?=\s*(?:$|[.,)/·]))(?!.{0,10}[1-9][\d,]*\s*[만천]?\s*원))|재료\s?제공|(?:보증금|자부담)\s*없음/g;
const dropNoCost = (text: string) => text.replace(NO_COST, "");

/** 요금 칸이 무료여도 글에 재료비·보증금이 있으면 true. 없다고 밝힌 말은 빼고 본다 */
export function hasHiddenCost(...texts: (string | null | undefined)[]) {
  const text = texts.map((t) => dropNoCost(t ?? "")).join(" ");
  return COST_WORDS.some((w) => text.includes(w)) || COST_PATTERNS.some((re) => re.test(text));
}

export type FeeClass = "무료" | "유료 체험" | "유료";

// 0원이 아닌 금액: '5,000원', '3만 5천원', '₩5,000', '오천 원'
const AMOUNT = String.raw`(?<!\d|\d,)[1-9][\d,]*\s?[만천]?\s?원|[₩￦]\s?[1-9][\d,]*|[일이삼사오육칠팔구십]\s?[백천만]\s?원`;
// 주차 요금은 행사 요금이 아니다: '주차 별도', '주차료 5,000원', '10분당 200원(승용차)'
const PARKING = new RegExp(
  String.raw`주차\s?(?:비용?|료|장|요금)?\s?[:：]?\s?(?:\d+대\s?)?(?:별도|유료|무료|(?:\d+(?:분|시간|일)당?\s?)?(?:${AMOUNT}))|\d+분당?\s?(?:${AMOUNT})\s?\([^)]{0,6}(?:주차|차)(?! ?포함)`,
  "g",
);
const clean = (text: string) => dropNoCost(text.replace(/\s+/g, " ")).replace(PARKING, " ");

// 출처 요금 칸(띄어쓰기·기호를 뺀 글)에서 뜻을 아는 말. 이 말로만 쓰였을 때 받고, 모르는 말이 하나라도 있으면 거른다
const FREE =
  "(?:전석|누구나|모두|전프로그램)?(?:입장료?|관람료?|참가비|이용료?)?(?:무료|0원)(?:입장|관람|참가|이용)?(?:입니다)?|(?:온라인|사전)*(?:예약|신청|선착순)";
const EXPERIENCE = `단?(?:일부)?(?:체험(?:비|료|부스|프로그램별?)?|(?<=일부)프로그램)(?:일부)?(?:유료|별도|(?:${AMOUNT})(?:~(?:${AMOUNT}))?)`;
const FREE_ONLY = new RegExp(`^(?:${FREE})+$`);
const FREE_WITH_EXPERIENCE = new RegExp(`^(?:${FREE}|${EXPERIENCE})+$`);

/** 출처 요금 칸: 아는 말로만 무료라고 적혔으면 무료, 거기에 체험 요금만 더 있으면 유료 체험. 나머지는 모두 유료(수집하지 않음) */
export function sourceFee(raw: string): FeeClass {
  const text = clean(raw).replace(/[\s(),./·:※-]/g, "");
  if (!text.includes("무료")) return "유료";
  if (FREE_ONLY.test(text)) return "무료";
  return FREE_WITH_EXPERIENCE.test(text) ? "유료 체험" : "유료";
}

/** 출처 요금 글 때문에 거른다. 글에 '무료'가 있으면 나중에 볼 수 있게 제목과 함께 남긴다 */
export const rejectFee = (title: string, fee: string): Rejected => ({
  rejected: "유료",
  ...(fee.includes("무료") ? { unclearFee: `${title} | ${fee.slice(0, 100)}` } : {}),
});

/** 출처가 유료 체험이라고 한 행사의 소개 글에 꼭 내는 돈이 있는지: 입장료·참가비나 필수 체험 */
export const hasMustPay = (program: string) =>
  classifyFee(program) === "유료" || /체험[^.]{0,20}(?:필수|의무|필참)|전원[^.]{0,10}체험/.test(program);

// 원문은 메뉴·공통 안내문이 섞인 긴 글이라, 요금 말 가까이(다음 요금 말 앞, 최대 30자)에 금액·'유료'·'개인 부담'이 있을 때만 돈이 든다고 본다.
// '유료'는 요금 말에 바로 붙은 것만('비용별 … 유료 무료' 같은 검색 메뉴가 있다). '납부'·'별도'는 세지 않는다('시설이용료 납부는 … 규정에 준합니다'가
// 서울 예약의 모든 원문에 있다, 2026-12-23)
const FEE_WORD =
  /입장권|입장료|입장|관람권|관람료|참가비|참여비|체험(?:권|비|료|부스| ?프로그램)?(?: ?(?:요금|비용|가격))?|교육비|수강료|이용료|티켓|재료비|재료 ?구입|실비|자부담|보증금|예약금|회비|요금|비용|가격|(?<!(?:[비료금권험]|부스|프로그램) ?[:：(]? ?)1인당?/g;
const PAID = new RegExp(
  `${AMOUNT}|^[은는이가]? ?[:：]? ?(?:일부 ?)?유료(?! ?(?:무료|회원|결제))|(?:개인|본인) ?부담|구매 ?필수|(?:성인|어른|대인|일반)[^,/]{0,4}유료(?! ?무료)`,
);
// '무료(만 6세 이하), 성인 5,000원'처럼 무료 뒤에 대상이 나뉘면 뒤의 금액은 요금이다
const SPLIT = /성인|어른|대인|일반|이상|현장|또는|무료 ?~/;
const isExperience = (m: RegExpMatchArray) => m[0].startsWith("체험");

/** 원문 글: 돈이 든다는 말이 없으면 무료, 돈이 모두 고를 수 있는 체험에 붙었으면 유료 체험, 나머지는 유료. 입장이 무료인지는 짐작하지 않는다 */
export function classifyFee(raw: string): FeeClass {
  const text = clean(raw);
  const words = [...text.matchAll(FEE_WORD)];
  const paid = words.filter((m, i) => {
    // 입장료 같은 말은 뒤의 체험 말에서 끊지 않는다('입장료(체험 포함) 5,000원', '입장료 및 체험비 각 5,000원')
    const next = words.slice(i + 1).find((w) => isExperience(m) || !isExperience(w));
    const from = m.index + m[0].length;
    const near = text.slice(from, Math.min(next?.index ?? text.length, from + 30));
    const hit = PAID.exec(near);
    // '무료 입장'은 앞의 '무료'도 본다
    const before = (m[0] === "입장" ? text.slice(Math.max(0, m.index - 3), m.index) : "") + near.slice(0, hit?.index);
    // 따로 적힌 체험비의 대상('입장료 무료, 체험비 성인 5,000원')은 입장료의 대상이 아니다
    const target = (before + (hit?.[0] ?? "")).split(/[,/.] ?(?:일부 )?체험 ?(?:비|료|부스|프로그램)/)[0];
    return hit && (!/무료|없음/.test(before) || SPLIT.test(target));
  });
  if (paid.length === 0) return "무료";
  return paid.every(isExperience) && !/필수|의무|전원/.test(text) ? "유료 체험" : "유료";
}

/** 글자·숫자만 남긴 글. 띄어쓰기·문장부호·HTML 문자가 달라도 같은 글로 본다 */
export const letters = (s: string) => plainText(s).replace(/[^\p{L}\p{N}]/gu, "");

/** 내용 칸이 비었거나 제목을 되풀이할 뿐이면 true(정보 부족) */
export function isThinContent(content: string | null | undefined, title: string) {
  const body = letters(content ?? "");
  return body === "" || body === letters(title);
}
