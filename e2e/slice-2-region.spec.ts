import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 2 끝났다는 점검: 지역을 바꾸면 그 시·군·구 항목만 보인다
// 가짜 출처: 마포구 30개(전시 29 + 교육 1), 종로구 1개('가짜 무료 전시 03'). 로컬 Supabase + `supabase db reset` 뒤(harness.md L4)
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

const visibleCards = (page: Page) => page.locator("main article").filter({ visible: true });
const title = (page: Page) => page.getByRole("heading", { level: 1 });

async function pickRegion(page: Page, from: string, steps: (picker: ReturnType<Page["getByRole"]>) => Promise<void>) {
  await page.getByRole("button", { name: from, exact: true }).click();
  const picker = page.getByRole("dialog");
  await steps(picker);
  await picker.getByRole("button", { name: "확인" }).click();
}

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

test("처음엔 전국, 시·군·구를 고르면 그 구 항목만 보이고 다음 방문에도 기억한다", async ({ page, context }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(title(page)).toHaveText(/오늘 전국에서/);
  await expect(visibleCards(page)).toHaveCount(24);

  await pickRegion(page, "전국", async (picker) => {
    await picker.getByRole("button", { name: "서울", exact: true }).click();
    await picker.getByRole("button", { name: "종로구", exact: true }).click();
  });
  await expect(page).toHaveURL(/region=11110/);
  await expect(title(page)).toHaveText(/오늘 종로구에서/);
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(visibleCards(page).first()).toContainText("가짜 무료 전시 03");

  // 기억: 주소 없이 다시 들어와도 종로구
  await expect.poll(async () => (await context.cookies()).find((c) => c.name === "region")?.value).toBe("11110");
  await page.goto("/");
  await expect(title(page)).toHaveText(/오늘 종로구에서/);
  await expect(visibleCards(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("구·군 이름으로 찾아 고른다", async ({ page }) => {
  await page.goto("/?region=all");
  await pickRegion(page, "전국", async (picker) => {
    await picker.getByRole("textbox", { name: "구·군 이름으로 찾기" }).fill("마포");
    await picker.getByRole("button", { name: "서울 마포구" }).click();
  });
  await expect(page).toHaveURL(/region=11440/);
  await expect(title(page)).toHaveText(/오늘 마포구에서/);
  await expect(visibleCards(page)).toHaveCount(24);
  await expect(page.getByText("가짜 공연장")).toHaveCount(0);
});

test("항목 없는 지역은 빈 화면, '전국 보기'로 넓힌다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?region=26");
  await expect(page.getByText("부산엔 아직 무료 항목이 없어요")).toBeVisible();
  await expect(visibleCards(page)).toHaveCount(0);
  await page.getByRole("link", { name: "전국 보기" }).click();
  await expect(page).toHaveURL(/region=all/);
  await expect(visibleCards(page)).toHaveCount(24);
  expect(errors).toEqual([]);
});

test("분야를 바꿔도 지역은 그대로, 빈 구는 '서울 전체 보기'로 넓힌다", async ({ page }) => {
  await page.goto("/?region=11110");
  await page.getByRole("navigation", { name: "분야" }).getByRole("button", { name: "교육", exact: true }).click();
  await expect(page).toHaveURL(/region=11110/);
  await expect(page).toHaveURL(/category=education/);
  await expect(page.getByText("종로구엔 아직 무료 항목이 없어요")).toBeVisible();
  await expect(page.getByRole("link", { name: "다른 분야 보기" })).toBeVisible();

  await page.getByRole("link", { name: "서울 전체 보기" }).click();
  await expect(page).toHaveURL(/region=11(&|$)/);
  await expect(page).toHaveURL(/category=education/);
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(visibleCards(page).first()).toContainText("가짜 교육");
});
