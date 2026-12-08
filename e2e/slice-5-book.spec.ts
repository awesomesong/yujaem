import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 5 끝났다는 점검: 내 지역 도서관 소장 표시
// 가짜 출처(library.fake.ts): 마포 2곳·강남 1곳. '가짜 함께 읽는 소설'은 세 곳 모두, '가짜 강남 투자 입문'은 강남만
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
  const res = await request.get("/api/cron/collect/library?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
  const run = await res.json();
  expect(run.free).toBe(4);
  expect(run.rejected).toMatchObject({ "링크 없음": 1, "지역 모름": 1 });
});

test("마포구에서는 마포 도서관 소장, 강남구에서는 강남 도서관 소장으로 보인다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?category=book&region=11440");
  await expect(card(page, "가짜 함께 읽는 소설")).toHaveCount(1);
  await expect(card(page, "가짜 함께 읽는 소설")).toContainText("가짜 망원도서관 외 1곳 소장");
  await expect(card(page, "가짜 마포에서 빌리는 에세이")).toContainText("가짜 마포중앙도서관 소장");
  await expect(card(page, "가짜 강남 투자 입문")).toHaveCount(0);

  await page.goto("/?category=book&region=11680");
  await expect(card(page, "가짜 함께 읽는 소설")).toContainText("가짜 강남구립도서관 소장");
  await expect(card(page, "가짜 강남 투자 입문")).toHaveCount(1);
  await expect(card(page, "가짜 마포에서 빌리는 에세이")).toHaveCount(0);

  // 전국: 같은 책은 한 번만
  await page.goto("/?category=book&region=all");
  await expect(card(page, "가짜 함께 읽는 소설")).toHaveCount(1);
  await expect(card(page, "가짜 함께 읽는 소설")).toContainText("외 2곳 소장");
  expect(errors).toEqual([]);
});

test("상세: 저자·출판사, 날짜 줄 없이 소장 줄, 원문은 고른 지역 도서관 누리집", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?category=book&region=11440");
  await card(page, "가짜 마포에서 빌리는 에세이").getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("가짜 마포에서 빌리는 에세이");
  await expect(page.getByText("가짜 수필가 ; 가짜 번역가 · 가짜 출판사")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "가짜 마포중앙도서관 소장" })).toBeVisible();
  await expect(page.locator("dt", { hasText: "날짜" })).toHaveCount(0);
  const link = page.getByRole("link", { name: /가짜 마포중앙도서관에서 보기/ });
  await expect(link).toHaveAttribute("href", "https://mplib.example.org/");
  await expect(page.getByText("도서관 정보나루", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
