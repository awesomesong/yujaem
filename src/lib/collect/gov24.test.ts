// 조각 12 정부24: 구직자가 직접 신청하는 20~39세 취업 지원만 남는지, 기간·지역을 사실대로 읽는지(collection.md 3절)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { visibleRegionFilter } from "../feed";
import { dateLine, endLine } from "../format";
import { sidoCodeOf } from "./region-resolve";
import { collect } from "./run";
import { type Gov24Row, gov24Period, gov24Source, normalizeGov24 } from "./sources/gov24";
import { gov24FakeRows, gov24FakeSource, gov24NationwideFakeRow } from "./sources/gov24.fake";
import { memoryStore } from "./store-memory";
import { isRejected, type NormalizeContext, type RegionLookup } from "./types";

const TODAY = "2026-12-16";
const region: RegionLookup = (sido, gu) => {
  const table: Record<string, string> = { "서울/마포구": "11440", "대전/유성구": "30200", "대전/서구": "30170" };
  const code = table[`${sido}/${gu.trim()}`];
  return code ? { sidoCode: code.slice(0, 2), sigunguCode: code } : null;
};
const ctx: NormalizeContext = { today: TODAY, region };

const base = gov24FakeRows(TODAY)[0];
const pick = (over: Partial<Gov24Row>) => normalizeGov24({ ...base, ...over }, ctx);
const ok = (over: Partial<Gov24Row> = {}) => {
  const r = pick(over);
  if (isRejected(r)) throw new Error(`걸러짐: ${r.rejected}`);
  return r;
};

describe("누가 받는 사업인가", () => {
  it.each([
    "청년 창업 지원금",
    "소상공인 취업 교육",
    "청년 재직자 자격증 응시료",
    "청년농업인 취업 정착 지원",
    "중장년 취업 상담",
    "장애인 취업 지원",
    "학교 밖 청소년 취업 지원",
    "한부모가족 세대주 직업훈련비 지원",
    "외국 국적 동포(H-2) 취업 교육",
    "공공근로 취업 지원",
    "유휴간호사 등 교육 및 취업 연계 서비스 제공",
    "군무원 채용시험 응시수수료 면제",
    "직업능력개발수당",
    "청년 단기숙소 지원",
  ])("'%s'는 대상 아님", (name) => {
    expect(pick({ 서비스명: name })).toEqual({ rejected: "대상 아님" });
  });

  it("기업만 받는 사업은 거르고, 개인도 받으면 남긴다", () => {
    expect(pick({ 사용자구분: "소상공인||법인/시설/단체" })).toEqual({ rejected: "대상 아님" });
    expect(ok({ 사용자구분: "개인||법인/시설/단체" }).category).toBe("job");
  });

  it("구직자 표시가 없거나 취업 말이 없으면 대상 아님", () => {
    expect(pick({ JA0327: null })).toEqual({ rejected: "대상 아님" });
    expect(pick({ 서비스명: "청년 문화비", 서비스목적요약: "문화 생활을 돕습니다" })).toEqual({
      rejected: "대상 아님",
    });
  });

  it.each([
    [0, 19, false],
    [0, 20, true],
    [39, 99, true],
    [40, 99, false],
    [null, null, true],
  ])("나이 %s~%s세 → 남기는가 %s", (from, to, kept) => {
    expect(isRejected(pick({ JA0110: from, JA0111: to }))).toBe(!kept);
  });

  it("대출과 본인 부담금이 생길 수 있는 사업은 싣지 않는다", () => {
    expect(pick({ 지원유형: "현금(융자)" })).toEqual({ rejected: "유료" });
    expect(pick({ 서비스명: "국민내일배움카드 직업훈련" })).toEqual({ rejected: "유료" });
    expect(pick({ 지원내용: "훈련비의 10%는 자부담" })).toEqual({ rejected: "재료비" });
  });

  it("실비를 주는 사업은 비용이 드는 사업이 아니다", () => {
    expect(ok({ 지원내용: "아래 시험의 응시료 실비(1인당 10만원 한도)" }).category).toBe("job");
    expect(pick({ 지원내용: "교육 무료, 재료 실비 부담" })).toEqual({ rejected: "재료비" });
  });
});

