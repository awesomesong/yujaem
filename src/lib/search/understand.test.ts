import { describe, expect, it } from "vitest";
import { NATIONWIDE, type Sido } from "../regions";
import { understand } from "./understand";

const SIDOS: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  {
    code: "11",
    short: "서울",
    sigungu: [
      { code: "11140", name: "중구" },
      { code: "11440", name: "마포구" },
      { code: "11500", name: "강서구" },
    ],
  },
  {
    code: "26",
    short: "부산",
    sigungu: [
      { code: "26110", name: "중구" },
      { code: "26440", name: "강서구" },
      { code: "26350", name: "해운대구" },
    ],
  },
];
const MAPO = { sido: "11", sigungu: "11440" };
const u = (q: string, current = NATIONWIDE) => understand(q, SIDOS, current);

describe("지역·분야 이름 알아듣기", () => {
  it("'서울 전시'는 AI 없이 서울·전시 조건, 찾을 말 없음", () => {
    expect(u("서울 전시")).toEqual({
      categories: ["exhibition"],
      regions: [{ sido: "11", sigungu: null }],
      words: [],
      unresolved: { region: false, words: [] },
      hasDate: false,
      sentence: false,
    });
  });
  it("'마포 독서모임'은 마포구 + 찾을 말 독서모임(구 없이 쓴 이름)", () => {
    const r = u("마포 독서모임");
    expect(r.regions).toEqual([MAPO]);
    expect(r.words).toEqual(["독서모임"]);
    expect(r.sentence).toBe(false);
  });
  it("조사를 떼고 본다('서울에서 공연을')", () => {
    const r = u("서울에서 공연을");
    expect(r.regions).toEqual([{ sido: "11", sigungu: null }]);
    expect(r.categories).toEqual(["exhibition"]);
  });
  it("낱말 전체가 같을 때만('책방'은 책 분야가 아님)", () => {
    const r = u("책방");
    expect(r.categories).toEqual([]);
    expect(r.words).toEqual(["책방"]);
  });
  it("분야 이름이 둘이면 두 분야 중 어느 하나('취업 교육', ADR 0012)", () => {
    const r = u("취업 교육");
    expect(r.categories).toEqual(["job", "education"]);
    expect(r.words).toEqual([]);
  });
  it("같은 분야 이름이 둘이면 그 분야('전시·공연')", () => {
    expect(u("전시·공연").categories).toEqual(["exhibition"]);
  });
});

describe("겹치는 지역 이름", () => {
  it("'중구'는 지금 고른 시·도 안의 것", () => {
    expect(u("중구 전시", MAPO).regions).toEqual([{ sido: "11", sigungu: "11140" }]);
    expect(u("중구 전시", { sido: "26", sigungu: null }).regions).toEqual([{ sido: "26", sigungu: "26110" }]);
  });
  it("고른 시·도에 없으면 지역으로 바꾸지 않고 낱말로", () => {
    const r = u("중구 전시");
    expect(r.regions).toEqual([]);
    expect(r.words).toEqual(["중구"]);
  });
  it("검색어의 시·도가 지금 고른 지역보다 앞선다('부산 강서구')", () => {
    expect(u("부산 강서구", MAPO).regions).toEqual([{ sido: "26", sigungu: "26440" }]);
  });
  it("검색어에 시·도만 있으면 그 시·도 전체(지금 고른 시·군·구를 섞지 않음)", () => {
    expect(u("부산 전시", MAPO).regions).toEqual([{ sido: "26", sigungu: null }]);
  });
  it("서로 다른 시·도가 둘이면 두 지역 중 어느 하나(ADR 0012)", () => {
    expect(u("서울 부산").regions).toEqual([
      { sido: "11", sigungu: null },
      { sido: "26", sigungu: null },
    ]);
  });
});

describe("날짜 말과 문장 판정", () => {
  it("두 낱말이라도 날짜 말이 있으면 문장('내일 전시')", () => {
    const r = u("내일 전시");
    expect(r.hasDate).toBe(true);
    expect(r.sentence).toBe(true);
    expect(r.words).toEqual([]);
  });
  it("붙여 쓴 날짜 말도 찾는다('이번주말', '12월25일', '1/12')", () => {
    expect(u("이번주말 공연").hasDate).toBe(true);
    expect(u("12월25일 서울").hasDate).toBe(true);
    expect(u("1/12 서울 전시").hasDate).toBe(true);
  });
  it("날짜 말 없이 남은 낱말이 3개 이상이면 문장", () => {
    expect(u("홍대 근처에서 혼자 갈 만한 전시").sentence).toBe(true);
  });
  it("꾸밈말과 '무료'는 찾을 말에서 뺀다", () => {
    expect(u("이번 주말 홍대 근처에서 혼자 갈 만한 전시").words).toEqual(["홍대"]);
    expect(u("무료 전시").words).toEqual([]);
  });
});
