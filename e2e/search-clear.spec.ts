import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 검색어 지우기(X): 검색칸만 비우고 주소의 q와 걸러진 결과가 남던 버그(PR #56 머지 뒤 브라우저 확인에서 발견)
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

test("검색어 지우기(X)를 누르면 주소의 q도 빠지고 걸러지기 전 피드로 돌아간다", async ({ page }) => {
  await page.goto("/?region=11110&q=%EA%B0%80%EC%A7%9C");
  await expect(searchBox(page)).toHaveValue("가짜");
  await expect(visibleCards(page)).toHaveCount(1);

  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(page).not.toHaveURL(/[?&]q=/);
  await expect(page).toHaveURL(/region=11110/);
  await expect(searchBox(page)).toHaveValue("");

  // 지운 뒤 분야를 바꿔도 보이지 않는 검색어가 따라붙지 않는다
  await page.getByRole("navigation", { name: "분야" }).getByRole("button", { name: "교육", exact: true }).click();
  await expect(page).toHaveURL(/category=education/);
  await expect(page).not.toHaveURL(/[?&]q=/);
});

test("주소에 q가 없을 때 X는 검색칸만 비운다(주소는 그대로)", async ({ page }) => {
  await page.goto("/?region=11110");
  await searchBox(page).fill("전시");
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(searchBox(page)).toHaveValue("");
  await expect(page).toHaveURL(/\/\?region=11110$/);
});
