// 가입 마무리 순서(동의 창의 가입 액션 src/app/auth/actions.ts join이 finish-login.ts loginDeps로 실제 DB를 넣는다).
// 약관 동의 기록 없이는 가입을 끝내지 않는다: 동의 표시(terms)가 없거나 지금 약관 판과 다르거나 기록을 못 남기면
// 세션을 지우고 로그인 창을 실패로 다시 연다(spec.md 만드는 순서 11)
import { loginReturnPath } from "./login-notices";
import { safeNext, withParam } from "./saved";

export type CompleteLoginDeps = {
  /** 방금 로그인한 사람. 모르면 null */
  userId: () => Promise<string | null>;
  /** 동의 기록을 남기거나 이미 있으면 true, DB 오류면 false */
  recordConsent: (userId: string, termsVersion: string) => Promise<boolean>;
  addSave: (userId: string, itemId: string) => Promise<boolean>;
  /** 이 기기 로그아웃 */
  signOut: () => Promise<void>;
};

export async function completeLogin(params: URLSearchParams, termsVersion: string, deps: CompleteLoginDeps) {
  const next = safeNext(params.get("next"));
  const fail = async () => {
    await deps.signOut();
    return withParam(next, "login", "failed");
  };
  if (!termsVersion || params.get("terms") !== termsVersion) return fail();
  const userId = await deps.userId();
  if (!userId || !(await deps.recordConsent(userId, termsVersion))) return fail();
  const save = params.get("save");
  // 저장하지 못했으면(항목이 내려감 등) 하트가 빈 채로 돌아간다
  const saved = save ? await deps.addSave(userId, save) : false;
  return loginReturnPath(next, saved);
}
