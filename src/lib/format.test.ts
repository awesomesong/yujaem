import { describe, expect, it } from "vitest";
import { coverTitle, coverTitleSize, dateLine, ddayLabel, endLine, todayInSeoul } from "./format";

// 규칙: docs/design/guides/card-copy.md, DESIGN.md FeedCard·FeedCardTextCover·DetailActionBar
describe("dateLine", () => {
  it("기간은 연도까지 점으로, 두 자리 월·일", () => {
    expect(dateLine({ startsOn: "2026-12-03", endsOn: "2026-12-28" })).toBe("2026.12.03 ~ 2026.12.28");
  });
  it("하루 행사는 날짜 하나", () => {
    expect(dateLine({ startsOn: "2026-12-13", endsOn: "2026-12-13" })).toBe("2026.12.13");
  });
  it("하루 행사에 시간이 있으면 날짜 뒤에 시간", () => {
    expect(
      dateLine({
        startsOn: "2026-12-13",
        endsOn: "2026-12-13",
        startsAt: "08:00",
      }),
    ).toBe("2026.12.13 오전 8시");
    expect(
      dateLine({
        startsOn: "2026-12-13",
        endsOn: "2026-12-13",
        startsAt: "14:30",
      }),
    ).toBe("2026.12.13 오후 2시 30분");
    expect(
      dateLine({
        startsOn: "2026-12-13",
        endsOn: "2026-12-13",
        startsAt: "12:00",
      }),
    ).toBe("2026.12.13 오후 12시");
  });
  it("끝나는 날이 없으면 상시", () => {
    expect(dateLine({ startsOn: "2026-01-01", endsOn: null })).toBe("상시");
  });
});

describe("endLine", () => {
  it("끝나는 날 + 까지", () => {
    expect(endLine("2026-12-28")).toBe("2026.12.28까지");
  });
  it("끝나는 날이 없으면 상시", () => {
    expect(endLine(null)).toBe("상시");
  });
});

describe("ddayLabel", () => {
  const today = "2026-12-07";
  it("오늘 끝나면 D-day", () => {
    expect(ddayLabel("2026-12-07", today)).toBe("D-day");
  });
  it("7일 안에 끝나면 D-숫자", () => {
    expect(ddayLabel("2026-12-08", today)).toBe("D-1");
    expect(ddayLabel("2026-12-14", today)).toBe("D-7");
  });
  it("8일 이상 남았거나 끝났거나 상시면 없음", () => {
    expect(ddayLabel("2026-12-15", today)).toBeNull();
    expect(ddayLabel("2026-12-06", today)).toBeNull();
    expect(ddayLabel(null, today)).toBeNull();
  });
  it("달이 바뀌어도 날 수로 센다", () => {
    expect(ddayLabel("2027-01-02", "2026-12-30")).toBe("D-3");
  });
});

describe("todayInSeoul", () => {
  it("한국 시간 날짜", () => {
    // UTC 12월 7일 15시 = 한국 12월 8일 0시
    expect(todayInSeoul(new Date("2026-12-07T15:00:00Z"))).toBe("2026-12-08");
    expect(todayInSeoul(new Date("2026-12-07T14:59:00Z"))).toBe("2026-12-07");
  });
});

describe("coverTitleSize", () => {
  it("공백 뺀 12자까지 폭의 10.5%", () => {
    expect(coverTitleSize("겨울 골목 사진전")).toBe("10.5cqw");
    expect(coverTitleSize("가나다라마바사아자차카타")).toBe("10.5cqw");
  });
  it("22자까지 9%", () => {
    expect(coverTitleSize("가나다라마바사아자차카타파")).toBe("9cqw");
    expect(coverTitleSize("(초급)세상에서 가장 쉬운 해금 교실")).toBe("9cqw");
  });
  it("그 이상 7.7%", () => {
    expect(coverTitleSize("명사초청 특별 강연 - 사람과 도시를 바꾸는 생각 (레드로드)")).toBe("7.7cqw");
  });
});

describe("coverTitle", () => {
  it("40자(공백 포함)까지는 그대로", () => {
    const forty = "명사초청 특별 강연 - 사람과 도시를 바꾸는 생각 (레드로드예술실험센터)";
    expect(coverTitle(forty)).toBe(forty);
  });
  it("40자를 넘으면 39자 + …, 끝 공백은 지운다", () => {
    expect(coverTitle("명사초청 특별 강연 - 사람과 도시를 바꾸는 생각 (레드로드예술실험센터 2층)")).toBe(
      "명사초청 특별 강연 - 사람과 도시를 바꾸는 생각 (레드로드예술실험센터…",
    );
    expect(coverTitle(`${"가".repeat(38)} 나다`)).toBe(`${"가".repeat(38)}…`);
  });
});
