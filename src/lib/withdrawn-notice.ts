// '탈퇴했어요' 알림을 탈퇴한 그 탭에만 한 번 보이기.
// 주소(?withdrawn=1)는 누구나 링크로 만들 수 있고 쿠키는 모든 탭이 함께 써서, 탭마다 따로인 sessionStorage에 표시를 남긴다
// https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
const KEY = "yujaem:withdrawn";

/** 탈퇴가 끝난 탭에 표시를 남긴다 */
export function markWithdrawn() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 알림만 빠진다
  }
}

/** 표시가 있으면 지우고 true(한 번만) */
export function takeWithdrawn(): boolean {
  try {
    if (sessionStorage.getItem(KEY) !== "1") return false;
    sessionStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
