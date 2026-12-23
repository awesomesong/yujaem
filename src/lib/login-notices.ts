// 로그인에서 돌아온 주소로 보일 알림을 정한다: '로그인했어요' 먼저, 하트가 저장됐으면 이어서 '저장했어요'
// (spec.md 수용 조건 5, DESIGN.md Toast)
import { safeNext, withParam } from "./saved";

export type LoginNotice = "login" | "saved";

/** 로그인이 끝난 뒤 돌아갈 주소: 사이트 안 경로 + login=done(+ saved=1) */
export function loginReturnPath(next: string, saved: boolean): string {
  const path = withParam(safeNext(next), "login", "done");
  return saved ? withParam(path, "saved", "1") : path;
}

/** 로그인·동의 창에 보일 이유. terms-changed는 동의 창을 연 뒤 약관이 바뀌어 새 판으로 다시 확인할 때(join이 돌려줌) */
export type LoginFailure = "cancelled" | "failed" | "terms-changed";

/** 주소(login=)로 돌아오는 실패 이유는 취소·실패뿐. 약관 바뀜은 주소로 오지 않아 링크로 만들 수 없다(가입 전 동의는 login=consent) */
const FAILURES: readonly string[] = ["cancelled", "failed"] satisfies LoginFailure[];

/** 주소의 login 값이 로그인 창을 다시 열 이유인지 */
export function asLoginFailure(value: string | null): LoginFailure | null {
  return value && FAILURES.includes(value) ? (value as LoginFailure) : null;
}

/**
 * 로그인 없이 돌아온 이유. 공급자 화면에서 취소하면 access_denied만 온다.
 * Supabase가 거절한 것(차단된 사용자 등)은 access_denied라도 error_code가 붙는다
 * https://github.com/supabase/auth/blob/master/internal/api/external.go getErrorQueryString
 */
export function loginFailure(params: URLSearchParams): LoginFailure {
  return params.get("error") === "access_denied" && !params.get("error_code") ? "cancelled" : "failed";
}

/**
 * 주소의 login=done·saved=1을 보일 차례대로. 세션(계정)이 확인될 때만 보인다:
 * 로그인하지 않은 채 /?login=done&saved=1 같은 주소를 열어도 '로그인했어요'·'저장했어요'가 뜨지 않게
 */
export function loginNotices(params: URLSearchParams, signedIn = true): LoginNotice[] {
  if (!signedIn) return [];
  const out: LoginNotice[] = [];
  if (params.get("login") === "done") out.push("login");
  if (params.get("saved") === "1") out.push("saved");
  return out;
}
