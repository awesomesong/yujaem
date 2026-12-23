"use server";

// 회원 탈퇴(spec.md 만드는 순서 11). 계정 삭제는 비밀 키가 필요해 서버에서만 한다
// https://supabase.com/docs/guides/auth/managing-user-data (Deleting users) · https://supabase.com/docs/reference/javascript/auth-admin-deleteuser
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { slackAlert } from "@/lib/collect/alert";
import { kakaoUnlink } from "@/lib/kakao-unlink";
import { adminDb } from "@/lib/supabase/clients";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import { userDb } from "@/lib/supabase/server";
import { authStorageKey, sessionCookieNames } from "@/lib/supabase/session-cookies";
import {
  isAuthOutage,
  kakaoIdOf,
  type Unlink,
  WITHDRAWN_COOKIE,
  WITHDRAWN_COOKIE_MAX_AGE,
  withdrawAccount,
  withdrawnSessionCleanup,
} from "@/lib/withdraw";
import { testLoginEnabled } from "../../auth/test-login";

/** 로컬 E2E(테스트 로그인)에서는 카카오를 부르지 않는다. 운영에서 키가 없으면 실패로 보고 운영자에게 알린다 */
function unlinker(): Unlink {
  if (testLoginEnabled()) return async () => {};
  const key = process.env.KAKAO_ADMIN_KEY;
  if (!key) return async () => Promise.reject(new Error("KAKAO_ADMIN_KEY 없음"));
  return kakaoUnlink(key);
}

export type WithdrawError = "failed" | "account-changed";

/**
 * 성공하면 { ok: true }(화면이 표시를 남기고 피드를 새로 연다 → '탈퇴했어요'), 실패하면 { error }를 돌려줘 화면에 남는다.
 * expectedUserId는 탈퇴 화면이 보여 준 계정: 다른 탭에서 계정을 바꿨으면 확인하지 않은 계정을 지우지 않는다
 */
export async function withdraw(expectedUserId: string): Promise<{ ok: true } | { error: WithdrawError }> {
  // getClaims는 만료 전 토큰을 서버 확인 없이 믿으므로, 되돌릴 수 없는 삭제 앞에서는 getUser로 Auth 서버에 세션을 확인한다
  // https://supabase.com/docs/reference/javascript/auth-getuser
  const { data, error } = await (await userDb()).auth.getUser();
  // 로그인 서버가 잠깐 응답하지 않으면 화면에 남아 다시 시도하게 한다. 로그인이 없거나 끊겼으면 피드로
  if (error && isAuthOutage(error)) return { error: "failed" };
  if (error || !data.user) redirect("/");
  const user = data.user;
  if (user.id !== expectedUserId) return { error: "account-changed" };
  const admin = adminDb();
  // 탈퇴 알림(카카오 연결 끊기 실패)만 따로 받는 채널. 비우면 운영 알림 채널로(원문 점검 알림과 같은 방식)
  const webhook = process.env.SLACK_KAKAO_DELETE_WEBHOOK_URL || process.env.SLACK_WEBHOOK_URL;
  try {
    await withdrawAccount(
      {
        id: user.id,
        kakaoId: kakaoIdOf(user.identities ?? []),
        // 탈퇴 화면과 같은 기준으로 카카오 연결을 본다(page.tsx): 연결 정보나 처음 로그인한 회사
        kakaoLinked:
          (user.identities ?? []).some((i) => i.provider === "kakao") || user.app_metadata.provider === "kakao",
      },
      {
        unlink: unlinker(),
        deleteUser: async (id) => {
          const { error: deleteError } = await admin.auth.admin.deleteUser(id);
          if (deleteError) throw deleteError;
        },
        // 테스트 로그인 계정은 카카오 회원번호가 없어 '끊기 실패'가 되므로, 운영자에게 가짜 알림이 가지 않게 한다
        alert: webhook && !testLoginEnabled() ? slackAlert(webhook) : undefined,
      },
    );
  } catch {
    return { error: "failed" };
  }
  // 여기서는 세션 쿠키를 지우지 않는다: 쿠키 삭제는 이 응답이 브라우저에 닿을 때 적용되는데, 카카오·슬랙을 기다리는 사이
  // 다른 탭에서 로그인한 계정의 쿠키까지 지울 수 있다(node_modules/next/dist/docs/app/api-reference/functions/cookies.md 81-84).
  // 로그아웃은 화면이 clearWithdrawnSession으로 따로 한다.
  // 대신 '탈퇴한 계정' 표시 쿠키를 쓴다(지우지 않고 하나 더 쓰는 것이라 다른 탭의 세션은 그대로다). clearWithdrawnSession이
  // 실패하거나 그 전에 창을 닫아도, 지운 계정의 세션은 로그인 확인(supabase/server.ts signedInDb)이 로그인 없음으로 본다(withdraw.ts WITHDRAWN_COOKIE)
  (await cookies()).set(WITHDRAWN_COOKIE, user.id, { ...sessionCookieOptions(), maxAge: WITHDRAWN_COOKIE_MAX_AGE });
  return { ok: true };
}

