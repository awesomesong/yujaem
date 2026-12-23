// 출처 하나 = Source 구현 하나. 흐름은 docs/tech/collection.md 1절
import type { CategorySlug } from "../categories";

export type RejectReason =
  | "유료"
  | "끝남"
  | "취소·연기"
  | "분야 모름"
  | "지역 모름"
  | "재료비"
  | "링크 없음"
  | "응답 모양"
  | "어린이·수험서"
  | "국내 책 아님"
  // 책: ISBN 부가기호가 비어 아동 책인지 알 수 없음
  | "독자 대상 모름"
  | "대상 아님"
  // 평생학습: 교육이 이미 시작한 오프라인 강좌
  | "이미 시작"
  // 공연행사·평생학습: 내용 칸이 비었거나 제목뿐
  | "정보 부족"
  // 원문 점검(check-originals.ts)이 숨긴 이유
  | "링크 죽음"
  | "유료 문구";

/** unclearFee: 요금 글에 '무료'가 있는데도 거른 행사 한 줄('제목 | 요금 글'). 잘못 거른 무료 행사를 사람이 찾게 남긴다 */
export type Rejected = { rejected: RejectReason; unclearFee?: string };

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
  /** 취업만: 사는 곳과 상관없이 신청하는 나라 사업. 시·도 전체 사업은 sidoCode만 있고 sigunguCode가 null */
  isNationwide?: boolean;
  /** 취업만: 신청 기간이 날짜도 상시도 아니라 '기간은 원문 확인'으로 보인다 */
  periodUnclear?: boolean;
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
  /** 책만: 이 책을 인기 대출로 가진 도서관. 같은 책이 여러 도서관에서 오면 수집이 합친다 */
  holdings?: Holding[];
};

/** 책을 가진 도서관 한 곳과 그 도서관 인기 대출 순위 */
type Holding = { libCode: string; rank: number };
/** 소장 줄에 보일 도서관. 누리집이 '○○에서 보기' 링크가 된다 */
export type Library = { libCode: string; name: string; sidoCode: string; sigunguCode: string; homepage: string };
/** 저장해 둔 도서관 목록과 이번에 이어 받을 목록 쪽(1부터) */
export type LibraryList = { libraries: Library[]; page: number };

/** 여러 날에 걸쳐 한 바퀴를 도는 출처(책)가 한 번 실행 뒤 남기는 것 */
export type CycleReport = {
  /** 다음 실행이 이어 부를 자리. 한 바퀴를 다 돌았으면 null */
  next: string | null;
  /** 이번에 부른 도서관. 그 도서관의 지난 소장 줄을 이번 것으로 바꾼다 */
  visited: Library[];
  /** 이번에 도서관 목록에서 받은 쓸 수 있는 도서관. 저장해 둔 목록에 넣거나 고친다 */
  listed: Library[];
  /** 이번에 목록을 부르기 시작한 쪽. 1이면 목록의 새 바퀴가 시작된다 */
  listFrom: number;
  /** 다음 실행이 이어 받을 목록 쪽. 목록 바퀴를 다 돌았으면 null: 그 바퀴에 안 나온 도서관을 지운다 */
  listNext: number | null;
  /** 부르기 전에 거른 도서관 수(이유별) */
  skipped: Partial<Record<RejectReason, number>>;
};

/** 출처 호출 하나가 실패했거나 오래 걸린 기록. 나중에 원인을 찾으려고 collect_runs.call_issues에 남긴다 */
export type CallIssue = {
  /** 무엇을 부르다: '도서관 목록 2쪽', '인기 대출 111125' */
  target: string;
  kind: "빈 응답" | "시간 초과" | "그 밖의 오류" | "느림";
  /** 오류 글. 키는 가린다. 느림이면 빈 글 */
  detail: string;
  /** 같은 것을 몇 번째 부른 것인가 */
  tries: number;
  ms: number;
  /** 부르기 시작한 때(ISO) */
  at: string;
};

export type RegionHit = { sidoCode: string; sigunguCode: string };
/** 시·도 짧은 이름 + 시·군·구 이름(별칭) → 코드. regions 표에서 만든다 */
export type RegionLookup = (sidoName: string, sigunguName: string) => RegionHit | null;
/** 법정동 시·군·구 5자리 → regions 줄 */
export type RegionCodeLookup = (sigunguCode: string) => RegionHit | null;

export type NormalizeContext = { today: string; region: RegionLookup; regionCode?: RegionCodeLookup };

/** 가져오기에 주는 것. 상세를 부르는 출처는 이미 저장한 항목의 원본(상세 포함)을 다시 쓴다 */
export type FetchContext = {
  today: string;
  existing: Map<string, unknown>;
  /** 지역 표. 가져오기 단계에서 지역을 가려야 하는 출처(책: 도서관 주소)가 쓴다 */
  regions?: NormalizeContext;
  /** 바퀴 출처만: 지난 실행이 남긴 자리 */
  cursor?: string | null;
  /** 책만: 저장해 둔 도서관 목록과 이번에 이어 받을 목록 쪽 */
  libraryList?: LibraryList;
  /** 바퀴 출처만: 가져오기를 마치며 남긴다 */
  report?: (r: CycleReport) => void;
  /** 실패했거나 오래 걸린 호출을 실행 기록에 남긴다. 부를 때마다 바로 남겨 가져오기가 중간에 실패해도 남는다 */
  callIssue?: (issue: CallIssue) => void;
};

export interface Source {
  id: string;
  /** 출처 API를 페이지로 부른다. 응답 모양이 다르면 던진다 */
  fetchPages(ctx?: FetchContext): AsyncIterable<unknown[]>;
  normalize(raw: unknown, ctx: NormalizeContext): ItemDraft | Rejected;
  /** 여러 날에 걸쳐 한 바퀴를 도는 출처. '사라진 것 내리기' 대신 소장 줄로 gone을 정한다 */
  cycle?: boolean;
}

export const isRejected = (x: ItemDraft | Rejected): x is Rejected => "rejected" in x;
