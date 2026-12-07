// 조각 3 출처: 가짜 출처로 고르기 규칙·지역 바꾸기·상세 재사용·겹침 정리를 확인한다
import { describe, expect, it } from "vitest";
import { regionFilter, toFeedItem } from "../feed";
import { parseFlatXml } from "./http";
import { regionByAddress, regionByCode, regionByName, regionBySigunguOnly, sidoShort } from "./region-resolve";
import { collect } from "./run";
import { cultureInfoCategory, cultureInfoSource, isFreePrice } from "./sources/culture-info";
import { cultureInfoFakeRaws, cultureInfoFakeSource } from "./sources/culture-info.fake";
import { publicEventId, publicEventsSource } from "./sources/public-events";
import { publicEventsFakeRows, publicEventsFakeSource } from "./sources/public-events.fake";
import { bookingDetail, seoulBookingCategory } from "./sources/seoul-booking";
import {
  seoulBookingCultureFakeRows,
  seoulBookingCultureFakeSource,
  seoulBookingSportFakeRows,
  seoulBookingSportFakeSource,
} from "./sources/seoul-booking.fake";
import { isFreeFestival } from "./sources/tour-festival";
import { tourFestivalFakeRaws, tourFestivalFakeSource } from "./sources/tour-festival.fake";
import { memoryStore } from "./store-memory";
import { decodeEntities, firstUrl, isoDay, plainText } from "./text";
import type { ItemDraft, NormalizeContext, RegionCodeLookup, RegionHit, RegionLookup, Source } from "./types";

const TODAY = "2026-12-07";
const NOW = () => new Date(`${TODAY}T03:00:00Z`);

// regions 표 일부: [시·도 짧은 이름, 코드, 이름]
const TABLE: [string, string, string][] = [
  ["서울", "11440", "마포구"],
  ["서울", "11110", "종로구"],
  ["서울", "11500", "강서구"],
  ["서울", "11710", "송파구"],
  ["서울", "11140", "중구"],
  ["부산", "26110", "중구"],
  ["부산", "26350", "해운대구"],
  ["대구", "27110", "중구"],
  ["경기", "41110", "수원시"],
  ["경기", "41290", "과천시"],
  ["강원", "51150", "강릉시"],
  ["전남광주", "12300", "북구"],
  ["세종", "36110", "세종시"],
];
const hit = (code: string): RegionHit => ({ sidoCode: code.slice(0, 2), sigunguCode: code });
const region: RegionLookup = (sido, gu) => {
  const row = TABLE.find(([s, , name]) => s === sido && name === gu.trim());
  return row ? hit(row[1]) : null;
};
const regionCode: RegionCodeLookup = (code) => (TABLE.some(([, c]) => c === code) ? hit(code) : null);
const ctx: NormalizeContext = { today: TODAY, region, regionCode };

async function run(source: Source) {
  const { store, items, runs } = memoryStore();
  const result = await collect(source, store, { region, regionCode, now: NOW });
  const byTitle = (title: string) => [...items.values()].find((i) => i.title === title);
  return { result, items, runs, byTitle, store };
}

describe("지역 바꾸기", () => {
  it("시·도 이름은 옛 이름·긴 이름을 짧은 이름으로, 광주·전남은 전남광주로", () => {
    expect(sidoShort("경기도")).toBe("경기");
    expect(sidoShort("강원도")).toBe("강원");
    expect(sidoShort("전라북도")).toBe("전북");
    expect(sidoShort("광주광역시")).toBe("전남광주");
    expect(sidoShort("전남광주통합")).toBe("전남광주");
    expect(sidoShort("화성")).toBeNull();
  });

  it("주소: 일반구는 시로, 세종은 시·군·구 없이, 모르는 주소는 null", () => {
    expect(regionByAddress(ctx, "경기도 수원시 장안구 가짜로 1")).toEqual(hit("41110"));
    expect(regionByAddress(ctx, "광주광역시 북구 가짜로 2")).toEqual(hit("12300"));
    expect(regionByAddress(ctx, "세종특별자치시 한누리대로 2130")).toEqual(hit("36110"));
    expect(regionByAddress(ctx, "부산광역시 중구 가짜로")).toEqual(hit("26110"));
    expect(regionByAddress(ctx, "")).toBeNull();
    expect(regionByAddress(ctx, "어딘가 모를 곳")).toBeNull();
  });

  it("이름: '수원시 장안구'처럼 붙어 와도 시로", () => {
    expect(regionByName(ctx, "경기", "수원시 장안구")).toEqual(hit("41110"));
    expect(regionByName(ctx, "서울시", "마포구")).toEqual(hit("11440"));
    expect(regionByName(ctx, "세종", "")).toEqual(hit("36110"));
  });

  it("법정동 코드: 일반구 코드는 시 코드로", () => {
    expect(regionByCode(ctx, "51150")).toEqual(hit("51150"));
    expect(regionByCode(ctx, "41111")).toEqual(hit("41110"));
    expect(regionByCode(ctx, "29110")).toBeNull();
    expect(regionByCode(ctx, "")).toBeNull();
  });

  it("시·도 없는 시·군·구 이름은 전국에서 하나로 정해질 때만", () => {
    expect(regionBySigunguOnly(ctx, "과천시")).toEqual(hit("41290"));
    expect(regionBySigunguOnly(ctx, "중구")).toBeNull();
  });
});

