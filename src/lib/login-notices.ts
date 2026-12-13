// 로그인에서 돌아온 주소로 보일 알림을 정한다: '로그인했어요' 먼저, 하트가 저장됐으면 이어서 '저장했어요'
// (04-spec.md 수용 조건 5, DESIGN.md Toast)
import { safeNext, withParam } from "./saved";

export type LoginNotice = "login" | "saved";

/** 로그인이 끝난 뒤 돌아갈 주소: 사이트 안 경로 + login=done(+ saved=1) */
export function loginReturnPath(next: string, saved: boolean): string {
  const path = withParam(safeNext(next), "login", "done");
  return saved ? withParam(path, "saved", "1") : path;
}

/** 주소의 login=done·saved=1을 보일 차례대로 */
export function loginNotices(params: URLSearchParams): LoginNotice[] {
  const out: LoginNotice[] = [];
  if (params.get("login") === "done") out.push("login");
  if (params.get("saved") === "1") out.push("saved");
  return out;
}
