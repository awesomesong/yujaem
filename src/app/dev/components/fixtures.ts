import type { FeedItem } from "@/lib/item";

// 견본 페이지 전용 가짜 항목. 시안 캔버스에 나온 항목 그대로이고, 실제 수집은 조각 1부터.
// 날짜가 바뀌어도 스크린샷이 같도록 오늘을 고정한다
export const SHOWCASE_TODAY = "2026-12-07";

// 사진 자리 확인용: 출처 사진 대신 저장소 안 그림을 쓴다
const SAMPLE_PHOTO = "/design/covers/exhibition.webp";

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
];

/** 저장함 정렬 견본: 7일 안에 끝나는 항목 */
export const SOON: FeedItem = {
  id: "9",
  category: "trend",
  title: "연말 무료 팝업 스토어",
  imageUrl: null,
  startsOn: "2026-12-01",
  endsOn: "2026-12-10",
  place: "마포구 홍대 걷고싶은거리",
  tags: ["사전 예약"],
};
