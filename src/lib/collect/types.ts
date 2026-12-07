// 출처 하나 = Source 구현 하나. 흐름은 venture/docs/tech/collection.md 1절
import type { CategorySlug } from "../categories";

export type RejectReason = "유료" | "끝남" | "분야 모름" | "지역 모름" | "재료비" | "응답 모양";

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

/** 출처 지역 글 → 시·군·구 코드. regions 표에서 만든다 */
export type RegionLookup = (sidoName: string, sigunguName: string) => { sidoCode: string; sigunguCode: string } | null;

export type NormalizeContext = { today: string; region: RegionLookup };

export interface Source {
  id: string;
  /** 출처 API를 페이지로 부른다. 응답 모양이 다르면 던진다 */
  fetchPages(): AsyncIterable<unknown[]>;
  normalize(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected;
}

export const isRejected = (x: ItemDraft | Rejected): x is Rejected => "rejected" in x;
