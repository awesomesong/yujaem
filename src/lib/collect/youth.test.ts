// 조각 12 온통청년: 구직자가 직접 신청하는 것만 남는지, 신청 기간·지역을 사실대로 읽는지(collection.md 3절)
import { describe, expect, it } from "vitest";
import { collect } from "./run";
import { normalizeYouth, type YouthRow, youthSource } from "./sources/youth";
import { youthFakeRows, youthFakeSource, youthNationwideFakeRow } from "./sources/youth.fake";
import { memoryStore } from "./store-memory";
import { isRejected, type NormalizeContext } from "./types";

const TODAY = "2026-12-16";
// 시·도마다 다섯 곳씩 있는 작은 지역 표
const SIDO = ["11", "12", "26", "27", "28", "30", "31", "36", "41", "43", "44", "47", "48", "50", "51", "52"];
const GWANGJU = ["12210", "12240", "12270", "12300", "12330"];
const codes = new Set([...SIDO.flatMap((s) => [1, 2, 3, 4, 5].map((n) => `${s}${n}10`)), "47110", ...GWANGJU]);
const byCode = (code: string) => (codes.has(code) ? { sidoCode: code.slice(0, 2), sigunguCode: code } : null);
const names: Record<string, string> = { "대전/유성구": "30200", "전남광주/광양시": "12190" };
const ctx: NormalizeContext = {
  today: TODAY,
  regionCode: byCode,
  region: (sido, gu) => {
    const code = names[`${sido}/${gu.trim()}`];
    return code ? { sidoCode: code.slice(0, 2), sigunguCode: code } : null;
  },
};
const all = [...codes].join(",");

const base = { ...youthFakeRows(TODAY)[0], zipCd: "30110" };
const pick = (over: Partial<YouthRow>) => normalizeYouth({ ...base, ...over }, ctx);
const ok = (over: Partial<YouthRow> = {}) => {
  const r = pick(over);
  if (isRejected(r)) throw new Error(`걸러짐: ${r.rejected}`);
  return r;
};

describe("누가 신청하는 사업인가", () => {
  it.each([
    { mclsfNm: "창업" },
    { mclsfNm: "재직자" },
    { jobCd: "0013001" },
    { jobCd: "0013006,0013008" },
    { sprtTrgtMinAge: "40", sprtTrgtMaxAge: "64" },
    { sprtTrgtMinAge: "15", sprtTrgtMaxAge: "19" },
  ])("%o는 대상 아님", (over) => {
    expect(pick(over)).toEqual({ rejected: "대상 아님" });
  });

  it("중분류·취업 요건이 여럿이면 하나만 맞아도 남긴다. 최고 나이 0은 제한 없음", () => {
    expect(ok({ mclsfNm: "취업,재직자", jobCd: "0013003,0013006" }).category).toBe("job");
    expect(ok({ sprtTrgtMinAge: "15", sprtTrgtMaxAge: "0" }).category).toBe("job");
  });

  // 2026-12-16 실제 제목. 분류는 '취업'이지만 기업·대학·농어업인이 신청하거나 구직과 상관없다
  it.each([
    "청년일자리도약장려금",
    "공공기관 청년고용의무제 운영",
    "지역우수인재 고용촉진사업",
    "부산 청년고용 우수기업 인증·지원",
    "경남 관광기업 지역인재 채용지원",
    "무대기술인턴십 지원",
    "대학일자리플러스센터 지원",
    "지역혁신중심 대학지원체계(RISE) 추진",
    "부산 청년 어촌 정착지원",
    "임대형 스마트팜",
    "충북형 도시농부 지원",
    "브릿지보증 (실패보장제) 강화",
    "고교 취업연계 장려금 지원",
    "청년창업 스마트팜 패키지 지원",
    "공공근로사업",
  ])("'%s'는 대상 아님", (plcyNm) => {
    expect(pick({ plcyNm })).toEqual({ rejected: "대상 아님" });
  });

  it.each([
    "청년 취업설명회(공기업 및 우수기업)",
    "현장중심 실무인력 양성사업",
    "부산 혁신도시 지역인재 취업 지원",
    "중앙행정기관 청년인턴 운영",
    "경기청년 맞춤형 채용지원 서비스",
    "청년 구직활동비 지원",
  ])("'%s'는 남긴다", (plcyNm) => {
    expect(ok({ plcyNm }).title).toBe(plcyNm);
  });

  it("취업 말이 어디에도 없으면 대상 아님", () => {
    expect(pick({ plcyNm: "청년 희망케어", plcyExplnCn: "심리 안정", plcySprtCn: "상담" })).toEqual({
      rejected: "대상 아님",
    });
  });

  it("본인이 내는 돈이 있으면 거르고, 돌려받는 실비와 '자부담 없음'은 남긴다", () => {
    expect(pick({ plcySprtCn: "정장 무료대여(세탁비 7천원 신청자 부담)" })).toEqual({ rejected: "재료비" });
    expect(pick({ plcySprtCn: "훈련비의 10%는 자부담" })).toEqual({ rejected: "재료비" });
    expect(ok({ plcySprtCn: "응시료 실비(10만원 한도)" }).category).toBe("job");
    expect(ok({ plcySprtCn: "훈련비 전액 지원(자부담 없음)" }).category).toBe("job");
    // 월급을 주는 인턴의 '자부담'은 채용 기관 몫, '본인부담금'은 4대보험이다(울산·평택 실제 글)
    expect(ok({ plcySprtCn: "청년인턴 인건비 월 198만원 ※ (시비 및 자부담) 7개 기관" }).category).toBe("job");
    expect(ok({ plcySprtCn: "급여: 시급 11,610원, 산재보험 가입(본인부담금 공제)" }).category).toBe("job");
    expect(pick({ plcyNm: "국민내일배움카드 취업 훈련" })).toEqual({ rejected: "유료" });
  });
});