/**
 * 탈퇴가 끝난 뒤 화면이 부른다. 이 요청의 getClaims 결과로만 이 기기를 로그아웃할지 정한다(withdraw.ts withdrawnSessionCleanup):
 * 탈퇴한 계정이거나, 계정이 이미 없어 확인에 실패하면 지우고, 다른 탭에서 새로 로그인한 계정이거나 로그인 서버의 일시 장애면 그대로 둔다.
 * 쿠키 속 토큰을 직접 풀어 읽지 않는다: 라이브러리의 쿠키 형식이 바뀌면 깨지므로 getClaims만 믿는다.
 * 이 요청이 끊기는 드문 경우(창을 닫음, 네트워크 실패) 지운 계정의 세션 쿠키는 토큰이 끝나 새로 고침이 실패할 때까지 남는다.
 * 그래도 로그인 확인(supabase/server.ts signedInDb)이 탈퇴 표시로 로그인 없음으로 보므로, 화면도 서버 액션(하트 저장 등)도
 * 로그인 전처럼 동작한다. 그래서 proxy.ts에 따로 정리 코드를 두지 않는다.
 * 한계: 쿠키를 읽은 뒤 응답이 닿기 전 아주 짧은 사이에 다른 탭이 로그인하면 그 쿠키는 지워질 수 있다. 완전한 원자성은 없다.
 * 또 auth-js가 스스로 세션을 지우는 경우(대칭 키 프로젝트에서 getClaims가 지워진 계정을 확인할 때, 토큰 새로 고침 실패)에는
 * PKCE 확인 값 쿠키도 지워질 수 있다. 라이브러리 안쪽 동작이라 여기서 막지 않는다
 */
export async function clearWithdrawnSession(withdrawnUserId: string): Promise<void> {
  const db = await userDb();
  // 계정이 이미 지워져 getUser는 실패한다. getClaims의 sub·오류로 판단한다 https://supabase.com/docs/reference/javascript/auth-getclaims
  const { data, error } = await db.auth.getClaims();
  if (withdrawnSessionCleanup(withdrawnUserId, data?.claims?.sub, error) !== "clear") return;
  const store = await cookies();
  // signOut을 쓰지 않고 세션 토큰 쿠키(쪼개진 조각 포함)만 지운다: signOut은 PKCE 확인 값(…-code-verifier)까지 지워,
  // 탈퇴를 기다리는 사이 다른 탭에서 시작한 소셜 로그인이 실패한다(session-cookies.ts). 계정은 이미 지워져 서버에 알릴 세션도 없다.
  // 이 쓰기는 getClaims 등 Supabase 클라이언트의 쓰기보다 뒤라, 같은 이름이면 이것이 마지막 지시가 된다.
  // SUPABASE_URL은 userDb가 이미 확인했다
  const names = sessionCookieNames(
    store.getAll().map((c) => c.name),
    authStorageKey(process.env.SUPABASE_URL ?? ""),
  );
  // 지우는 쿠키의 속성(path 등)이 쓸 때와 같아야 브라우저가 같은 쿠키로 본다(cookie-options.ts). maxAge 0은 바로 만료(cookies.md 'Deleting cookies')
  for (const name of names) store.set(name, "", { ...sessionCookieOptions(), maxAge: 0 });
}
