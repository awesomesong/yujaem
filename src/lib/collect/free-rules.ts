// 모든 출처와 원문 점검이 함께 쓰는 고르기 규칙: 재료비, 요금 판정, 정보 부족. docs/tech/collection.md 1·3절
import { FREE_ENTRY, PARTLY_PAID_TAGS } from "../item";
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

/** 입장 무료: 먹거리·상품만 유료. 유료 체험: 고를 수 있는 체험·놀이기구·의상 대여가 유료 */
export type FeeClass = "무료" | "입장 무료" | "유료 체험" | "유료";

// 0원이 아닌 금액: '5,000원', '3만 5천원', '₩5,000', '오천 원'
const AMOUNT = String.raw`(?<!\d|\d,)[1-9][\d,]*\s?[만천]?\s?원|[₩￦]\s?[1-9][\d,]*|[일이삼사오육칠팔구십]\s?[백천만]\s?원`;
// 요금 글은 '무엇의 돈인지'로 나눈다. 입장·참가의 돈만 거르고 아래 셋은 입장료로 세지 않는다.
// '입장료 및 주차 요금 5,000원'처럼 입장료와 묶어 쓴 돈은 셋에 넣지 않는다
const ENTRY = "(?:입장|관람|참가|참여|이용|수강|교육)";
const ENTRY_FEE = `(?:${ENTRY}(?:료|비|권| ?(?:요금|비용|가격))|티켓)`;
const AND = "(?:및|[·+&]|와|과)";
// 셋 넘게 묶어도('입장료·체험비·주차료 5,000원') 묶음 전체를 본다. 사이에 '무료'가 있으면 거기서 끝난 묶음이다
const JOINED = `(?:${ENTRY_FEE} ?(?:${AND}|[,/])|(?<!무료 ?)${ENTRY} ?(?:${AND}|/))(?:(?:(?!무료|없음)[가-힣 ]){1,12}(?:${AND}|[,/]))* ?`;
// 1) 주차: '주차 별도', '주차료 5,000원', '주차장 이용 요금은 5분 당 400원', '10분당 200원(승용차)'. '2주차 이용료'의 주차는 아니다
const PER_TIME = String.raw`\d+(?:분|시간|일) ?당?`;
const PARKING = new RegExp(
  String.raw`(?<!${JOINED})(?:(?<!\d ?)주차|주차장)(?: ?(?:장|비용?|이용료?|료|요금))*(?:은|는)? ?[:：]? ?(?:\d+대 ?)?(?:별도|유료|무료|(?:기본|최초)? ?(?:${PER_TIME} ?)?(?:${AMOUNT}))|(?<!(?:${JOINED}|(?:입장|관람|참가|참여)(?:료|비|권))[가-힣 ]{0,12})(?<!\d)\d+분 ?당? ?(?:${AMOUNT}) ?\((?:주차(?:장|비|료| ?요금)?(?: ?기준)?|(?:승용|소형|중형|대형|승합|화물|경)차[^)]{0,20})\)`,
  "g",
);
// 2) 먹거리·상품. '상품'은 예매 화면에서 표를 뜻하기도 해 출처 요금 칸에서만 본다
const SHOP = "먹거리|푸드트럭|기념품|굿즈|음식 ?부스";
// 3) 체험처럼 고르는 놀이. 스케이트 대여·케이블카처럼 그것이 행사 자체일 수 있는 것은 넣지 않는다
const PLAY = "회전목마|놀이기구|관람차|바이킹|범퍼카|(?:의상|한복|코스튬)(?= ?(?:복장 ?)?대여)";
const clean = (text: string) => dropNoCost(text.replace(/\s+/g, " ")).replace(PARKING, " ");

// 출처 요금 칸(띄어쓰기·기호를 뺀 글)에서 뜻을 아는 말. 이 말로만 쓰였을 때 받고, 모르는 말이 하나라도 있으면 거른다
const FREE =
  "(?:전석|누구나|모두|전프로그램)?(?:입장료?|관람료?|참가비|이용료?)?(?:무료|0원)(?:입장|관람|참가|이용|전시|공연|행사|축제)*(?:입니다)?|(?:온라인|사전)*(?:예약|신청|선착순)";
