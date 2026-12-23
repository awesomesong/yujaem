import { readdirSync } from "node:fs";
import { expect, test } from "vitest";

// Supabase는 파일 이름 앞 번호로 마이그레이션을 구분한다. 번호가 같으면 나중 파일이 운영 DB에 들어가지 않는다(PR #118과 #121에서 있었던 일).
// CI가 PR을 그때의 main과 합친 상태로 돌려, 먼저 합쳐진 PR의 번호와 겹쳐도 잡는다
// https://supabase.com/docs/guides/deployment/database-migrations
test("DB 마이그레이션 번호는 겹치지 않는다. 겹치면 아직 합치지 않은 파일의 번호를 바꾼다", () => {
  const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql"));
  const version = (f: string) => f.split("_")[0];
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((f) => files.some((g) => g !== f && version(g) === version(f)))).toEqual([]);
});
