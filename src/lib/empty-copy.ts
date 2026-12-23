// 빈 상태·오류 문구(시안 캔버스 Error-* 아트보드). 견본 페이지와 실제 화면이 함께 쓴다
import type { EmptyKind } from "@components/empty-state";

export type EmptyCopy = { kind: EmptyKind; title: string; description: string; primary: string; secondary?: string };

/** 고른 지역에 항목이 없을 때. primary는 한 단계 넓힌 지역('서울 전체 보기'·'전국 보기') */
export const noResults = (place: string, wider: string): EmptyCopy => ({
  kind: "no-results",
  title: `${place}엔 아직 무료 항목이 없어요`,
  description: "범위를 넓히면 더 찾을 수 있어요.",
  primary: wider,
  secondary: "다른 분야 보기",
});

/** 조사 '로/으로': 끝 글자가 한글이면 받침으로 고르고(받침 없음·ㄹ은 '로'), 한글이 아니면 읽는 소리를 몰라 '(으)로' */
function ro(word: string) {
  const code = word.trim().charCodeAt(word.trim().length - 1) - 0xac00;
  if (code < 0 || code > 11171) return "(으)로";
  const jong = code % 28; // 0 = 받침 없음, 8 = ㄹ
  return jong === 0 || jong === 8 ? "로" : "으로";
}

/** 검색어에 맞는 항목이 없을 때. 지역이 빈 것처럼 읽히지 않게 검색어를 보이고, 주 버튼은 검색어 지우기.
 * secondary는 한 단계 넓힌 지역(같은 검색어로), 전국이면 없음 */
export const searchNoResults = (q: string, wider: string): EmptyCopy => ({
  kind: "no-results",
  title: `'${q}'${ro(q)} 찾은 무료 프로그램이 없어요`,
  description: "다른 단어로 찾거나 검색어를 지워 보세요.",
  primary: "검색어 지우기",
  ...(wider ? { secondary: wider } : {}),
});

export const SAVED_EMPTY: EmptyCopy = {
  kind: "saved-empty",
  title: "저장한 항목이 없어요",
  description: "마음에 드는 항목에서 하트를 누르면 여기 모여요.",
  primary: "피드 보기",
};

export const LOAD_FAILED: EmptyCopy = {
  kind: "load-failed",
  title: "목록을 불러오지 못했어요",
  description: "잠시 뒤 다시 시도해 주세요.",
  primary: "다시 시도",
};

/** 탈퇴 화면을 열 때 로그인 서버가 잠깐 응답하지 않을 때. 그림·설명·버튼은 LOAD_FAILED 그대로, '목록'이 없는 화면이라 제목만 바꾼다 */
export const WITHDRAW_LOAD_FAILED: EmptyCopy = { ...LOAD_FAILED, title: "지금은 탈퇴 화면을 열 수 없어요" };

export const OFFLINE: EmptyCopy = {
  kind: "offline",
  title: "인터넷 연결이 끊겼어요",
  description: "와이파이나 모바일 데이터 연결을 확인해 주세요.",
  primary: "다시 시도",
};

export const PAGE_NOT_FOUND: EmptyCopy = {
  kind: "page-not-found",
  title: "찾는 페이지가 없어요",
  description: "주소가 바뀌었거나 기간이 끝나 내려간 항목이에요.",
  primary: "피드로 가기",
};