/** 고르는 것 + 돈이 든다는 말: '체험비별도', '먹거리부스는유료운영', '회전목마탑승비용1000원유료' */
const extra = (what: string) =>
  `단?(?:일부)?(?:${what})(?:부스|프로그램별?|복장|구매|탑승|이용|대여)*(?:비용|비|료|요금)?(?:은|는)?(?:일부)?(?:유료|별도|(?:${AMOUNT})(?:~(?:${AMOUNT}))?(?:유료)?)(?:운영)?`;
const SHOP_EXTRA = extra(`${SHOP}|상품(?=구매)`);
const PLAY_EXTRA = extra(`체험|(?<=일부)프로그램|${PLAY}`);
const JOINED_ENTRY = new RegExp(`(?<!무료 ?)${ENTRY}(?:료|비|권| ?(?:요금|비용|가격))? ?(?:${AND}|[,/])`);
const only = (...parts: string[]) => new RegExp(`^(?:${parts.join("|")})+$`);
const FREE_ONLY = only(FREE);
const FREE_WITH_SHOP = only(FREE, SHOP_EXTRA);
const FREE_WITH_PLAY = only(FREE, SHOP_EXTRA, PLAY_EXTRA);

/** 출처 요금 칸: 아는 말로만 무료라고 적혔으면 무료, 고르는 것의 요금만 더 있으면 입장 무료나 유료 체험. 나머지는 모두 유료(수집하지 않음) */
export function sourceFee(raw: string): FeeClass {
  const cleaned = clean(raw);
  const text = cleaned.replace(/[\s(),./·:※-]/g, "");
  // 기호를 빼면 '입장·체험비 5,000원'의 묶음이 풀려 보이므로 먼저 본다
  if (!text.includes("무료") || JOINED_ENTRY.test(cleaned)) return "유료";
  if (FREE_ONLY.test(text)) return "무료";
  if (FREE_WITH_SHOP.test(text)) return "입장 무료";
  return FREE_WITH_PLAY.test(text) ? "유료 체험" : "유료";
}

/** 요금 판정에 맞는 조건 딱지(card-copy.md) */
export const feeTags = (fee: FeeClass) =>
  fee === "유료 체험" ? [...PARTLY_PAID_TAGS] : fee === "입장 무료" ? [FREE_ENTRY] : [];

/** 출처 요금 글 때문에 거른다. 글에 '무료'가 있으면 나중에 볼 수 있게 제목과 함께 남긴다 */
export const rejectFee = (title: string, fee: string): Rejected => ({
  rejected: "유료",
  ...(fee.includes("무료") ? { unclearFee: `${title} | ${fee.slice(0, 100)}` } : {}),
});

