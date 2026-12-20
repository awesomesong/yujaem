// 뒤로 가기 하나로: 앞 화면이 이 사이트면 뒤로 가고, 아니면(새 탭·다른 사이트·주소로 바로 들어옴) fallback으로 간다.
// 상세·약관·탈퇴 화면의 뒤로 버튼과 탈퇴 '취소'가 모두 이 함수를 쓴다

type Env = {
  /** Navigation API의 canGoBack. 없는 브라우저는 undefined */
  canGoBack?: boolean;
  referrer: string;
  origin: string;
  historyLength: number;
};

/**
 * 뒤로 가면 이 사이트 화면인지.
 * - Navigation API의 기록 목록은 같은 사이트(출처)의 이어진 화면만 담아 canGoBack으로 정확히 안다
 *   (https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-navigation-cangoback)
 * - 없는 브라우저(예: 사파리 26.2 전)는 처음 들어온 곳(referrer)으로 짐작한다. 출처는 URL로 정확히 비교한다:
 *   앞부분만 비교하면 yujaem.com.evil.org 같은 주소도 같은 사이트로 본다. 사이트 안에서 옮긴 것은 알 수 없어 fallback으로 간다
 */
export function canGoBackInApp(env: Env): boolean {
  if (typeof env.canGoBack === "boolean") return env.canGoBack;
  if (!env.referrer || env.historyLength <= 1) return false;
  try {
    return new URL(env.referrer).origin === env.origin;
  } catch {
    return false;
  }
}

export function goBack(router: { back(): void; replace(href: string): void }, fallback: string) {
  const navigation = (window as { navigation?: { canGoBack?: boolean } }).navigation;
  const env = {
    canGoBack: navigation?.canGoBack,
    referrer: document.referrer,
    origin: location.origin,
    historyLength: history.length,
  };
  // 갈 곳이 없으면 기록을 덮어써, 뒤로 가기로 떠난 화면에 다시 오지 않게 한다
  if (canGoBackInApp(env)) router.back();
  else router.replace(fallback);
}
