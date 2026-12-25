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
const ENTRY_FEE = `(?:${ENTRY}(?:료|비|권| ?(?:요금|비용|가격))|티켓|예약금|보증금|회비)`;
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

// ── 출처 요금 칸 ──
// 주최 측이 요금을 한 줄로 적은 글. 값(무료·유료·금액)을 찾고, 값마다 그 주인이 무엇인지 본다.
// 누구나 무료로 들어가고 유료인 것은 골라서 할 수 있을 때만 받는다. 판단할 수 없으면 거른다.
const VALUE = new RegExp(`(?<free>무료|(?<![\\d,])0 ?원)|(?<paid>유료|${AMOUNT}|별도|제외|발생|소요|결제)`, "g");
/** 들어가는 것 자체의 돈 */
const ENTRANCE =
  /입장|관람(?![객차])|(?<!상품|체험)권(?![가-힣])|티켓|좌석|회비|보증금|예약금|기부|재료비|재료 ?구입|실비|자부담|현장|예매/;
/** 무엇의 돈인지 적지 않은 말. 주인이 따로 없으면 입장료로 본다 */
const FEE_NOUN = /참가비|참여비|이용료|이용 ?요금|요금|비용|가격|수강료|교육비|1인당?/;
/** 사람·날짜에 따라 다르다는 말 */
const WHO =
  /어린이|유아|아동|청소년|학생|성인|어른|대인|소인|일반|경로|노인|어르신|장애인|유공자|군인|임산부|회원|주민|[시군구도]민|외지|타지|관외|관내|소지자|대상|\d+세|개월|이상|이하|미만|초과|본인|\d+일차|\d+주차|\d+회차|이후|이전|주말|평일|조건/;
/** 행사 안에서 골라서 하는 것. 새 말은 여기에만 더한다. 스케이트 대여·음료·특별전처럼 그것이 행사 자체일 수 있는 것은 넣지 않는다 */
const ACTIVITY = /체험|프로그램|숙박|미식|회전목마|놀이기구|관람차|바이킹|범퍼카|한복|의상|코스튬/;
/** 행사 안에서 사는 것. 이것만 유료면 '입장 무료' 딱지만 단다 */
const GOODS = /먹거리|푸드트럭|음식|식음료|주류|기념품|굿즈|판매|마켓|상품|부스/;
const CAR_RATE = new RegExp(
  String.raw`\d+분 ?당? ?(?:${AMOUNT}) ?\((?:주차(?:장|비|료| ?요금)?|(?:승용|소형|중형|대형|승합|화물|경)차[^)]{0,20})\)`,
  "g",
);
const CAR = /(?<!\d ?)주차|(?:대형|중형|소형) ?버스|승용차|승합차/;
/** 뜻을 바꾸지 않는 말 */
const FILLER =
  /전석|누구나|모두|전 ?프로그램|사전 ?(?:예약|신청|등록)|온라인|선착순|예약|신청|입니다|\d+\s?명|일부|부분별?|기타|약|최대|내외|이내|한정|상이|운영|있음|경우|관련|따라|까지|(?<![가-힣])[단등및](?![가-힣])|(?<=[가-힣])[은는이가의에당별각만등](?![가-힣])/g;
const LIST = /[/,·+&]| 및 |(?<=[가-힣])[와과] /;
const MUST = /구매 ?시|필수|의무|필참|전원/;
/** 행사에 오려면 예약해야 한다는 말은 돈이 아니다. '체험 신청 필수'처럼 다른 말에 붙은 것은 아니다 */
const RESERVATION = /(?<![가-힣] ?)(?:온라인 ?)?(?:사전 ?)?(?:예약|신청|접수|등록)(?:제)? ?필수/g;
/** '무료' 앞에 올 수 있는 말: 행사 전체를 가리키는 말뿐 */
const WHOLE_EVENT =
  /^(?:전석|누구나|모두|전 ?프로그램|선착순|온라인|사전|예약|신청|접수|등록|입장료?|관람료?|참가비|이용료?|전시|공연|행사|축제장?|[은는:：\s()[\],/※*·-])*$/;
/** '무료 입장', '무료 전시입니다'처럼 무료 바로 뒤에 붙는 말 */
const AFTER_FREE = /^(?:\s*(?:입장|관람|참가|이용|전시|공연|행사|축제))*(?:입니다)?/;

