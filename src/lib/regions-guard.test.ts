// regionFilter(feed.ts)는 지역 코드를 검사하지 않고 PostgREST or= 조건에 그대로 넣는다.
// 화면에서 들어오는 값은 모두 parseRegion을 지나므로, 여기서 parseRegion이 숫자 코드만 통과시키는지 고정한다.
import { describe, expect, it } from "vitest";
import { buildSidoList, NATIONWIDE, parseRegion, pickRegion, type RegionRow } from "./regions";

const row = (sigungu_code: string, sido_name: string, sigungu_name: string): RegionRow => ({
  sido_code: sigungu_code.slice(0, 2),
  sido_name,
  sigungu_code,
  sigungu_name,
});
const sidos = buildSidoList([
  row("11440", "서울", "마포구"),
  row("26350", "부산", "해운대구"),
  row("36110", "세종", "세종시"),
]);

const injected = [
  "11,is_online.is.false",
  "1),or(x.eq.1",
  "11)",
  "(11",
  "11.",
  ".11",
  "11,",
  ",11",
  "11440,11",
  "all,11",
  "11.is.null",
];
const malformed = [
  "",
  " ",
  "1",
  "111",
  "1144",
  "114400",
  " 11",
  "11 ",
  "11\n",
  "\n11",
  "１１", // 전각 숫자
  "+11",
  "-11",
  "1e1",
  "0x11",
  "ALL",
  "All",
  " all",
];
const unknown = ["00", "99", "12", "11999", "26440", "36110", "41110"];

describe("parseRegion이 막는 값", () => {
  it.each(injected)("쉼표·괄호·점이 든 값 %j → null", (v) => {
    expect(parseRegion(v, sidos)).toBeNull();
  });
  it.each(malformed)("자릿수·모양이 틀린 값 %j → null", (v) => {
    expect(parseRegion(v, sidos)).toBeNull();
  });
  it.each(unknown)("목록에 없는 코드 %j → null", (v) => {
    expect(parseRegion(v, sidos)).toBeNull();
  });
  it("주소·쿠키가 모두 막히면 전국", () => {
    expect(pickRegion("11,is_online.is.false", "1),or(x.eq.1", sidos)).toEqual(NATIONWIDE);
  });
});

describe("parseRegion이 돌려주는 지역", () => {
  it("전국이 아니면 시·도는 숫자 2자리, 시·군·구는 그 시·도로 시작하는 숫자 5자리", () => {
    for (const v of ["all", "11", "26", "36", "11440", "26350", ...injected, ...malformed, ...unknown]) {
      const r = parseRegion(v, sidos);
      if (!r || r === NATIONWIDE) continue;
      expect(r.sido).toMatch(/^\d{2}$/);
      if (r.sigungu !== null) {
        expect(r.sigungu).toMatch(/^\d{5}$/);
        expect(r.sigungu.slice(0, 2)).toBe(r.sido);
      }
    }
  });
});
