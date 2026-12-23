import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 저장함 정렬은 주소의 sort로 남는다: 종료 임박순(기본) = /saved, 최근 저장순 = /saved?sort=recent
// 저장 순서와 끝나는 날 순서가 다르게 4개를 저장해 두 정렬이 서로 다른 순서인지 본다.
// 가짜 출처 seoul-culture: 01은 12.20, 06은 12.25, 09는 12.28, 17은 1.5에 끝난다(오늘은 그 전이어야 진행 중)
// 로그인은 로컬 개발 서버 + 로컬 Supabase에서만 켜지는 테스트 로그인(src/app/auth/test-login.ts). 로그인마다 새 사용자
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

const card = (page: Page, n: string) =>
  page
    .locator("main article")
    .filter({ hasText: `가짜 무료 전시 ${n}` })
    .first();
const sortButton = (page: Page) => page.getByRole("button", { name: /종료 임박순|최근 저장순/ });
const order = (page: Page) =>
  page
    .locator("main article")
    .filter({ visible: true })
    // 카드 제목(h3)의 번호만. 카드 전체 글은 제목 뒤에 날짜가 붙어 숫자가 이어진다
    .evaluateAll((cards) => cards.map((c) => c.querySelector("h3")?.textContent?.match(/가짜 무료 전시 (\d+)$/)?.[1]));

/** 하트를 누르고 서버 저장(서버 액션 POST)이 끝날 때까지 기다린다. 저장 시각 순서가 누른 순서와 같아야 한다 */
async function save(page: Page, n: string, login = false) {
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await card(page, n).getByRole("button", { name: "저장", exact: true }).click();
  if (login) {
    await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
    await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "동의하고 시작하기" }).click();
  }
  await saved;
  await expect(card(page, n).getByRole("button", { name: "저장 취소" })).toBeVisible();
}

async function pickSort(page: Page, label: string) {
  await sortButton(page).click();
  await page.getByRole("menuitemradio", { name: label }).click();
}

test("정렬을 바꾸면 주소의 sort가 바뀌고, 새로 고쳐도·상세에 다녀와도 그 정렬이 남는다", async ({ page }) => {
  await page.goto("/?region=all");
  await save(page, "01", true);
  for (const n of ["17", "06", "09"]) await save(page, n);

  await page.goto("/saved");
  await expect(page.locator("main article")).toHaveCount(4);
  await expect(sortButton(page)).toHaveText("종료 임박순");
  expect(await order(page)).toEqual(["01", "06", "09", "17"]);

  await pickSort(page, "최근 저장순");
  await expect(page).toHaveURL(/\/saved\?sort=recent$/);
  await expect(sortButton(page)).toHaveText("최근 저장순");
  await expect.poll(() => order(page)).toEqual(["09", "06", "17", "01"]);

  await page.reload();
  await expect(sortButton(page)).toHaveText("최근 저장순");
  expect(await order(page)).toEqual(["09", "06", "17", "01"]);

  await page.locator("main article").first().locator('a[href^="/items/"]').click();
  await expect(page).toHaveURL(/\/items\//);
  await page.goBack();
  await expect(page).toHaveURL(/\/saved\?sort=recent$/);
  await expect.poll(() => order(page)).toEqual(["09", "06", "17", "01"]);

  // 기본 정렬로 돌아가면 sort를 뺀다
  await pickSort(page, "종료 임박순");
  await expect(page).toHaveURL(/\/saved$/);
  await expect.poll(() => order(page)).toEqual(["01", "06", "09", "17"]);
});

test("모르는 sort 값은 종료 임박순으로 본다", async ({ page }) => {
  await page.goto("/?region=all");
  await save(page, "01", true);
  await save(page, "17");

  await page.goto("/saved?sort=xxx");
  await expect(sortButton(page)).toHaveText("종료 임박순");
  await expect(page.locator("main article")).toHaveCount(2);
  expect(await order(page)).toEqual(["01", "17"]);
});
