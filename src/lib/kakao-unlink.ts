// 카카오 연결 끊기(실제). 앱 어드민 키 + 회원번호 방식: Supabase는 카카오 액세스 토큰을 보관하지 않는다
// https://developers.kakao.com/docs/latest/ko/kakaologin/rest-api (연결 해제)
import type { Unlink } from "./withdraw";

export const KAKAO_UNLINK_URL = "https://kapi.kakao.com/v1/user/unlink";

export function kakaoUnlink(adminKey: string, fetcher: typeof fetch = fetch): Unlink {
  return async (kakaoUserId) => {
    const res = await fetcher(KAKAO_UNLINK_URL, {
      method: "POST",
      headers: {
        Authorization: `KakaoAK ${adminKey}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: new URLSearchParams({ target_id_type: "user_id", target_id: kakaoUserId }),
      signal: AbortSignal.timeout(10_000),
    });
    // 오류 글에 키나 회원번호를 넣지 않는다
    if (!res.ok) throw new Error(`카카오 연결 끊기 응답 ${res.status}`);
  };
}