describe("신청 기한 글 읽기", () => {
  const range = (startsOn: string | null, endsOn: string) => ({ kind: "date", startsOn, endsOn });
  it.each([
    ["상시신청", { kind: "always" }],
    ["연중 상시 신청(예산 소진 시 조기 마감될 수 있음)", { kind: "always" }],
    ["연중신청가능", { kind: "always" }],
    ["2026.01.01~2026.12.31", range("2026-01-01", "2026-12-31")],
    ["2026. 1. 27. ~ 2026. 12. 31. / 공고문 확인 필수", range("2026-01-27", "2026-12-31")],
    ["2026년 3월 2일부터 12월 20일까지", range("2026-03-02", "2026-12-20")],
    ["2026.12.1~12.20", range("2026-12-01", "2026-12-20")],
    ["20261201~20261231", range("2026-12-01", "2026-12-31")],
    ["2025/1/10~2025/12/12(또는 예산 소진 시까지)", { kind: "ended" }],
    ["2025년 상반기", { kind: "ended" }],
    ["2026. 2. ~ 2026. 11.(예산 소진시 조기 마감)", { kind: "ended" }],
    ["2026.4.~ 9. 매월 1~10일 신청 ※ 26년 선착순 마감완료", { kind: "ended" }],
    ["2026. 2. ~ 2026. 12.(예산 소진시 조기 마감)", { kind: "unclear" }],
    ["2026년 2월 ~ 예산 소진 시까지", { kind: "unclear" }],
    ["예산 소진시까지", { kind: "unclear" }],
    ["매월 20일까지(예산소진시 조기 마감) ", { kind: "unclear" }],
    ["접수기관 별 상이", { kind: "unclear" }],
    ["2026.02.30까지", { kind: "unclear" }],
    ["", { kind: "unclear" }],
    [null, { kind: "unclear" }],
  ])("%s", (text, expected) => {
    expect(gov24Period(text, TODAY)).toEqual(expected);
  });

  it("마감 날은 그날까지 보이고 다음 날 빠진다", () => {
    expect(ok({ 신청기한: "2026.12.1~2026.12.16" }).endsOn).toBe("2026-12-16");
    expect(pick({ 신청기한: "2026.12.1~2026.12.15" })).toEqual({ rejected: "끝남" });
  });

  it("날짜·상시·기간은 원문 확인 셋 중 하나로 보인다", () => {
    const line = { startsOn: "2026-12-01", endsOn: null };
    expect(dateLine({ ...line, periodUnclear: true })).toBe("기간은 원문 확인");
    expect(endLine(null, true)).toBe("기간은 원문 확인");
    expect(dateLine(line)).toBe("상시");
    expect(endLine(null)).toBe("상시");
    expect(ok({ 신청기한: "예산 소진시까지" })).toMatchObject({ periodUnclear: true, endsOn: null });
    expect(ok({ 신청기한: "상시신청" })).toMatchObject({ periodUnclear: false, endsOn: null });
  });
});

