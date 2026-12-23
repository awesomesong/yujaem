import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 1 끝났다는 점검: 가짜 출처로 수집 → 피드 → 더 불러오기 → 상세 → 원문 링크
// 로컬 Supabase가 켜져 있고 `supabase db reset` 직후여야 한다(harness.md L4). 실제 출처는 부르지 않는다
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
  const run = await res.json();
  expect(run.free).toBe(31);
  expect(run.rejected).toEqual({ 유료: 1, 끝남: 1, "분야 모름": 1, 재료비: 1, "지역 모름": 1 });
});

test("비밀값 없이 수집 경로를 부르면 막는다", async ({ request }) => {
  expect((await request.get("/api/cron/collect/seoul-culture?fake=1")).status()).toBe(401);
});

test("피드에 무료 항목만 최근 등록순으로 보이고, 내리면 더 불러온다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const cards = page.locator("main article");
  // 조각 5 테스트가 같은 DB에 넣는 책 카드('○○ 소장')는 빼고 센다
  const cultureCards = cards.filter({ hasNotText: /소장|취업/ });
  await expect(cards).toHaveCount(24);
  // 최근 등록순: 오늘 등록한 항목이 맨 앞
  await expect(cultureCards.first()).toContainText("가짜 무료 전시 01");
  for (const hidden of [
    "가짜 유료 공연",
    "가짜 끝난 전시",
    "가짜 기타 행사",
    "가짜 재료비 체험",
    "가짜 지역 모름 전시",
  ]) {
    await expect(page.getByText(hidden)).toHaveCount(0);
  }
  await expect(cultureCards.first()).toContainText("마포구 가짜 미술관");

  await cards.last().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 4000);
  await expect(cultureCards).toHaveCount(31);
  expect(errors).toEqual([]);
});

test("분야를 고르면 그 분야만 보인다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "분야" }).getByRole("button", { name: "교육", exact: true }).click();
  await expect(page).toHaveURL(/category=education/);
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator("main article")).toContainText("가짜 교육");
});

test("카드를 누르면 상세가 열리고, 원문은 서울문화포털 새 창 링크다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await page.getByRole("link", { name: "가짜 무료 전시 01" }).click();
  await expect(page).toHaveURL(/\/items\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("가짜 무료 전시 01");
  for (const label of ["날짜", "시간", "장소", "대상"])
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  await expect(page.getByText("마포구 가짜 미술관").filter({ visible: true })).toHaveCount(1);

  const source = page.getByRole("link", { name: /서울문화포털에서 보기/ });
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute("href", /^https:\/\/culture\.seoul\.go\.kr\/.*cultcode=900000/);
  await expect(source).toHaveAttribute("target", "_blank");
  expect(errors).toEqual([]);
});

test("없는 항목 주소는 '찾는 페이지가 없어요'", async ({ page }) => {
  await page.goto("/items/00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("찾는 페이지가 없어요")).toBeVisible();
});
