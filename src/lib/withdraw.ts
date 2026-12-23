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
  // 이 기기 로그아웃은 여기서 하지 않는다. 액션 안에서 쿠키를 지우면 그 지시는 응답이 브라우저에 닿을 때(느린 카카오·슬랙 뒤)
  // 적용돼, 그사이 다른 탭에서 로그인한 계정의 쿠키까지 지운다(node_modules/next/dist/docs/app/api-reference/functions/cookies.md
  // 'Understanding Cookie Behavior'). 탈퇴가 끝나면 화면이 따로 clearWithdrawnSession을 불러 withdrawnSessionCleanup으로 판단한다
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

/**
 * 탈퇴 화면을 열 때 getUser 결과로 갈 곳을 정한다.
 * 로그인 서버의 일시 오류(네트워크·429·5xx)면 탈퇴 버튼 없이 다시 시도 화면, 세션이 없거나 무효(401·403)면 피드로.
 * 일시 오류를 '로그인 안 함'으로 보면 로그인한 사람이 까닭 없이 피드로 튕긴다
 */
export function withdrawPageGate(user: unknown, error: { name?: string; status?: number } | null) {
  if (error && isAuthOutage(error)) return "retry" as const;
  if (error || !user) return "feed" as const;
  return "show" as const;
}

/**
 * 탈퇴가 끝난 뒤 이 기기의 세션 쿠키를 지울지, 그 요청의 getClaims 결과로만 정한다(withdraw/actions.ts clearWithdrawnSession).
 * - sub가 탈퇴한 계정: 지운다
 * - sub가 다른 계정: 다른 탭에서 새로 로그인한 것이니 그대로 둔다
 * - sub 없이 일시 장애가 아닌 오류: 계정이 이미 없어 확인에 실패한 것이니 지운다
 *   (대칭 키 프로젝트의 getClaims는 getUser로 확인해 지워진 계정에서 실패한다 https://supabase.com/docs/reference/javascript/auth-getclaims)
 * - 로그인 서버의 일시 장애(isAuthOutage): 누구 쿠키인지 알 수 없어 그대로 둔다
 * 오류도 sub도 없으면 세션이 없는 것이라 지울 것이 없다
 */
export function withdrawnSessionCleanup(
  withdrawnId: string,
  sub: string | null | undefined,
  error: { name?: string; status?: number } | null | undefined,
): "clear" | "keep" {
  if (sub) return sub === withdrawnId ? "clear" : "keep";
  if (error && !isAuthOutage(error)) return "clear";
  return "keep";
}

/**
 * 탈퇴한 계정 id를 적어 두는 표시 쿠키. 탈퇴 액션(withdraw/actions.ts withdraw)이 성공 응답에 '쓴다'.
 * 쿠키를 지우는 게 아니라 하나 더 쓰는 것이라, 기다리는 사이 다른 탭에서 로그인한 계정의 세션을 건드리지 않는다.
 * clearWithdrawnSession 요청이 실패하거나 그 전에 창을 닫아 지운 계정의 세션 쿠키가 남아도, 로그인 확인(supabase/server.ts
 * signedInDb, 화면의 currentUser와 서버 액션이 함께 씀)이 로그인 없음으로 본다(signedInUserId).
 * 위조해도 괜찮다: 할 수 있는 일은 표시와 같은 계정, 곧 자기 세션을 로그아웃된 것으로 보이게 하는 것뿐이다
 */
export const WITHDRAWN_COOKIE = "yujaem_withdrawn";

/**
 * 표시 쿠키의 수명(초). 지운 계정의 액세스 토큰이 끝날 때까지는 남아 있어야 한다.
 * 이 프로젝트 토큰 수명은 1시간(supabase/config.jsonc jwt_expiry 3600, https://supabase.com/docs/guides/auth/sessions)이다.
 * 나중에 토큰 수명을 늘려도 덮이게 넉넉히 1주로 둔다. 값은 계정 id뿐이라 오래 남아도 해가 없다
 */
export const WITHDRAWN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

/**
 * 로그인한 계정 id. getClaims로 확인한 sub가 탈퇴 표시(WITHDRAWN_COOKIE)와 같으면 지워진 계정의 남은 세션이라 로그인 없음(null).
 * 다르면 다른 탭에서 새로 로그인한 계정이라 그대로 로그인으로 본다
 */
export function signedInUserId(mark: string | null | undefined, sub: string | null | undefined): string | null {
  if (!sub) return null;
  return mark === sub ? null : sub;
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