describe("글 다듬기", () => {
  it("HTML 문자를 풀고 제목의 꺾쇠는 남긴다", () => {
    expect(decodeEntities("오백에 삼십 &lt;연극&gt; 미디어&middot;아트")).toBe("오백에 삼십 <연극> 미디어·아트");
    expect(decodeEntities("문화가 있는 날 <피아노맨즈>")).toBe("문화가 있는 날 <피아노맨즈>");
    expect(plainText("<p>무료&nbsp;입장</p><br/>")).toBe("무료 입장");
  });

  it("날짜는 여러 모양을 YYYY-MM-DD로", () => {
    expect(isoDay("20261231")).toBe("2026-12-31");
    expect(isoDay("2026-12-31 00:00:00.0")).toBe("2026-12-31");
    expect(isoDay("미정")).toBeNull();
  });

  it("링크: href·scheme 없는 주소·&amp;를 다룬다", () => {
    expect(firstUrl('<a href="https://a.kr/x" target="_blank">누리집</a>')).toBe("https://a.kr/x");
    expect(firstUrl("www.anseong.go.kr/arthall")).toBe("http://www.anseong.go.kr/arthall");
    expect(firstUrl("bongsanarts.or.kr")).toBe("http://bongsanarts.or.kr/");
    expect(firstUrl("https://a.kr/exi?m=gov&amp;i=1")).toBe("https://a.kr/exi?m=gov&i=1");
    expect(firstUrl("", null, "문의 바람")).toBeNull();
  });

  it("XML은 잎 칸만 읽고, 한 겹 감싼 HTML 문자는 남긴다", () => {
    const xml =
      "<response><header><resultCode>00</resultCode><totalCount>1</totalCount></header><body><items><item><seq>1</seq><title>&amp;lt;빛&amp;gt;</title></item></items></body></response>";
    const { header, items } = parseFlatXml(xml);
    expect(header).toMatchObject({ resultCode: "00", totalCount: "1" });
    expect(items).toEqual([{ seq: "1", title: "&lt;빛&gt;" }]);
  });
});

describe("전국공연행사", () => {
  it("무료만 남기고 이유별로 센다. 원문 버튼은 주관 기관 이름", async () => {
    const { result, byTitle } = await run(publicEventsFakeSource(publicEventsFakeRows(TODAY)));
    expect(result).toMatchObject({
      received: 7,
      free: 3,
      inserted: 3,
      rejected: { 유료: 1, 끝남: 1, "링크 없음": 1, "지역 모름": 1 },
      error: null,
    });
    expect(byTitle("가짜 수원 무료 음악회 <겨울>")).toMatchObject({
      category: "exhibition",
      sidoCode: "41",
      sigunguCode: "41110",
      originalUrl: "http://www.example.go.kr/arthall",
      originalSite: "가짜 아트홀",
      timeText: "19:30~21:00",
      listedOn: TODAY,
      imageUrl: null,
    });
    expect(byTitle("가짜 부산 무료 연극")).toMatchObject({ sigunguCode: "26350", originalSite: "가짜 해운대문화회관" });
  });

  it("고유 번호는 기관·행사명·시작일·장소로 늘 같게 만든다", () => {
    const row = publicEventsFakeRows(TODAY)[0];
    expect(publicEventId(row)).toBe(publicEventId({ ...row }));
    expect(publicEventId(row)).not.toBe(publicEventId({ ...row, opar: "다른 곳" }));
  });

  it("실제 출처는 무료로 걸러 1000건씩, 마지막 쪽에서 멈춘다", async () => {
    const urls: string[] = [];
    const rows = publicEventsFakeRows(TODAY);
    const source = publicEventsSource("k", async (url) => {
      urls.push(url);
      return { header: { resultCode: "00", resultMsg: "OK" }, body: { totalCount: 1500, items: { item: rows } } };
    });
    let n = 0;
    for await (const page of source.fetchPages()) n += page.length;
    expect(n).toBe(rows.length * 2);
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain(`chrgeInfo=${encodeURIComponent("무료")}`);
  });
});

