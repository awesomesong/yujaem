import { describe, expect, it } from "vitest";
import { loginFailure } from "./login-notices";

// 로그인 없이 돌아온 이유: 직접 취소했을 때와 오류를 다른 문장으로 알린다(design/briefs/error-states.md 16)
describe("loginFailure", () => {
  const kind = (query: string) => loginFailure(new URLSearchParams(query));

  it("카카오·구글 화면에서 취소하면 cancelled", () => {
    expect(kind("error=access_denied&error_description=User+denied+access")).toBe("cancelled");
  });

  it("같은 access_denied라도 Supabase가 error_code를 붙였으면(차단된 사용자 등) failed", () => {
    expect(kind("error=access_denied&error_code=user_banned")).toBe("failed");
  });

  it("서버 오류나 이유 없음은 failed", () => {
    expect(kind("error=server_error&error_code=unexpected_failure")).toBe("failed");
    expect(kind("")).toBe("failed");
  });
});
