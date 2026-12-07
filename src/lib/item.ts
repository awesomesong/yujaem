import type { CategorySlug } from "./categories";

/** 피드·저장함·상세가 함께 쓰는 항목 모양. 수집 테이블과의 연결은 조각 1에서 */
export type FeedItem = {
  id: string;
  category: CategorySlug;
  title: string;
  /** 출처가 사진을 주고 쓸 수 있을 때만. 없으면 글자 표지 */
  imageUrl: string | null;
  /** 'contain'이면 변경금지 사진(공공누리 제3유형): 자르지 않고 연회색 판 위에 사진 전체를 줄여 넣는다 */
  imageFit?: "contain";
  /** 'YYYY-MM-DD' */
  startsOn: string;
  /** 'YYYY-MM-DD', 끝나는 날이 없으면(상시) null */
  endsOn: string | null;
  /** 'HH:MM', 하루 행사의 시작 시간 */
  startsAt?: string | null;
  /** 장소 줄: '마포구 망원한강공원', '온라인 K-MOOC'. 책은 '마포중앙도서관 소장' */
  place: string;
  /** 조건 딱지: 신청 필요, 선착순 30명 … */
  tags: string[];
};

/** 자르면 안 되는 사진의 이용 허락(수집이 image_license에 넣는 글) */
export const NO_CROP_LICENSE = "공공누리 제3유형";

/** 카드·상세·저장 창 사진의 맞춤 클래스 */
export const imageFitClass = (item: Pick<FeedItem, "imageFit">) =>
  item.imageFit === "contain" ? "object-contain bg-surface-section" : "object-cover";
