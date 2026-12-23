// 계정 지우기를 한곳에서 한다: 회원 탈퇴(account/withdraw/actions.ts), 동의 창 닫기(auth/actions.ts leave),
// 가입 전 계정 정리(api/cron/clean-unjoined)가 같이 쓴다. 순서와 실패 처리는 withdraw.ts withdrawAccount
// https://supabase.com/docs/reference/javascript/auth-admin-deleteuser
import type { User } from "@supabase/supabase-js";
import { testLoginEnabled } from "@/app/auth/test-login";
import { slackAlert } from "@/lib/collect/alert";
import { kakaoUnlink } from "@/lib/kakao-unlink";
import { adminDb } from "@/lib/supabase/clients";
import { kakaoIdOf, type Unlink, withdrawAccount } from "@/lib/withdraw";

/** 로컬 E2E(테스트 로그인)에서는 카카오를 부르지 않는다. 운영에서 키가 없으면 실패로 보고 운영자에게 알린다 */
function unlinker(): Unlink {
  if (testLoginEnabled()) return async () => {};
  const key = process.env.KAKAO_ADMIN_KEY;
  if (!key) return async () => Promise.reject(new Error("KAKAO_ADMIN_KEY 없음"));
  return kakaoUnlink(key);
}

/** 계정을 지우고 카카오 연결을 끊는다. 계정 삭제가 실패하면 throw */
export async function deleteAccount(user: User) {
  // 탈퇴 알림(카카오 연결 끊기 실패)만 따로 받는 채널. 비우면 운영 알림 채널로(원문 점검 알림과 같은 방식)
  const webhook = process.env.SLACK_KAKAO_DELETE_WEBHOOK_URL || process.env.SLACK_WEBHOOK_URL;
  return withdrawAccount(
    {
      id: user.id,
      kakaoId: kakaoIdOf(user.identities ?? []),
      // 탈퇴 화면과 같은 기준으로 카카오 연결을 본다(account/withdraw/page.tsx): 연결 정보나 처음 로그인한 회사
      kakaoLinked:
        (user.identities ?? []).some((i) => i.provider === "kakao") || user.app_metadata.provider === "kakao",
    },
    {
      unlink: unlinker(),
      deleteUser: async (id) => {
        const { error } = await adminDb().auth.admin.deleteUser(id);
        if (error) throw error;
      },
      // 테스트 로그인 계정은 카카오 회원번호가 없어 '끊기 실패'가 되므로, 운영자에게 가짜 알림이 가지 않게 한다
      alert: webhook && !testLoginEnabled() ? slackAlert(webhook) : undefined,
    },
  );
}

/**
 * 아직 가입 전인 계정만 지운다. 가입 전인지는 unjoined_users 한 곳의 정의로, 지우기 바로 앞에서 다시 본다:
 * 목록을 읽은 뒤 동의하고 가입한 계정을 지우지 않게. 지웠으면 true, 확인이나 삭제가 실패하면 throw
 */
export async function deleteUnjoined(userId: string, idle: string) {
  const admin = adminDb();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  if (findError) throw findError;
  const { data, error } = await admin.rpc("unjoined_users", { idle }).eq("user_id", userId);
  if (error) throw new Error(error.message);
  if (data.length === 0) return false;
  await deleteAccount(found.user);
  return true;
}