describe("신청 기간", () => {
  it("기간이 있으면 그 날짜, 끝날 다음 날 빠진다", () => {
    expect(ok({ aplyPrdSeCd: "0057001", aplyYmd: "20261201 ~ 20261216" })).toMatchObject({
      startsOn: "2026-12-01",
      endsOn: "2026-12-16",
      applyEndsOn: "2026-12-16",
      periodUnclear: false,
    });
    expect(pick({ aplyPrdSeCd: "0057001", aplyYmd: "20261201 ~ 20261215" })).toEqual({ rejected: "끝남" });
  });
  it("여러 번 받으면 지금 열렸거나 다음에 열리는 것", () => {
    const aplyYmd = "20260101 ~ 20260131\\N20270301 ~ 20270331\\N20261210 ~ 20261220";
    expect(ok({ aplyPrdSeCd: "0057001", aplyYmd })).toMatchObject({ startsOn: "2026-12-10", endsOn: "2026-12-20" });
  });
  it("기간이라면서 날짜를 못 읽으면 지어내지 않고 원문에 맡긴다", () => {
    for (const aplyYmd of ["", "20260230 ~ 20261331", "20261220 ~ 20261201"])
      expect(ok({ aplyPrdSeCd: "0057001", aplyYmd })).toMatchObject({ periodUnclear: true, endsOn: null });
  });
  it("마감 구분이면 끝남, 모르는 구분이면 원문에 맡긴다", () => {
    expect(pick({ aplyPrdSeCd: "0057003" })).toEqual({ rejected: "끝남" });
    expect(ok({ aplyPrdSeCd: "0057009" }).periodUnclear).toBe(true);
  });
  it("상시라도 사업 기간·행사 날짜·제목의 해가 지났으면 끝남", () => {
    expect(ok().periodUnclear).toBe(false);
    expect(pick({ bizPrdEndYmd: "20261130" })).toEqual({ rejected: "끝남" });
    expect(pick({ plcyExplnCn: "취업박람회 ❍ 일     시 : 2026. 10. 02.(금) 13:00" })).toEqual({ rejected: "끝남" });
    expect(pick({ plcyNm: "2025년 청년 면접수당" })).toEqual({ rejected: "끝남" });
    expect(ok({ bizPrdEndYmd: "        " }).endsOn).toBeNull();
  });
  it("박람회처럼 하루 열리는 행사는 '상시'라고 하지 않는다", () => {
    expect(ok({ plcyNm: "충청북도 취업박람회" }).periodUnclear).toBe(true);
  });
});

