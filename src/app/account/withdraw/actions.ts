"use server";

// 회원 탈퇴(spec.md 만드는 순서 11). 계정 삭제는 비밀 키가 필요해 서버에서만 한다
// https://supabase.com/docs/guides/auth/managing-user-data (Deleting users) · https://supabase.com/docs/reference/javascript/auth-admin-deleteuser
import { redirect } from "next/navigation";
import { slackAlert } from "@/lib/collect/alert";
import { kakaoUnlink } from "@/lib/kakao-unlink";
import { adminDb } from "@/lib/supabase/clients";
import { userDb } from "@/lib/supabase/server";
import { isAuthOutage, kakaoIdOf, type Unlink, withdrawAccount } from "@/lib/withdraw";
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
        // 계정을 지운 바로 다음에 이 기기를 로그아웃한다(느린 카카오·슬랙보다 먼저).
        // 계정이 없어져 Supabase 요청은 실패하지만 local은 쿠키를 먼저 지운다(auth/actions.ts signOut). 탈퇴는 이미 끝났으니 실패해도 넘어간다
        afterDelete: async () => {
          await (await userDb()).auth.signOut({ scope: "local" }).catch(() => undefined);
        },
      },
    );
  } catch {
    return { error: "failed" };
  }
  return { ok: true };
}
