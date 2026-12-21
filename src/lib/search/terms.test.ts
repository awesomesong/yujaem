import { describe, expect, it } from "vitest";
import { particleForms, splitWords, toTerms } from "./terms";

describe("검색어 낱말 나누기", () => {
  it("띄어쓰기·문장부호로 나누고 전각 문자를 맞춘다", () => {
    expect(splitWords("  홍대,  전시! ")).toEqual(["홍대", "전시"]);
    expect(splitWords("ＡＢＣ 갤러리")).toEqual(["ABC", "갤러리"]);
  });
  it("문장부호만 있으면 낱말이 없다", () => {
    expect(splitWords("(),*")).toEqual([]);
  });
  it("나누기는 개수를 자르지 않고, 검색 함수에 넘길 때 8개까지", () => {
    const words = splitWords("가나 다라 마바 사아 자차 카타 파하 거너 더러 머버");
    expect(words).toHaveLength(10);
    expect(toTerms(words)).toHaveLength(8);
  });
});

describe("조사 떼기", () => {
  it("조사가 붙은 낱말은 뗀 꼴과 함께 찾는다", () => {
    expect(particleForms("전시회를")).toBe("전시회를|전시회");
    expect(particleForms("도서관에서")).toBe("도서관에서|도서관");
  });
  it("떼고 남는 말이 2자보다 짧으면 떼지 않는다", () => {
    expect(particleForms("책을")).toBe("책을");
    expect(particleForms("전시")).toBe("전시");
  });
  it("조사와 같은 글자로 끝나는 말도 원형이 남아 빠지지 않는다", () => {
    expect(particleForms("독서모임의")).toBe("독서모임의|독서모임");
    expect(toTerms(["홍대", "공연을"])).toEqual(["홍대", "공연을|공연"]);
  });
});
