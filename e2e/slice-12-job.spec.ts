import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 12 끝났다는 점검: 구직자가 신청하는 지원만 취업에 보이고, 기업·창업·농업인 대상과 마감된 사업은 보이지 않는다
// 가짜 출처(gov24.fake.ts): 대전 유성구·대전 전체·서구·세종. 전국 사업은 다른 E2E의 개수와 섞여 단위 테스트에서 본다
// 로컬 Supabase + `supabase db reset` 뒤(harness.md L4)
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

const visibleCards = (page: Page) => page.locator("main article").filter({ visible: true });
const card = (page: Page, title: string) => visibleCards(page).filter({ hasText: title });

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/gov24?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
  const run = await res.json();
  expect(run.free).toBe(4);
  expect(run.rejected).toEqual({ "대상 아님": 3, 끝남: 1 });
});

test("분야 줄에서 취업을 고르면 취업만 보이고, 다른 대상·마감된 사업은 없다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?region=30");
  await page.getByRole("navigation", { name: "분야" }).getByRole("button", { name: "취업" }).click();
  await expect(page).toHaveURL(/category=job/);
  await expect(visibleCards(page)).toHaveCount(3);
  for (const bad of ["창업", "기업", "농업", "마감"]) await expect(card(page, bad)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("구를 고르면 그 구와 시·도 전체 사업만 보인다", async ({ page }) => {
  await page.goto("/?category=job&region=30200");
  await expect(card(page, "가짜 유성 면접정장 대여")).toContainText("유성구");
  await expect(card(page, "가짜 유성 면접정장 대여")).toContainText("상시");
  await expect(card(page, "가짜 대전 청년 면접수당")).toContainText("기간은 원문 확인");
  await expect(card(page, "가짜 대전 서구 자격증 응시료 지원")).toHaveCount(0);
  await expect(card(page, "가짜 세종 정장대여")).toHaveCount(0);
});

test("상세: 기간은 원문 확인, 정부24에서 보기", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?category=job&region=30");
  await card(page, "가짜 대전 청년 면접수당").getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("가짜 대전 청년 면접수당");
  await expect(page.getByRole("definition").filter({ hasText: "기간은 원문 확인" })).toBeVisible();
  await expect(page.getByRole("link", { name: /정부24에서 보기/ })).toHaveAttribute(
    "href",
    /^https:\/\/plus\.gov\.kr\//,
  );
  // 이전 피드는 숨긴 채 남아 있어 보이는 것만 센다
  await expect(page.getByText("상시", { exact: true }).filter({ visible: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
