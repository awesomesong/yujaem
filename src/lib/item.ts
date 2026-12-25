import type { CategorySlug } from "./categories";

/** 피드·저장함·상세가 함께 쓰는 항목 모양. 수집 테이블과의 연결은 조각 1에서 */
export type FeedItem = {
  id: string;
  category: CategorySlug;
  title: string;
  /** 출처가 사진을 주고 쓸 수 있을 때만. 없으면 글자 표지 */
  imageUrl: string | null;
  /** 'YYYY-MM-DD' */
  startsOn: string;
  /** 'YYYY-MM-DD', 끝나는 날이 없으면(상시) null */
  endsOn: string | null;
  /** 신청 기간이 날짜도 상시도 아님(취업). '기간은 원문 확인'으로 보인다 */
  periodUnclear?: boolean;
  /** 'HH:MM', 하루 행사의 시작 시간 */
  startsAt?: string | null;
  /** 장소 줄: '마포구 망원한강공원', '온라인 국립국악원'. 책은 '마포중앙도서관 소장' */
  place: string;
  /** 조건 딱지: 신청 필요, 선착순 30명 … */
  tags: string[];
};

/** 입장은 무료이고 고를 수 있는 체험에 돈이 드는 항목의 딱지(card-copy.md). 출처 요금 글(conditions)이나 원문 점검(check_reason)에서 온다 */
export const PARTLY_PAID = "유료 체험";
/** 먹거리·상품만 유료면 이 딱지만 단다 */
export const FREE_ENTRY = "입장 무료";
export const PARTLY_PAID_TAGS = [FREE_ENTRY, PARTLY_PAID];

/** 상세 아래 줄의 값 말: 고르는 것이 유료면 '입장 무료', 아니면 '무료' */
export const priceLabel = (tags: string[]) => (tags.includes(FREE_ENTRY) ? FREE_ENTRY : "무료");

/** 카드·상세·저장 창 사진은 자르지 않고 연회색 판 위에 사진 전체를 줄여 넣는다 */
export const PHOTO_FIT = "object-contain bg-surface-section";