describe("한눈에보는문화정보", () => {
  it("요금 글로 무료를 가르고, 옛 지역 이름·세종도 바꾼다. 사진은 쓰지 않는다", async () => {
    const { result, byTitle } = await run(cultureInfoFakeSource(cultureInfoFakeRaws(TODAY)));
    expect(result).toMatchObject({
      received: 7,
      free: 3,
      rejected: { 유료: 2, "분야 모름": 1, "링크 없음": 1 },
      error: null,
    });
    expect(byTitle("가짜 대구 무료 전시 <빛>")).toMatchObject({
      category: "exhibition",
      sigunguCode: "27110",
      originalSite: "공식 페이지",
      imageUrl: null,
    });
    expect(byTitle("가짜 광주 무료 체험")).toMatchObject({ category: "education", sigunguCode: "12300" });
    expect(byTitle("가짜 세종 무료 축제")).toMatchObject({ category: "travel", sigunguCode: "36110" });
  });

  it("분야 대응: 공연·전시류 → 전시·공연, 교육/체험 → 무료 교육, 행사/축제 → 여행·나들이, 아동/가족·기타는 없음", () => {
    for (const r of ["음악/콘서트", "전시", "연극", "뮤지컬/오페라", "무용/발레", "국악"]) {
      expect(cultureInfoCategory(r)).toBe("exhibition");
    }
    expect(cultureInfoCategory("교육/체험")).toBe("education");
    expect(cultureInfoCategory("행사/축제")).toBe("travel");
    expect(cultureInfoCategory("아동/가족")).toBeNull();
    expect(cultureInfoCategory("기타")).toBeNull();
  });

  it("무료 요금 글: '무료'가 있고 금액이 없을 때만", () => {
    expect(isFreePrice("무료")).toBe(true);
    expect(isFreePrice("전석 무료(사전 예약)")).toBe(true);
    expect(isFreePrice("무료 (일부 좌석 5,000원)")).toBe(false);
    expect(isFreePrice("")).toBe(false);
  });

  it("상세는 처음 보는 항목만 부르고, 아는 항목은 저장된 상세를 다시 쓴다", async () => {
    const [known, fresh, kid] = [
      cultureInfoFakeRaws(TODAY)[0],
      cultureInfoFakeRaws(TODAY)[1],
      cultureInfoFakeRaws(TODAY)[5],
    ];
    const detailCalls: string[] = [];
    const source = cultureInfoSource("k", async (url) => {
      if (url.includes("/period2")) {
        return { header: { resultCode: "00", totalCount: "3" }, items: [known.list, fresh.list, kid.list] };
      }
      detailCalls.push(new URL(url).searchParams.get("seq") ?? "");
      return { header: { resultCode: "00" }, items: [fresh.detail] };
    });
    const pages: unknown[][] = [];
    for await (const p of source.fetchPages({ today: TODAY, existing: new Map([[known.list.seq, known]]) })) {
      pages.push(p);
    }
    // 아는 항목(990001)과 분야 모름(아동/가족)은 부르지 않는다
    expect(detailCalls).toEqual([fresh.list.seq]);
    expect(pages[0][0]).toEqual(known);
  });
});

