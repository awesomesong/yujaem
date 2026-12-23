// 내 계정에 보일 이름·이메일. 카카오·구글이 준 값이라 없거나 모양이 다를 수 있어, 비어 있지 않은 글자만 쓴다
export type AccountInfo = { name: string | null; email: string | null };

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** 로그인 토큰의 내용(claims)에서 이름과 이메일을 꺼낸다 */
export function accountInfo(claims: { email?: unknown; user_metadata?: unknown }): AccountInfo {
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  return { name: text(meta.name) ?? text(meta.full_name), email: text(claims.email) };
}
