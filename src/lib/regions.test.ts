import { describe, expect, it } from "vitest";
import {
  buildSidoList,
  NATIONWIDE,
  parseRegion,
  pickRegion,
  placeName,
  type RegionRow,
  regionLabel,
  regionValue,
  widen,
  widenLabel,
} from "./regions";

const row = (sigungu_code: string, sido_name: string, sigungu_name: string): RegionRow => ({
  sido_code: sigungu_code.slice(0, 2),
  sido_name,
  sigungu_code,
  sigungu_name,
});
const sidos = buildSidoList([
  row("26350", "부산", "해운대구"),
  row("11440", "서울", "마포구"),
  row("11110", "서울", "종로구"),
  row("36110", "세종", "세종시"),
  row("11680", "서울", "강남구"),
]);

describe("지역 목록", () => {
  it("전국이 맨 앞, 시·도는 정한 순서, 시·군·구는 가나다순", () => {
    expect(sidos.map((s) => s.short)).toEqual(["전국", "서울", "부산", "세종"]);
    expect(sidos[1].sigungu.map((g) => g.name)).toEqual(["강남구", "마포구", "종로구"]);
  });
  it("세종은 시·군·구 없이 시·도 전체만", () => {
    expect(sidos.find((s) => s.short === "세종")?.sigungu).toEqual([]);
  });
});

describe("고른 지역 정하기", () => {
  it("주소 값을 읽는다", () => {
    expect(parseRegion("all", sidos)).toEqual(NATIONWIDE);
    expect(parseRegion("11", sidos)).toEqual({ sido: "11", sigungu: null });
    expect(parseRegion("11440", sidos)).toEqual({ sido: "11", sigungu: "11440" });
  });
  it("모르는 값·모양이 다른 값은 무시한다", () => {
    for (const v of ["", "99", "11999", "1144", "abc", "11440 ", null, undefined]) {
      expect(parseRegion(v, sidos)).toBeNull();
    }
  });
  it("주소 → 쿠키 → 전국 순", () => {
    expect(pickRegion("11110", "26", sidos)).toEqual({ sido: "11", sigungu: "11110" });
    expect(pickRegion(null, "26", sidos)).toEqual({ sido: "26", sigungu: null });
    expect(pickRegion("bad", "26350", sidos)).toEqual({ sido: "26", sigungu: "26350" });
    expect(pickRegion(null, null, sidos)).toEqual(NATIONWIDE);
  });
  it("주소에 넣는 값", () => {
    expect(regionValue({ sido: "11", sigungu: "11440" })).toBe("11440");
    expect(regionValue({ sido: "11", sigungu: null })).toBe("11");
    expect(regionValue(NATIONWIDE)).toBe("all");
  });
});

describe("지역 이름", () => {
  const mapo = { sido: "11", sigungu: "11440" };
  const seoul = { sido: "11", sigungu: null };
  it("지역 버튼: 휴대폰은 짧게, PC는 시·도와 함께", () => {
    expect(regionLabel(mapo, sidos, false)).toBe("마포구");
    expect(regionLabel(mapo, sidos, true)).toBe("서울 마포구");
    expect(regionLabel(seoul, sidos, false)).toBe("서울");
    expect(regionLabel(seoul, sidos, true)).toBe("서울 전체");
    expect(regionLabel(NATIONWIDE, sidos, true)).toBe("전국");
  });
  it("제목 지역 이름", () => {
    expect(placeName(mapo, sidos)).toBe("마포구");
    expect(placeName(seoul, sidos)).toBe("서울");
    expect(placeName(NATIONWIDE, sidos)).toBe("전국");
  });
  it("한 단계 넓히기: 구 → 시·도 전체 → 전국 → 없음", () => {
    expect(widen(mapo)).toEqual(seoul);
    expect(widen(seoul)).toEqual(NATIONWIDE);
    expect(widen(NATIONWIDE)).toBeNull();
    expect(widenLabel(seoul, sidos)).toBe("서울 전체 보기");
    expect(widenLabel(NATIONWIDE, sidos)).toBe("전국 보기");
  });
});