// 고르는 것이라도 꼭 해야 하면 입장료와 같다. 체험은 무료일 수 있어 요금 칸에 유료인 것이 있을 때만 보고, 신청·예약이 필수인 것은 비용이 아니다
const MUST_BUY =
  /(?:구매|대여|탑승)(?:은|는|이|가)? ?\(?(?:필수|의무)|구매 ?시 ?무료(?! ?(?:증정|배송|포장|주차))|전원[^.]{0,10}(?:구매|대여|탑승)/;
const MUST_PLAY = /체험(?:(?!신청|예약|접수)[^.]){0,20}(?:필수|의무|필참)|전원[^.]{0,10}체험/;

/** 출처 요금 칸과 소개 글을 함께 본 판정. 소개 글에 입장료·참가비나 꼭 사야 하는 것이 있으면 유료, 체험비가 더 있으면 유료 체험 */
export function eventFee(feeText: string, description: string): FeeClass {
  const fee = sourceFee(feeText);
  const told = classifyFee(description.replace(/(?:신청|예약|접수|등록)(?:은|는|이|가)? ?필수/g, ""));
  if (told === "유료" || MUST_BUY.test(description) || (fee !== "무료" && MUST_PLAY.test(description))) return "유료";
  return fee === "입장 무료" && told === "유료 체험" ? told : fee;
}

// 원문은 메뉴·공통 안내문이 섞인 긴 글이라, 요금 말 가까이(다음 요금 말 앞, 최대 30자)에 금액·'유료'·'개인 부담'이 있을 때만 돈이 든다고 본다.
// '유료'는 요금 말에 바로 붙은 것만('비용별 … 유료 무료' 같은 검색 메뉴가 있다). '납부'·'별도'는 세지 않는다('시설이용료 납부는 … 규정에 준합니다'가
// 서울 예약의 모든 원문에 있다, 2026-12-23)
const CHOICE_FEE = `(?:${SHOP}|${PLAY})(?: ?(?:복장|부스|구매|탑승|이용|대여))* ?(?:요금|비용|가격|이용료)`;
const FEE_WORD = new RegExp(
  `${CHOICE_FEE}|입장권|입장료|입장|관람권|관람료|참가비|참여비|체험(?:권|비|료|부스| ?프로그램)?(?: ?(?:요금|비용|가격))?|교육비|수강료|이용료|티켓|재료비|재료 ?구입|실비|자부담|보증금|예약금|회비|요금|비용|가격|(?<!(?:[비료금권험]|비용|가격|부스|프로그램) ?[:：(]? ?)1인당?`,
  "g",
);
const PAID = new RegExp(
  `${AMOUNT}|^[은는이가]? ?[:：]? ?(?:일부 ?|각 ?|1인당? ?)?유료(?! ?(?:무료|회원|결제))|(?:개인|본인) ?부담|구매 ?필수|(?:성인|어른|대인|일반)[^,/]{0,4}유료(?! ?무료)`,
);
// '무료(만 6세 이하), 성인 5,000원'처럼 무료 뒤에 대상이 나뉘면 뒤의 금액은 요금이다
const SPLIT = /성인|어른|대인|일반|이상|현장|또는|무료 ?~/;
// 따로 적힌 고르는 것의 토막: '무료(어린이), 기념품 가격 별도 / 성인 5,000원'에서 ', 기념품 가격 별도 '
const CHOICE_PART = new RegExp(`[,/.] ?(?:일부 )?${CHOICE_FEE}(?![^(]*\\))(?:[^,/]|(?<=\\d),(?=\\d))*`, "g");
const AFTER_ENTRY = new RegExp(`(?:${JOINED}|${ENTRY_FEE} ?)$`);
const isShop = (m: RegExpMatchArray) => new RegExp(`^(?:${SHOP})`).test(m[0]);
/** 고르는 것의 요금 말: 먹거리·상품, 체험·놀이 */
const isOptional = (m: RegExpMatchArray) =>
  (isShop(m) || new RegExp(`^(?:체험|${PLAY})`).test(m[0])) && !AFTER_ENTRY.test(m.input?.slice(0, m.index) ?? "");

/** 원문 글: 돈이 든다는 말이 없으면 무료, 돈이 모두 고르는 것에 붙었으면 유료 체험(먹거리·상품뿐이면 무료), 나머지는 유료. 입장이 무료인지는 짐작하지 않는다 */
export function classifyFee(raw: string): FeeClass {
  const text = clean(raw);
  const words = [...text.matchAll(FEE_WORD)];
  const paid = words.filter((m, i) => {
    // 입장료 같은 말은 뒤의 고르는 것에서 끊지 않는다('입장료(체험 포함) 5,000원', '입장료 및 체험비 각 5,000원')
    const next = words.slice(i + 1).find((w) => isOptional(m) || !isOptional(w));
    const from = m.index + m[0].length;
    // 입장료 같은 말은 따로 적힌 먹거리·놀이 토막을 걷어 내고 본다
    const rest = text.slice(from, next?.index);
    const near = (isOptional(m) ? rest : rest.replace(CHOICE_PART, "")).slice(0, 30);
    const hit = PAID.exec(near);
    // '무료 입장'은 앞의 '무료'도 본다
    const before = (m[0] === "입장" ? text.slice(Math.max(0, m.index - 3), m.index) : "") + near.slice(0, hit?.index);
    // 따로 적힌 체험비의 대상('입장료 무료, 체험비 성인 5,000원')은 입장료의 대상이 아니다
    const target = (before + (hit?.[0] ?? "")).split(/[,/.] ?(?:일부 )?체험 ?(?:비|료|부스|프로그램)/)[0];
    return hit && (!/무료|없음/.test(before) || SPLIT.test(target));
  });
  if (paid.length === 0) return "무료";
  if (!paid.every(isOptional) || /필수|의무|전원/.test(text)) return "유료";
  return paid.every(isShop) ? "무료" : "유료 체험";
}

/** 글자·숫자만 남긴 글. 띄어쓰기·문장부호·HTML 문자가 달라도 같은 글로 본다 */
export const letters = (s: string) => plainText(s).replace(/[^\p{L}\p{N}]/gu, "");

/** 내용 칸이 비었거나 제목을 되풀이할 뿐이면 true(정보 부족) */
export function isThinContent(content: string | null | undefined, title: string) {
  const body = letters(content ?? "");
  return body === "" || body === letters(title);
}
