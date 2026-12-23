// 가입 전 약관 동의 확인(auth/actions.ts join). 동의 창이 보여 준 약관 판(agreed)을 받아 지금 판(current)과 견준다:
// 창을 연 뒤 약관이 바뀌어 배포되었으면, 보지 않은 새 판에 동의한 것으로 적지 않고 다시 확인하게 한다
export type ConsentCheck = "ok" | "failed" | "terms-changed";

export function consentCheck(agreed: string | null, current: string): ConsentCheck {
  if (!agreed || !current) return "failed";
  return agreed === current ? "ok" : "terms-changed";
}
