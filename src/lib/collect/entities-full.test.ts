import { describe, expect, it } from "vitest";
import { hasBrokenText } from "./alert";
import { decodeEntities, plainText } from "./text";

describe("HTML 표준 문자표 전체로 풀기", () => {
  it("우리가 따로 적지 않은 표준 이름도 푼다", () => {
    // culture-info 원본 그대로(2026-12-14 슬랙 알림)
    const title = decodeEntities("STUDIO 50: CARR&Eacute; DE NATURE #2 시민참여전시 <바닷속 컬러 스펙트럼>");
    expect(title).toBe("STUDIO 50: CARRÉ DE NATURE #2 시민참여전시 <바닷속 컬러 스펙트럼>");
    expect(hasBrokenText(title)).toBe(false);
  });

  it("대소문자가 다른 이름은 다른 글자로 푼다", () => {
    expect(decodeEntities("&Eacute;&eacute; &Uuml;&uuml;")).toBe("Éé Üü");
  });

  it("본문 글에서도 표준 이름을 푼다", () => {
    expect(plainText("<p>caf&eacute; &zwnj;&rarr; 2&frac12;</p>")).toBe("café ‌→ 2½");
  });

  it("표준에 없는 이름은 그대로 두어 깨진 글자 알림으로 잡는다", () => {
    const t = decodeEntities("겨울 &foobar; 음악회");
    expect(t).toBe("겨울 &foobar; 음악회");
    expect(hasBrokenText(t)).toBe(true);
  });

  it("세미콜론 없는 글자는 건드리지 않는다", () => {
    expect(decodeEntities("A&Eacute B&copy")).toBe("A&Eacute B&copy");
  });
});
