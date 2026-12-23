// 로그인하기 전에 누른 하트의 항목. 취소·실패로 돌아왔을 때 로그인 창에 다시 보이려고 이 탭에만 둔다.
// 주소에 두면 남이 만든 링크로 엉뚱한 항목이 저장될 수 있고, 쿠키에 두면 여러 탭의 항목이 섞인다
// https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
import type { FeedItem } from "./item";

const KEY = "login_item";

/** null이면 잊는다. 저장소를 막아 둔 브라우저에서는 다시 보이지 않을 뿐 로그인은 된다 */
export function rememberLoginItem(item: FeedItem | null) {
  try {
    // 먼저 지운다: 공간이 모자라 setItem이 실패해도 이전 항목이 남아 대신 저장되지 않게
    sessionStorage.removeItem(KEY);
    if (item) sessionStorage.setItem(KEY, JSON.stringify(item));
  } catch {}
}

export function rememberedLoginItem(): FeedItem | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
