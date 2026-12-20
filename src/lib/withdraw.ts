// 회원 탈퇴 순서(spec.md 만드는 순서 11). 바깥 서비스(카카오·Supabase·슬랙)는 인자로 받아 테스트에서는 가짜를 넣는다
// 카카오: 탈퇴 과정에 반드시 연결 해제를 넣는다 https://developers.kakao.com/docs/latest/ko/kakaologin/common (회원 탈퇴)

/** 카카오 회원번호로 앱 연결을 끊는다. 실패하면 throw */
export type Unlink = (kakaoUserId: string) => Promise<void>;

export type WithdrawDeps = {
  unlink: Unlink;
  /** Supabase 계정 삭제. 저장·동의 기록은 on delete cascade로 함께 지워진다. 실패하면 throw */
  deleteUser: (userId: string) => Promise<void>;
  /** 운영자 알림(슬랙). 없으면 보내지 않는다 */
  alert?: (text: string) => Promise<void>;
  /**
   * 계정을 지운 바로 다음에 부른다(이 기기 로그아웃). 느린 카카오·슬랙보다 먼저 해서, 기다리는 사이
   * 다른 탭에서 새로 로그인한 계정의 쿠키까지 지우지 않게 한다
   */
  afterDelete?: () => Promise<void>;
};

/** 회원번호 같은 개인정보는 알림에 넣지 않는다 */
export const UNLINK_FAILED_ALERT = "[유잼 탈퇴] 카카오 연결 끊기 실패 1건. 탈퇴는 처리했어요";

/**
 * getUser 오류가 '로그인 없음·끊김'이 아니라 로그인 서버의 일시 오류인지.
 * 네트워크 실패는 AuthRetryableFetchError(status 0), 요청 제한은 429, 서버 오류는 5xx. 토큰 문제는 401·403이라 해당하지 않는다
 * https://supabase.com/docs/reference/javascript/auth-error-codes
 */
export function isAuthOutage(error: { name?: string; status?: number }) {
  if (error.name === "AuthRetryableFetchError") return true;
  return typeof error.status === "number" && (error.status === 0 || error.status === 429 || error.status >= 500);
}

type Identity = { provider: string; id?: string; identity_data?: Record<string, unknown> | null };

/** Supabase 계정의 연결 정보에서 카카오 회원번호를 찾는다. 카카오로 로그인한 적이 없으면 null */
export function kakaoIdOf(identities: Identity[]): string | null {
  const kakao = identities.find((i) => i.provider === "kakao");
  if (!kakao) return null;
  const data = kakao.identity_data ?? {};
  const id = data.provider_id ?? data.sub ?? kakao.id;
  return typeof id === "string" && id ? id : null;
}

/**
 * 계정을 지우고 카카오 연결을 끊는다. 연결 끊기가 실패해도 탈퇴는 막지 않고(약관 제8조) 운영자에게 건수만 알린다.
 * 계정 삭제가 실패하면 throw해 화면이 '탈퇴하지 못했어요'를 보인다
 */
export async function withdrawAccount(
  user: {
    id: string;
    kakaoId: string | null;
    /** 카카오로 연결된 계정인지. 연결됐는데 회원번호를 못 찾으면 끊지 못한 것으로 알린다(기본: kakaoId가 있으면) */
    kakaoLinked?: boolean;
  },
  deps: WithdrawDeps,
) {
  // 계정을 먼저 지운다: 삭제가 실패하면 아무것도 바꾸지 않은 채 throw해, 카카오 연결만 끊긴 어중간한 탈퇴가 남지 않는다.
  // 카카오 회원번호는 미리 받아 두었으므로(user.kakaoId) 계정이 지워진 뒤에도 연결을 끊을 수 있다
  await deps.deleteUser(user.id);
  await deps.afterDelete?.();
  let unlinkFailed = (user.kakaoLinked ?? false) && !user.kakaoId;
  if (user.kakaoId) {
    try {
      await deps.unlink(user.kakaoId);
    } catch {
      unlinkFailed = true;
    }
  }
  if (unlinkFailed && deps.alert) {
    try {
      await deps.alert(UNLINK_FAILED_ALERT);
    } catch {
      // 알림이 실패해도 탈퇴는 끝났다
    }
  }
  return { unlinkFailed };
}
