import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 8 끝났다는 점검: 로그인 전 저장 → 로그인 → 저장함에 남는다(spec.md 만드는 순서 8)
// 로그인은 로컬 개발 서버 + 로컬 Supabase에서만 켜지는 테스트 로그인(src/app/auth/test-login.ts)이 대신한다.
// 로그인할 때마다 새 사용자라 테스트끼리 저장이 섞이지 않는다. 실제 소셜 로그인은 사람이 손으로 확인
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
});

const toast = (page: Page) => page.getByRole("region", { name: /알림/ }).locator("li");

test("로그인 전에 하트를 누르면 로그인 창이 뜨고, 로그인하면 그 항목이 저장함에 남는다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const first = page.locator("main article").first();
  await expect(first).toContainText("가짜 무료 전시 01");
  await first.getByRole("button", { name: "저장", exact: true }).click();

  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("로그인하고 저장해요");
  await expect(sheet).toContainText("가짜 무료 전시 01");
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "동의하고 시작하기" }).click();

  // 같은 피드로 돌아와 하트가 차 있고 '저장했어요' 알림. 주소에 표시용 값은 남지 않는다
  await expect(page).toHaveURL(/\/$/);
  await expect(toast(page)).toContainText("저장했어요");
  await expect(page.locator("main article").first().getByRole("button", { name: "저장 취소" })).toBeVisible();

  await page.goto("/saved");
  await expect(page.getByRole("heading", { name: "저장함" })).toBeVisible();
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator("main article")).toContainText("가짜 무료 전시 01");
  expect(errors).toEqual([]);
});

test("저장함에서 하트를 끄면 카드는 제자리에 남고, 되돌리기로 다시 저장된다", async ({ page }) => {
  await page.goto("/");
  await page.locator("main article").nth(1).getByRole("button", { name: "저장", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "동의하고 시작하기" }).click();
  await expect(toast(page)).toContainText("저장했어요");

  await page.goto("/saved");
  const card = page.locator("main article");
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: "저장 취소" }).click();
  await expect(toast(page)).toContainText("저장함에서 뺐어요");
  await expect(card).toHaveCount(1);
  await expect(card.getByRole("button", { name: "저장", exact: true })).toBeVisible();

  await toast(page).getByRole("button", { name: "되돌리기" }).click();
  await expect(card.getByRole("button", { name: "저장 취소" })).toBeVisible();
  // 서버에 다시 저장된 뒤(알림 '저장했어요') 새로 고쳐도 남아 있다
  await expect(toast(page).filter({ hasText: "저장했어요" })).toBeVisible();
  await page.reload();
  await expect(page.locator("main article")).toHaveCount(1);
});

test("로그인 전 머리줄 저장함 하트는 로그인 창을 열고, 로그인 뒤 저장함으로 간다", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "저장함" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("로그인하고 저장함 보기");
  await sheet.getByRole("button", { name: "Google 계정으로 로그인" }).click();
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "동의하고 시작하기" }).click();

  await expect(page).toHaveURL(/\/saved$/);
  await expect(page.getByText("저장한 항목이 없어요")).toBeVisible();
});

test("로그아웃은 확인 창을 거치고, 계정 메뉴에는 로그아웃과 회원 탈퇴가 있다", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("header").getByRole("button", { name: "저장함" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Google 계정으로 로그인" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "동의하고 시작하기" }).click();
  await expect(page).toHaveURL(/\/saved$/);

  if (info.project.name === "pc") {
    await page.locator("header").getByRole("button", { name: "내 계정" }).click();
    const menu = page.getByRole("menu");
    await expect(menu).toContainText("테스트 사용자");
    await expect(menu.getByRole("menuitem", { name: "회원 탈퇴" })).toBeVisible();
    await menu.getByRole("menuitem", { name: "로그아웃" }).click();
  } else {
    await page.locator("header").getByRole("link", { name: "내 계정" }).click();
    await expect(page.getByRole("heading", { name: "내 계정" })).toBeVisible();
    await expect(page.getByRole("button", { name: "회원 탈퇴" })).toBeVisible();
    await page.getByRole("button", { name: "로그아웃" }).click();
  }
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText("로그아웃할까요?");
  await confirm.getByRole("button", { name: "확인" }).click();
  // 로그인해야 보는 화면에서 로그아웃하면 피드로, 머리줄은 로그인 전으로
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/");
  await expect(page.locator("header").getByRole("button", { name: "저장함" })).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "내 계정" })).toHaveCount(0);
});