describe("관광공사 축제", () => {
  it("이용 요금 '무료'만, 코드로 지역, Type3 사진은 자르지 않는 허락으로", async () => {
    const { result, byTitle } = await run(tourFestivalFakeSource(tourFestivalFakeRaws(TODAY)));
    expect(result).toMatchObject({
      received: 7,
      free: 4,
      rejected: { 유료: 1, 취소·연기: 1, "링크 없음": 1 },
      error: null,
    });
    expect(byTitle("가짜 강릉 무료 해변 축제")).toMatchObject({
      category: "travel",
      sigunguCode: "51150",
      imageLicense: "공공누리 제3유형",
      originalUrl: "https://example.or.kr/festa/880001",
      originalSite: "공식 페이지",
      listedOn: TODAY,
    });
    expect(byTitle("가짜 수원 무료 등불 축제")).toMatchObject({
      sigunguCode: "41110",
      imageLicense: "공공누리 제1유형",
    });
    expect(byTitle("가짜 무료 별빛 축제")?.originalUrl).toBe("http://www.example.or.kr/");
    expect(byTitle("가짜 사진 허락 없는 축제")).toMatchObject({ imageUrl: null, imageLicense: null });
  });

  it("'무료(일부 유료)'는 무료가 아니다", () => {
    expect(isFreeFestival("무료")).toBe(true);
    expect(isFreeFestival("무료(체험 일부 유료)")).toBe(false);
    expect(isFreeFestival("성인 5,000원")).toBe(false);
  });
});

describe("서울 공공서비스예약", () => {
  it("문화행사: 대응표대로 분야, 키즈카페·접수종료·재료비는 거르고, 서울 밖(과천) 시설도 지역을 찾는다", async () => {
    const { result, byTitle } = await run(seoulBookingCultureFakeSource(seoulBookingCultureFakeRows(TODAY)));
    expect(result).toMatchObject({
      received: 6,
      free: 3,
      rejected: { "분야 모름": 1, 끝남: 1, 재료비: 1 },
      error: null,
    });
    expect(byTitle("가짜 한강 생태 탐방")).toMatchObject({
      category: "travel",
      sigunguCode: "11500",
      conditions: ["신청 필요"],
      originalSite: "서울시 공공서비스예약",
      placeName: "가짜공원 가짜 쉼터",
      applyEndsOn: "2026-12-27",
    });
    expect(byTitle("가짜 가옥 전시 해설")).toMatchObject({ category: "exhibition", sigunguCode: "11110" });
    expect(byTitle("가짜 대공원 숲 산책")).toMatchObject({ sidoCode: "41", sigunguCode: "41290" });
  });

  it("체육시설: 무료만, 운동·야외에 '시설 예약' 딱지", async () => {
    const { result, byTitle } = await run(seoulBookingSportFakeSource(seoulBookingSportFakeRows(TODAY)));
    expect(result).toMatchObject({ received: 3, free: 2, rejected: { 유료: 1 } });
    expect(byTitle("가짜 족구장 평일")).toMatchObject({
      category: "sports",
      conditions: ["신청 필요", "시설 예약"],
      sigunguCode: "11440",
    });
  });

  it("분야 대응과 공통 안내문 빼기", () => {
    expect(seoulBookingCategory("culture", "공원탐방")).toBe("travel");
    expect(seoulBookingCategory("culture", "산림여가")).toBe("travel");
    expect(seoulBookingCategory("culture", "전시/관람")).toBe("exhibition");
    expect(seoulBookingCategory("culture", "문화행사")).toBe("exhibition");
    expect(seoulBookingCategory("culture", "교육체험")).toBe("education");
    expect(seoulBookingCategory("culture", "서울형키즈카페")).toBeNull();
    expect(seoulBookingCategory("sport", "테니스장")).toBe("sports");
    expect(bookingDetail("1. 이용 안내 보증금 규정 2. 시설예약 3. 상세내용 &nbsp; 숲 해설")).toBe("숲 해설");
  });
});