type Owner = "입장" | "모름" | "체험" | "판매" | "주차" | "없음";
const isChoice = (o: Owner) => o === "체험" || o === "판매" || o === "주차";
const strip = (text: string, ...words: RegExp[]) => words.reduce((t, re) => t.replace(new RegExp(re, "g"), " "), text);

/** 글 한 토막이 가리키는 주인. 여러 개를 나열했으면 가장 조심스러운 쪽을 따른다. charged: 바로 뒤에 값이 붙는 토막 */
function ownerOf(part: string, charged = true): Owner {
  const owners = part.split(LIST).map((whole): Owner => {
    // '(기념품 포함)'은 그 값에 묶인 것이지 그것의 값이 아니다
    if (ENTRANCE.test(whole) || whole.includes("포함")) return "입장";
    // 값 앞 괄호 안의 설명은 주인이 아니다: '일반(기념품 증정) 5,000원'의 주인은 '일반'. 괄호 안에 요금·사람 말이 있으면 입장료로 본다
    const inside = charged ? (whole.match(/\([^()]*\)/g) ?? []).join(" ") : "";
    if (FEE_NOUN.test(inside) || WHO.test(inside)) return "입장";
    const item = charged ? whole.replace(/\([^()]*\)/g, " ") : whole;
    // 사람을 가리키는 말이 있으면 그 사람에 따라 달라지는 값이다: '한복 미착용자는 유료', '구매자에 한해 무료'
    if (/[가-힣]{2}자(?:[은는이가의만를]|에게?|께)?(?![가-힣])/.test(item)) return "입장";
    // 값 없이 덧붙인 '일부만'은 무료의 범위를 줄이는 말이다
    if (!charged && /일부|부분/.test(item)) return "입장";
    const plain = strip(item, WHO, FILLER);
    // 요금 말은 앞말의 것이다('회전목마 탑승비용'). 뒤에 붙은 말('참가비(기념품 증정)')은 보지 않는다.
    // 앞말이 없거나 요금 말이 겹치면 입장료다('성인 참가비', '참가비 먹거리 비용')
    const fees = plain.match(new RegExp(FEE_NOUN, "g")) ?? [];
    if (charged && fees.length > 0) {
      const ahead = plain.slice(0, plain.search(FEE_NOUN));
      if (fees.length > 1 || !/[가-힣]{2}/.test(ahead) || /(?<!식음)[비료][\s:：(]*$/.test(ahead)) return "입장";
      return ACTIVITY.test(ahead) ? "체험" : GOODS.test(ahead) ? "판매" : CAR.test(ahead) ? "주차" : "모름";
    }
    if (ACTIVITY.test(item)) return "체험";
    if (GOODS.test(item)) return "판매";
    if (CAR.test(item)) return "주차";
    if (/[가-힣A-Za-z]|\d{3}/.test(strip(plain, FEE_NOUN))) return "모름";
    return FEE_NOUN.test(item) || WHO.test(item) ? "입장" : "없음";
  });
  return (["입장", "모름", "체험", "판매", "주차"] as const).find((o) => owners.includes(o)) ?? "없음";
}

/** 출처 요금 칸: 무료, 입장 무료(사는 것만 유료), 유료 체험(골라서 하는 것이 유료), 유료(수집하지 않음). 글의 모든 토막을 알 때만 받는다 */
export function sourceFee(raw: string): FeeClass {
  // 주차 요금은 주인(CAR)으로 가린다. 금액 뒤에 적은 것만 먼저 뺀다: '10분당 200원(승용차)'
  const cleaned = dropNoCost(raw.replace(/\s+/g, " ")).replace(CAR_RATE, " ");
  // 예약이 필수라는 말은 유료인 것이 나오기 전에 적힌 것만 행사 예약으로 본다
  const paidAt = [...cleaned.matchAll(VALUE)].find((v) => v.groups?.paid)?.index ?? cleaned.length;
  const text = (cleaned.slice(0, paidAt).replace(RESERVATION, " ") + cleaned.slice(paidAt)).trim();
  const [free, ...rest] = text.matchAll(VALUE);
  // 누구나 무료라고 시작해야 한다
  if (!free?.groups?.free || !WHOLE_EVENT.test(text.slice(0, free.index))) return "유료";
  let end = free.index + free[0].length;
  // '무료 아님', '무료부터', '무료~10,000원', '무료 또는 5천원'은 무료라는 말이 아니다
  if (/무료 ?(?:가 )?아님/.test(text) || /^ ?(?:부터|~|또는)/.test(text.slice(end)) || MUST.test(text)) return "유료";

  let last: Owner = "없음"; // 앞 값의 주인. '없음'은 행사 전체
  const paid = new Set<Owner>();
  for (const [i, value] of rest.entries()) {
    let subject = text.slice(end, value.index).replace(i === 0 ? AFTER_FREE : "", "");
    // 무료 바로 뒤의 괄호는 무료의 조건이다: '무료(65세 이상) 주차비 5,000원'
    const condition = i === 0 ? /^\s*\(([^()]*)\)/.exec(subject) : null;
    if (condition && ownerOf(condition[1], false) !== "없음") return "유료";
    subject = subject.slice(condition?.[0].length ?? 0);
    end = value.index + value[0].length;
    let owner = ownerOf(subject);
    if (owner === "없음") {
      const after = text.slice(end, rest[i + 1]?.index);
      // 골라서 하는 것의 값이 같은 토막에서 이어진다: '체험 유료 2,000원 ~ 7,000원', '유료(1천원~1만원)', '회전목마 1,000원 유료'. 행사 전체나 입장료의 값이 이어지면 유료다: '무료~10,000원'
      if (
        isChoice(last) &&
        !/[가-힣/),]/.test(strip(subject, FILLER)) &&
        (/원|[₩￦]/.test(value[0]) || !subject.trim())
      )
        owner = last;
      // 주인을 뒤에 적었다: '일부 유료 - 체험부스, 먹거리 등', '유료체험 부스 있음'
      else if (last === "없음" && /^(?: ?[-:：(]|[가-힣])/.test(after) && isChoice(ownerOf(after, false)))
        owner = ownerOf(after, false);
    }
    // 무엇이 유료인지 적지 않은 '일부 유료'는 골라서 하는 것으로 본다(2026-12-25 결정)
    const unnamed = owner === "없음" && last === "없음" && value[0] === "유료" && /일부|부분/.test(subject);
    if (unnamed && !/[가-힣]/.test(text.slice(end, rest[i + 1]?.index))) owner = "체험";
    // 행사 전체나 입장료가 조건 없이 무료라고 다시 적은 것은 받는다: '무료(입장료 0원)', '입장 무료 / 전석 무료'
    const freeEntry =
      (owner === "입장" || owner === "없음") &&
      value.groups?.free &&
      !/일부|부분/.test(subject) &&
      !/[가-힣]/.test(strip(subject, /(?:입장|관람|참가|이용)[료비권]?/, FEE_NOUN, FILLER));
    if (!isChoice(owner) && !freeEntry) return "유료";
    if (!value.groups?.free) paid.add(owner);
    last = owner;
  }
  // 값 뒤에 남은 말도 아는 말이어야 한다: '무료(65세 이상)', '무료(상품 1만원 이상 구매 고객)'
  const tail = ownerOf(text.slice(end).replace(rest.length ? "" : AFTER_FREE, ""), false);
  if (tail === "입장" || tail === "모름" || (tail !== "없음" && rest.length === 0)) return "유료";
  return paid.has("체험") ? "유료 체험" : paid.has("판매") ? "입장 무료" : "무료";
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
  /(?:구매|대여|탑승|주문)(?:은|는|이|가)? ?\(?(?:필수|의무)|구매 ?시 ?무료(?! ?(?:증정|배송|포장|주차))|구매(?: ?시|자| ?고객)(?:에 ?한해|에만|만)[^.]{0,6}입장|구매 ?시 ?입장|전원[^.]{0,10}(?:구매|대여|탑승|주문)/;
// 신청·예약이 필수이거나 신분증이 필수인 것은 돈이 아니다: '프로그램 참여 시 신분증 필수'
const MUST_PLAY =
  /(?:체험|프로그램)(?:(?!신청|예약|접수|신분증)[^.]){0,20}(?:필수|의무|필참)|전원[^.]{0,10}(?:체험|프로그램)/;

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
