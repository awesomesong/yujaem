// 시·도 > 시·군·구. 지금은 견본용 목록이고 실제 코드·전체 목록은 조각 2에서 출처 기준으로 채운다
export type Sido = { code: string; short: string; sigungu: string[] };

export const SIDO: Sido[] = [
  { code: "all", short: "전국", sigungu: [] },
  {
    code: "11",
    short: "서울",
    sigungu: [
      "강남구",
      "강동구",
      "강북구",
      "강서구",
      "관악구",
      "광진구",
      "구로구",
      "금천구",
      "노원구",
      "도봉구",
      "동대문구",
      "동작구",
      "마포구",
      "서대문구",
      "서초구",
      "성동구",
      "성북구",
      "송파구",
      "양천구",
      "영등포구",
      "용산구",
      "은평구",
      "종로구",
      "중구",
      "중랑구",
    ],
  },
  {
    code: "26",
    short: "부산",
    sigungu: ["해운대구", "수영구", "부산진구", "동래구"],
  },
  { code: "27", short: "대구", sigungu: ["중구", "수성구", "달서구"] },
  { code: "28", short: "인천", sigungu: ["연수구", "남동구", "부평구"] },
  { code: "29", short: "광주", sigungu: ["동구", "서구", "북구"] },
  { code: "30", short: "대전", sigungu: ["유성구", "서구", "중구"] },
  { code: "31", short: "울산", sigungu: ["남구", "중구"] },
  { code: "36", short: "세종", sigungu: [] },
  {
    code: "41",
    short: "경기",
    sigungu: ["수원시", "성남시", "고양시", "용인시"],
  },
  { code: "51", short: "강원", sigungu: ["춘천시", "강릉시", "원주시"] },
  { code: "43", short: "충북", sigungu: ["청주시", "충주시"] },
  { code: "44", short: "충남", sigungu: ["천안시", "공주시"] },
  { code: "52", short: "전북", sigungu: ["전주시", "군산시"] },
  { code: "46", short: "전남", sigungu: ["여수시", "순천시"] },
  { code: "47", short: "경북", sigungu: ["포항시", "경주시"] },
  { code: "48", short: "경남", sigungu: ["창원시", "진주시"] },
  { code: "50", short: "제주", sigungu: ["제주시", "서귀포시"] },
];

/** 고른 지역. sigungu가 null이면 시·도 전체 */
export type Region = { sido: string; sigungu: string | null };