describe("어디 사업인가", () => {
  it("시·군·구 하나면 그곳. 일반구는 시로 합친다", () => {
    expect(ok({ zipCd: "30110" })).toMatchObject({ sidoCode: "30", sigunguCode: "30110", placeName: null });
    expect(ok({ zipCd: "47111,47113" })).toMatchObject({ sigunguCode: "47110" });
  });
  it("한 시·도의 여러 곳이면 시·도 전체. 세종은 늘 시·도", () => {
    expect(ok({ zipCd: "30110,30210,30310,30410,30510" })).toMatchObject({
      sidoCode: "30",
      sigunguCode: null,
      placeName: "대전",
      isNationwide: false,
    });
    expect(ok({ zipCd: "36110" })).toMatchObject({ sidoCode: "36", sigunguCode: null, placeName: "세종" });
    expect(ok({ zipCd: GWANGJU.join(",") })).toMatchObject({ sidoCode: "12", sigunguCode: null, placeName: "광주" });
  });
  it("중앙부처가 온 나라에 여는 것만 전국", () => {
    const nation = { zipCd: all, pvsnInstGroupCd: "0054001", sprvsnInstCdNm: "고용노동부" };
    expect(ok(nation)).toMatchObject({ isNationwide: true, sidoCode: null, placeName: "전국" });
  });
  it("지자체가 온 나라 코드를 넣었으면 주관 기관의 지역", () => {
    const local = { zipCd: all, pvsnInstGroupCd: "0054002" };
    expect(ok({ ...local, sprvsnInstCdNm: "전남광주통합특별시 광양시 미래산업국" })).toMatchObject({
      sigunguCode: "12190",
      isNationwide: false,
    });
    expect(ok({ ...local, sprvsnInstCdNm: "충청북도 경제통상국 일자리정책과" })).toMatchObject({
      sidoCode: "43",
      sigunguCode: null,
      placeName: "충북",
    });
    expect(pick({ ...local, sprvsnInstCdNm: "청년정책과" })).toEqual({ rejected: "지역 모름" });
  });
  it("코드를 모르거나 몇 곳만이라 한 곳으로 적을 수 없으면 거른다", () => {
    expect(pick({ zipCd: "", sprvsnInstCdNm: "일자리과" })).toEqual({ rejected: "지역 모름" });
    expect(pick({ zipCd: "41110,41210" })).toEqual({ rejected: "지역 모름" });
    expect(pick({ zipCd: "11110,41210", pvsnInstGroupCd: "0054001" })).toEqual({ rejected: "지역 모름" });
  });
});

describe("저장할 모양", () => {
  it("온통청년 상세로 가고, 매일 바뀌는 조회수는 담지 않는다", () => {
    const item = ok({ plcyNo: "20261126005400214897", frstRegDt: "2026-11-26 10:30:15", inqCnt: "792" } as never);
    expect(item).toMatchObject({
      originalSite: "온통청년",
      originalUrl: "https://www.youthcenter.go.kr/youthPolicy/ythPlcyTotalSearch/ythPlcyDetail/20261126005400214897",
      listedOn: "2026-11-26",
      conditions: ["신청 필요"],
      targetText: null,
    });
    expect(item.raw).not.toHaveProperty("inqCnt");
    expect(ok({ plcyNm: " &apos;취업&apos; 특강 " }).title).toBe("'취업' 특강");
  });
  it("모양이 다르면 응답 모양. 주소에 들어갈 번호는 숫자만", () => {
    expect(normalizeYouth(null, ctx)).toEqual({ rejected: "응답 모양" });
    expect(normalizeYouth({ plcyNo: 1 }, ctx)).toEqual({ rejected: "응답 모양" });
    expect(pick({ plcyNo: "../login" })).toEqual({ rejected: "응답 모양" });
  });
});

describe("출처가 '상시'로 적었지만 본문에 날짜가 있는 것", () => {
  const always = { aplyPrdSeCd: "0057002", aplyYmd: "", bizPrdEndYmd: "" };
  it("신청 방법에 적힌 신청기간을 쓴다", () => {
    const plcyAplyMthdCn = "1) 신청 및 접수\r\n - 신청기간: 2026. 7. 27. ~ 12. 18.  ※ 예산 소진 시 조기 종료";
    expect(ok({ ...always, plcyAplyMthdCn })).toMatchObject({ startsOn: "2026-07-27", endsOn: "2026-12-18" });
    expect(pick({ ...always, plcyAplyMthdCn: "신청기간: 2026. 7. 27. ~ 12. 1." })).toEqual({ rejected: "끝남" });
    expect(ok({ ...always, plcyAplyMthdCn: "신청기간 : 연중 수시" })).toMatchObject({
      endsOn: null,
      periodUnclear: false,
    });
  });
  it("지난달에 열릴 예정이던 설명회는 끝났다", () => {
    const plcyNm = "청년 취업설명회(공기업 및 우수기업)";
    expect(pick({ ...always, plcyNm, plcySprtCn: "일자리한마당 연계행사(2026. 7. 예정)" })).toEqual({
      rejected: "끝남",
    });
    expect(ok({ ...always, plcyNm, plcySprtCn: "일자리한마당 연계행사(2026. 12. 예정)" }).periodUnclear).toBe(true);
  });
});

