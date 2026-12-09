import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 검색 0개 빈 화면과 X 뒤 포커스(PR #56 머지 뒤 브라우저 확인에서 발견)
// 가짜 출처: slice-2-region.spec.ts와 같은 seoul-culture 가짜 항목. 로컬 Supabase + `supabase db reset` 뒤(harness.md L4)
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

const visibleCards = (page: Page) => page.locator("main article").filter({ visible: true });
const searchBox = (page: Page) => page.getByRole("searchbox", { name: "검색" });

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

test("X로 지우면 포커스가 검색 칸에 남는다", async ({ page }) => {
  await page.goto("/?region=11110&q=%EA%B0%80%EC%A7%9C");
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(searchBox(page)).toBeFocused();
});

test("검색 0개는 지역 문구 대신 검색어를 보이고, '검색어 지우기'로 돌아간다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?region=11110&q=%EC%97%86%EB%8A%94%EB%A7%90zzz");
  await expect(visibleCards(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "'없는말zzz'에 맞는 무료 항목이 없어요" })).toBeVisible();
  await expect(page.getByText("종로구엔 아직 무료 항목이 없어요")).toHaveCount(0);

  // 넓힌 지역에서 같은 검색어로
  await expect(page.getByRole("link", { name: "서울 전체 보기" })).toHaveAttribute("href", /region=11&.*q=/);

  await page.getByRole("link", { name: "검색어 지우기" }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page).toHaveURL(/region=11110/);
  await expect(searchBox(page)).toHaveValue("");
  await expect(visibleCards(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});
