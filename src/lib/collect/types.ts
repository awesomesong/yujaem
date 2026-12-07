// 출처 하나 = Source 구현 하나. 흐름은 venture/docs/tech/collection.md 1절
import type { CategorySlug } from "../categories";

export type RejectReason =
  | "유료"
  | "끝남"
  | "취소·연기"
  | "분야 모름"
  | "지역 모름"
  | "재료비"
  | "링크 없음"
  | "응답 모양";

export type Rejected = { rejected: RejectReason };

/** 출처 한 건을 무료 항목으로 고른 것. DB items 칸과 같은 뜻(status·시각 칸은 저장할 때 붙는다) */
export type ItemDraft = {
  sourceItemId: string;
  category: CategorySlug;
  title: string;
  creatorText: string | null;
  startsOn: string | null;
  endsOn: string | null;
  applyEndsOn: string | null;
  timeText: string | null;
  placeName: string | null;
  address: string | null;
  sidoCode: string | null;
  sigunguCode: string | null;
  isOnline: boolean;
  lat: number | null;
  lng: number | null;
  targetText: string | null;
  conditions: string[];
  freeBasis: string;
  originalUrl: string;
  originalSite: string;
  imageUrl: string | null;
  imageLicense: string | null;
  /** 피드 순서(최근 등록순)의 기준 날짜. 출처가 주지 않으면 null → 저장할 때 처음 받은 날 */
  listedOn: string | null;
  raw: unknown;
};

export type RegionHit = { sidoCode: string; sigunguCode: string };
/** 시·도 짧은 이름 + 시·군·구 이름(별칭) → 코드. regions 표에서 만든다 */
export type RegionLookup = (sidoName: string, sigunguName: string) => RegionHit | null;
/** 법정동 시·군·구 5자리 → regions 줄 */
export type RegionCodeLookup = (sigunguCode: string) => RegionHit | null;

export type NormalizeContext = { today: string; region: RegionLookup; regionCode?: RegionCodeLookup };

/** 가져오기에 주는 것. 상세를 부르는 출처는 이미 저장한 항목의 원본(상세 포함)을 다시 쓴다 */
export type FetchContext = { today: string; existing: Map<string, unknown> };

export interface Source {
  id: string;
  /** 출처 API를 페이지로 부른다. 응답 모양이 다르면 던진다 */
  fetchPages(ctx?: FetchContext): AsyncIterable<unknown[]>;
  normalize(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected;
}

export const isRejected = (x: ItemDraft | Rejected): x is Rejected => "rejected" in x;