describe("출처끼리 겹친 행사", () => {
  it("제목(띄어쓰기 무시)·시작일·시·군·구가 같으면 사진 있는 쪽만 visible, 그쪽이 끝나면 남은 쪽이 돌아온다", async () => {
    const { store, items } = memoryStore();
    const base = {
      category: "exhibition",
      creatorText: null,
      startsOn: "2026-12-10",
      endsOn: "2026-12-20",
      applyEndsOn: null,
      timeText: null,
      placeName: null,
      address: null,
      sidoCode: "11",
      sigunguCode: "11110",
      isOnline: false,
      lat: null,
      lng: null,
      targetText: null,
      conditions: [],
      freeBasis: "무료",
      originalUrl: "https://a.kr",
      originalSite: "공식 페이지",
      imageLicense: null,
      listedOn: null,
    } satisfies Partial<ItemDraft>;
    const noPhoto = { ...base, sourceItemId: "a", title: "겨울 음악회", imageUrl: null, raw: 1 };
    const photo = { ...base, sourceItemId: "b", title: "겨울  음악회", imageUrl: "/p.webp", raw: 2 };
    await store.write("s1", { insert: [noPhoto], update: [], seen: ["a"] }, NOW(), TODAY);
    await store.write("s2", { insert: [photo], update: [], seen: ["b"] }, NOW(), TODAY);
    await store.markDuplicates?.();
    expect(items.get("s1/a")?.status).toBe("duplicate");
    expect(items.get("s2/b")?.status).toBe("visible");

    // 숨은 쪽이 출처에서 사라지면 gone이 되어, 보이던 쪽이 빠져도 돌아오지 않는다
    await store.markGone("s1", new Date(NOW().getTime() + 1));
    expect(items.get("s1/a")?.status).toBe("gone");
    const back = items.get("s1/a");
    if (back) back.status = "duplicate";

    const kept = items.get("s2/b");
    if (kept) kept.status = "gone";
    await store.markDuplicates?.();
    expect(items.get("s1/a")?.status).toBe("visible");
  });
});

describe("서울 밖 시·도에서 항목이 보인다(조각 3 끝났다는 점검)", () => {
  it("공연행사를 모으면 경기 지역 조건에 수원 항목이 남고, 변경금지 사진은 자르지 않는다", async () => {
    const { items } = await run(publicEventsFakeSource(publicEventsFakeRows(TODAY)));
    const filter = regionFilter({ sido: "41", sigungu: null });
    expect(filter).toBe("sido_code.eq.41,is_online.is.true");
    const gyeonggi = [...items.values()].filter((i) => i.status === "visible" && i.sidoCode === "41");
    expect(gyeonggi.map((i) => i.title).sort()).toEqual(["가짜 수원 무료 국악 공연", "가짜 수원 무료 음악회 <겨울>"]);

    const row = {
      id: "0b7a4c1e-1f0c-4a59-9d1e-6a3f2c9b8e11",
      category: "travel" as const,
      title: "축제",
      image_url: "https://tong.visitkorea.or.kr/cms/resource/1.jpg",
      starts_on: TODAY,
      ends_on: null,
      place_name: null,
      is_online: false,
      conditions: [],
      listed_on: TODAY,
      regions: { sigungu_name: "강릉시" },
    };
    expect(toFeedItem({ ...row, image_license: "공공누리 제3유형" }).imageFit).toBe("contain");
    expect(toFeedItem({ ...row, image_license: "공공누리 제1유형" }).imageFit).toBeUndefined();
  });
});

describe("사진 서버 허용 목록", () => {
  it("목록에 있는 서버·저장소 그림만 허용", async () => {
    const { isAllowedImage } = await import("../image-hosts");
    expect(isAllowedImage("/design/covers/travel.webp")).toBe(true);
    expect(isAllowedImage("https://umppa.seoul.go.kr/icare/webcontent/icare/upload/a.png")).toBe(true);
    expect(isAllowedImage("http://tong.visitkorea.or.kr/cms/resource/1.jpg")).toBe(true);
    expect(isAllowedImage("https://example.com/a.png")).toBe(false);
    expect(isAllowedImage("//example.com/a.png")).toBe(false);
  });

  it("목록에 없는 서버의 사진은 수집할 때 비워 글자 표지로", async () => {
    const rows = seoulBookingSportFakeRows(TODAY).map((r) => ({ ...r, IMGURL: "https://new-host.example/a.png" }));
    const { byTitle } = await run(seoulBookingSportFakeSource(rows));
    expect(byTitle("가짜 족구장 평일")).toMatchObject({ imageUrl: null, imageLicense: null });
  });
});