it("지역 코드 하나가 제목 맨 앞의 시·군·구와 다르면 제목을 따른다", () => {
  expect(ok({ zipCd: "30110", plcyNm: "유성구 일자리종합센터 취업지원" }).sigunguCode).toBe("30200");
});

describe("수집 한 번", () => {
  const opts = { region: ctx.region, regionCode: byCode, now: () => new Date(`${TODAY}T03:00:00Z`) };
  const reply = (rows: unknown[], totCount: number) => ({
    resultCode: 200,
    result: { pagging: { totCount }, youthPolicyList: rows },
  });

  it("가짜 출처: 기업·창업·농업인 대상과 마감된 사업이 보이지 않는다", async () => {
    const memory = memoryStore();
    const rows = [...youthFakeRows(TODAY), youthNationwideFakeRow(TODAY)].map((r) => ({ ...r, zipCd: "30110" }));
    const run = await collect(youthFakeSource(rows), memory.store, opts);
    expect(run).toMatchObject({ error: null, inserted: 3 });
    const titles = [...memory.items.values()].map((i) => i.title).join();
    for (const bad of ["창업", "기업", "농업", "마감"]) expect(titles).not.toContain(bad);
  });

  it("쪽마다 모두 받고, 조회수만 바뀌면 고치지 않는다", async () => {
    const calls: string[] = [];
    const get = async (url: string) => {
      calls.push(url);
      const n = Number(new URL(url).searchParams.get("pageNum"));
      const rows = (n === 1 ? ["1", "2"] : ["3"]).map((plcyNo) => ({ ...base, plcyNo, inqCnt: `${calls.length}` }));
      return reply(rows, 3);
    };
    const memory = memoryStore();
    const source = youthSource("k&y", get, 2);
    expect(await collect(source, memory.store, opts)).toMatchObject({ error: null, received: 3, inserted: 3 });
    expect(calls).toHaveLength(2);
    expect(new URL(calls[0]).searchParams.get("apiKeyNm")).toBe("k&y");
    expect(await collect(source, memory.store, opts)).toMatchObject({ error: null, inserted: 0, updated: 0 });
  });

  it("신청이 여러 번이면 앞 기간이 끝난 다음 날 다음 기간으로 바뀐다", async () => {
    const memory = memoryStore();
    const rounds = { ...base, aplyPrdSeCd: "0057001", aplyYmd: "20261201 ~ 20261220\\N20270301 ~ 20270331" };
    const source = youthSource("k", async () => reply([rounds], 1));
    await collect(source, memory.store, opts);
    expect([...memory.items.values()][0]).toMatchObject({ status: "visible", endsOn: "2026-12-20" });
    const run = await collect(source, memory.store, { ...opts, now: () => new Date("2026-12-21T03:00:00Z") });
    expect(run).toMatchObject({ error: null, updated: 1, markedEnded: 0 });
    expect([...memory.items.values()][0]).toMatchObject({ status: "visible", endsOn: "2027-03-31" });
  });

  it("오류 응답·모양이 다른 쪽·중간에 빈 쪽은 실패로 남기고 있던 항목을 내리지 않는다", async () => {
    const memory = memoryStore();
    await collect(
      youthSource("k", async () => reply([base], 1)),
      memory.store,
      opts,
    );
    const bad = [{ resultCode: 403, resultMessage: "invalid api key." }, "<html>", reply([], 3)];
    for (const body of bad) {
      const run = await collect(
        youthSource("k", async () => body),
        memory.store,
        opts,
      );
      expect(run.error).not.toBeNull();
      expect(run.markedGone).toBe(0);
    }
    expect([...memory.items.values()][0].status).toBe("visible");
  });
});
