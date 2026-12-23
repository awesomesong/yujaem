// 소셜 로그인 콜백의 순서(src/app/auth/callback/route.ts가 실제 DB를 넣는다).
// 동의한 약관 판을 세션 교환보다 먼저 본다: 교환한 뒤에 틀린 것을 알고 signOut하면, 같은 브라우저의 다른 탭에서
// 끝낸 로그인과 진행 중인 로그인 확인 값까지 지워지기 때문이다
import { loginFailure } from "./login-notices";
import { safeNext, withParam } from "./saved";

export type LoginCallbackDeps = {
  /** 코드를 세션으로 바꾼다. 성공하면 true */
  exchange: (code: string) => Promise<boolean>;
  /** 세션이 생긴 뒤의 마무리. 돌아갈 주소(src/app/auth/finish-login.ts) */
  finish: () => Promise<string>;
};

/** 돌아갈 주소. 취소·실패면 원래 화면에서 로그인 창을 다시 열고 이유를 알린다 */
export async function loginCallback(params: URLSearchParams, termsVersion: string, deps: LoginCallbackDeps) {
  const code = params.get("code");
  const agreed = params.get("terms") === termsVersion;
  if (code && agreed && (await deps.exchange(code))) return deps.finish();
  return withParam(safeNext(params.get("next")), "login", loginFailure(params));
}