describe("어디 사업인가", () => {
  it("시·군·구 사업은 그 시·군·구", () => {
    const item = ok({ 소관기관유형: "시군구", 소관기관명: "서울특별시 마포구" });
    expect(item).toMatchObject({ sidoCode: "11", sigunguCode: "11440", placeName: null, isNationwide: false });
  });
  it("시·도 사업은 시·도만, 장소 줄은 짧은 이름", () => {
    const item = ok({ 소관기관유형: "광역시도", 소관기관명: "서울특별시" });
    expect(item).toMatchObject({ sidoCode: "11", sigunguCode: null, placeName: "서울", isNationwide: false });
  });
  it("중앙행정기관·공공기관은 전국", () => {
    const item = ok({ 소관기관유형: "중앙행정기관", 소관기관명: "고용노동부" });
    expect(item).toMatchObject({ sidoCode: null, sigunguCode: null, placeName: "전국", isNationwide: true });
  });
  it("지역 재단은 이름 속 시·도, 모르는 기관은 짐작하지 않고 거른다", () => {
    const type = "지방출자_출연기관";
    expect(ok({ 소관기관유형: type, 소관기관명: "재단법인충남경제진흥원" })).toMatchObject({ sidoCode: "44" });
    expect(ok({ 소관기관유형: type, 소관기관명: "(재)대전일자리경제진흥원" })).toMatchObject({ sidoCode: "30" });
    expect(pick({ 소관기관유형: type, 소관기관명: "가나다재단" })).toEqual({ rejected: "지역 모름" });
    expect(pick({ 소관기관유형: "시군구", 소관기관명: "서울특별시 없는구" })).toEqual({ rejected: "지역 모름" });
  });
  it("시·도 코드는 DB regions 표와 같다", () => {
    const sql = readFileSync("supabase/migrations/20261208000000_regions_nationwide.sql", "utf8");
    const pairs = new Map([...sql.matchAll(/'\d{5}', '(\d{2})', '([^']+)'/g)].map((m) => [m[2], m[1]]));
    expect(pairs.size).toBeGreaterThan(10);
    for (const [name, code] of pairs) expect(sidoCodeOf(name)).toBe(code);
  });
  it("구를 고르면 그 구 + 그 시·도 전체 + 전국 사업", () => {
    expect(visibleRegionFilter({ sido: "11", sigungu: "11440" })).toBe(
      "sigungu_code.eq.11440,is_online.is.true,holding_sigungu_codes.cs.{11440},is_nationwide.is.true,and(sido_code.eq.11,sigungu_code.is.null)",
    );
    expect(visibleRegionFilter({ sido: "11", sigungu: null })).toBe(
      "sido_code.eq.11,is_online.is.true,holding_sido_codes.cs.{11},is_nationwide.is.true",
    );
    expect(visibleRegionFilter({ sido: "all", sigungu: null })).toBeNull();
  });
});

describe("저장할 모양", () => {
  it("정부24 이름·링크·등록일을 쓰고 지원 대상 글은 옮기지 않는다", () => {
    expect(ok({ 등록일시: "20250922094350" })).toMatchObject({
      originalSite: "정부24",
      listedOn: "2025-09-22",
      conditions: ["신청 필요"],
      imageUrl: null,
      targetText: null,
    });
  });
  it("링크가 주소가 아니면 거르고, 모양이 다르면 응답 모양", () => {
    expect(pick({ 상세조회URL: "" })).toEqual({ rejected: "링크 없음" });
    expect(pick({ 상세조회URL: "javascript:alert(1)" })).toEqual({ rejected: "링크 없음" });
    expect(normalizeGov24({ 서비스ID: 1 }, ctx)).toEqual({ rejected: "응답 모양" });
    expect(normalizeGov24(null, ctx)).toEqual({ rejected: "응답 모양" });
  });
});

describe("수집 한 번", () => {
  const run = async (rows?: unknown[]) => {
    const memory = memoryStore();
    const go = (r = rows) =>
      collect(gov24FakeSource(r ?? gov24FakeRows(TODAY)), memory.store, {
        region,
        now: () => new Date(`${TODAY}T03:00:00Z`),
      });
    return { ...memory, go };
  };
  it("기업·창업·농업인 대상과 마감된 사업이 보이지 않는다", async () => {
    const { go, items } = await run([...gov24FakeRows(TODAY), gov24NationwideFakeRow(TODAY)]);
    await go();
    const titles = [...items.values()].map((i) => i.title);
    expect(titles).toContain("가짜 유성 면접정장 대여");
    expect(titles).toContain("가짜 전국 청년 취업 상담");
    for (const bad of ["창업", "기업", "농업", "마감"]) expect(titles.join()).not.toContain(bad);
  });

  it("두 API를 쪽마다 받아 서비스ID로 잇고, 조회수만 바뀌면 고치지 않는다", async () => {
    const calls: string[] = [];
    const list = (n: number) => ({ ...base, 서비스ID: `S${n}`, 조회수: calls.length });
    const get = async (url: string) => {
      calls.push(url);
      const page = Number(new URL(url).searchParams.get("page"));
      const ids = page === 1 ? [1, 2] : [3];
      const data = url.includes("serviceList")
        ? ids.map(list)
        : ids.map((n) => ({ 서비스ID: `S${n}`, JA0110: 19, JA0111: 39, JA0327: "Y" }));
      return { page, perPage: 2, totalCount: 3, currentCount: data.length, data };
    };
    const memory = memoryStore();
    const opts = { region, now: () => new Date(`${TODAY}T03:00:00Z`) };
    const source = gov24Source("키%3D", get, 2);
    const first = await collect(source, memory.store, opts);
    expect(first).toMatchObject({ error: null, received: 3, inserted: 3 });
    expect(calls).toHaveLength(4);
    const second = await collect(source, memory.store, opts);
    expect(second).toMatchObject({ error: null, inserted: 0, updated: 0 });
  });

  it("쪽 모양이 다르거나 조건을 덜 받으면 실행을 실패로 남긴다", async () => {
    const opts = { region, now: () => new Date(`${TODAY}T03:00:00Z`) };
    const broken = gov24Source("k", async () => ({ code: -401, msg: "등록되지 않은 인증키" }));
    expect((await collect(broken, memoryStore().store, opts)).error).not.toBeNull();
    const empty = gov24Source("k", async (url) =>
      url.includes("serviceList") ? { totalCount: 1, data: [base] } : { totalCount: 0, data: [] },
    );
    expect((await collect(empty, memoryStore().store, opts)).error).toMatch(/supportConditions/);
  });
});
