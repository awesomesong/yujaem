// Codex 검토(2026-12-25, 4회째)에서 나온 글. 유료가 보이거나 무료가 숨겨지던 경우다. 규칙은 docs/tech/collection.md 3절
import { describe, expect, it } from "vitest";
import { eventFee, sourceFee } from "./free-rules";

const SOURCE = {
  "유료 체험": [
    "무료(관람차 탑승비용 1,000원)",
    "무료(범퍼카 이용료 3,000원)",
    "무료(일부 프로그램 유료 2,000원 ~ 7,000원)",
  ],
  유료: [
    // 누가 무료인지를 가르는 말
    "무료(한복 미착용자는 유료)",
    "무료(상품 구매자에 한해 무료)",
    "입장료 무료(일부만)",
    // 들어가는 표를 파는 것
    "사전등록 무료 / 당일권 판매 10,000원",
    // 주인 없는 금액은 앞 값의 것이 아니다
    "무료(주차 무료) / 일부 5,000원",
    // 2 주차는 주차장이 아니다
    "무료(2 주차 이용료 5,000원)",
  ],
} as const;

describe("검토에서 나온 출처 요금 글", () => {
  it.each(Object.entries(SOURCE).flatMap(([want, texts]) => texts.map((text) => [want, text] as const)))(
    "%s: %s",
    (want, text) => expect(sourceFee(text)).toBe(want),
  );
});

describe("검토에서 나온 소개 글", () => {
  it("신분증이 필수인 것은 돈이 아니다", () => {
    expect(eventFee("무료(체험비 별도)", "프로그램 참여 시 신분증 필수")).toBe("유료 체험");
    expect(eventFee("무료(체험비 별도)", "어린이 프로그램은 보호자 동반 필수")).toBe("유료");
  });

  it.each([
    ["입장료 무료(프로그램 참가비 5,000원)", "참가자 전원 프로그램 참여 필수"],
    ["무료(먹거리 유료)", "상품 구매 고객만 입장 가능"],
    ["무료(먹거리 유료)", "상품 구매자만 무료 입장 가능"],
  ])("꼭 해야 하면 유료: %s / %s", (fee, program) => expect(eventFee(fee, program)).toBe("유료"));

  it.each([
    ["무료(먹거리 유료)", "기념품 구매 시 무료 주차 1시간, 입장 무료"],
    ["무료(먹거리 유료)", "상품 구매자에게 우선 입장 혜택 제공"],
  ])("사면 주는 혜택은 입장 조건이 아니다: %s / %s", (fee, program) =>
    expect(eventFee(fee, program)).toBe("입장 무료"),
  );
});
