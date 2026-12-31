import type { FeedItem } from "@/lib/item";
import { buildSidoList } from "@/lib/regions";

// 견본·디자인 보드 전용 시안 자료.
export const SAMPLE_ACCOUNT = { name: "김유잼", email: "yujaem@example.com" };
export const SAMPLE_REGION = { sido: "11", sigungu: "11440" };
export const SAMPLE_QUERY = "이번 주말 마포에서 무료 전시";
export const SUGGESTIONS = [
  "마포 청년 무료 강연",
  "난지한강공원 겨울 철새 관찰",
  "이번 주 무료 상영회",
  "홍대 무료 전시",
];
// 날짜가 바뀌어도 스크린샷이 같도록 오늘을 고정한다
export const SHOWCASE_TODAY = "2026-12-07";

// 사진 자리 확인용: 출처 사진 대신 저장소 안 사진 같은 그림(전시·공연 동작 사진의 마지막 장면)
const SAMPLE_PHOTO = "/design/samples/exhibition.webp";

export const ITEMS: FeedItem[] = [
  {
    id: "1",
    category: "exhibition",
    title: "공간지원 전시 [생존자의 방] survivors’ room",
    imageUrl: SAMPLE_PHOTO,
    startsOn: "2026-12-11",
    endsOn: "2026-12-19",
    place: "마포구 이한열기념관 3층 기획전시실",
    tags: [],
  },
  {
    id: "2",
    category: "study",
    title: "(초급)세상에서 가장 쉬운 해금 교실",
    imageUrl: null,
    startsOn: "2026-01-01",
    endsOn: "2026-12-31",
    place: "온라인 국립국악원",
    tags: ["신청 필요"],
  },
  {
    id: "3",
    category: "education",
    title: "명사초청 특별 강연 - 사람과 도시를 바꾸는 생각 (레드로드예술실험센터)",
    imageUrl: null,
    startsOn: "2026-12-01",
    endsOn: "2026-12-11",
    place: "마포구 레드로드예술실험센터",
    tags: ["신청 필요"],
  },
  {
    id: "4",
    category: "travel",
    title: "(한강야생탐사센터/특화)(토) 겨울철새",
    imageUrl: null,
    startsOn: "2026-11-24",
    endsOn: "2026-12-31",
    place: "마포구 난지한강공원 한강야생탐사센터",
    tags: ["신청 필요"],
  },
  {
    id: "5",
    category: "movie",
    title: "겨울 시네마 무료 상영회",
    imageUrl: null,
    startsOn: "2026-12-13",
    endsOn: "2026-12-13",
    startsAt: "14:00",
    place: "마포구 마포아트센터",
    tags: ["선착순 30명"],
  },
  {
    id: "6",
    category: "book",
    title: "작별하지 않는다",
    imageUrl: null,
    startsOn: "2026-12-01",
    endsOn: null,
    place: "마포중앙도서관 소장",
    tags: [],
  },
  {
    id: "7",
    category: "sports",
    title: "망원한강공원 축구장",
    imageUrl: null,
    startsOn: "2026-01-01",
    endsOn: null,
    place: "마포구 망원한강공원",
    tags: ["시설 예약"],
  },
  {
    id: "8",
    category: "cooking",
    title: "겨울 제철 요리 교실",
    imageUrl: null,
    startsOn: "2026-11-20",
    endsOn: "2026-12-05",
    place: "마포구 마포평생학습관",
    tags: ["추첨"],
  },
  {
    id: "job",
    category: "job",
    title: "청년취업 정장 대여서비스 지원(드림옷장)",
    imageUrl: null,
    startsOn: "2026-12-01",
    endsOn: null,
    periodUnclear: true,
    place: "부산",
    tags: ["신청 필요"],
  },
];

/** 저장함 정렬 견본: 7일 안에 끝나는 항목 */
export const SOON: FeedItem = {
  id: "9",
  category: "exhibition",
  title: "연말 무료 팝업 스토어",
  imageUrl: null,
  startsOn: "2026-12-01",
  endsOn: "2026-12-10",
  place: "마포구 홍대 걷고싶은거리",
  tags: ["사전 예약"],
};

// 견본용 지역 목록(실제 목록은 DB regions). 서울은 전부, 나머지는 몇 곳만
const SEOUL =
  "종로구 11110 중구 11140 용산구 11170 성동구 11200 광진구 11215 동대문구 11230 중랑구 11260 성북구 11290 강북구 11305 도봉구 11320 노원구 11350 은평구 11380 서대문구 11410 마포구 11440 양천구 11470 강서구 11500 구로구 11530 금천구 11545 영등포구 11560 동작구 11590 관악구 11620 서초구 11650 강남구 11680 송파구 11710 강동구 11740";
const OTHERS: [string, string, string][] = [
  ["부산", "해운대구", "26350"],
  ["부산", "수영구", "26500"],
  ["경기", "수원시", "41110"],
  ["경기", "성남시", "41130"],
  ["제주", "제주시", "50110"],
  ["제주", "서귀포시", "50130"],
];
const pairs = SEOUL.split(" ");
export const SAMPLE_SIDOS = buildSidoList([
  ...Array.from({ length: pairs.length / 2 }, (_, i) => ({
    sido_code: "11",
    sido_name: "서울",
    sigungu_name: pairs[i * 2],
    sigungu_code: pairs[i * 2 + 1],
  })),
  ...OTHERS.map(([sido_name, sigungu_name, sigungu_code]) => ({
    sido_code: sigungu_code.slice(0, 2),
    sido_name,
    sigungu_name,
    sigungu_code,
  })),
]);
