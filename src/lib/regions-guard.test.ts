// regionFilter(feed.ts)는 지역 코드를 검사하지 않고 PostgREST or= 조건에 그대로 넣는다.
// 화면에서 들어오는 값은 모두 parseRegion을 지나므로, 여기서 parseRegion이 숫자 코드만 통과시키는지 고정한다.
import { describe, expect, it } from "vitest";
import { buildSidoList, NATIONWIDE, parseRegion, pickRegion, type RegionRow, type Sido } from "./regions";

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

// 목록 대조가 대신 막지 못하게, 막아야 할 값을 일부러 목록에 넣는다. 그래도 null이면 형식 검사가 막은 것이다.
// buildSidoList는 코드 앞뒤 공백을 지우므로 목록을 직접 만든다
const notDigits = ["A1234", "1234A", "11A40", "1A", "1,", "11,40", "11)40", "11.40", "11１４０", "11١٤٠"];
const poisoned: Sido[] = [];
for (const v of [...injected, ...malformed, ...notDigits]) {
  if (!v) continue;
  const code = v.slice(0, 2);
  let sido = poisoned.find((s) => s.code === code);
  if (!sido) {
    sido = { code, short: code, sigungu: [] };
    poisoned.push(sido);
  }
  sido.sigungu.push({ code: v, name: v });
}

describe("목록에 들어 있어도 형식이 틀리면 막는다", () => {
  it.each([...injected, ...malformed, ...notDigits])("%j → null", (v) => {
    expect(parseRegion(v, poisoned)).toBeNull();
  });
});

describe("parseRegion이 돌려주는 지역", () => {
  it.each([
    ["all", NATIONWIDE],
    ["11", { sido: "11", sigungu: null }],
    ["26", { sido: "26", sigungu: null }],
    ["36", { sido: "36", sigungu: null }],
    ["11440", { sido: "11", sigungu: "11440" }],
    ["26350", { sido: "26", sigungu: "26350" }],
  ])("정상 값 %j → %j", (v, expected) => {
    expect(parseRegion(v, sidos)).toEqual(expected);
  });
});
