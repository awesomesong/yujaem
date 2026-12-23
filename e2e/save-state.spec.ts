import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 로그인에서 돌아온 표시(login=done·saved=1)는 세션(계정)이 확인될 때만 알림으로 보인다.
// 로그인하지 않은 채 그 주소를 열면 알림 없이 주소에서 표시만 지운다(src/components/login-flow.tsx)
// 로그인은 slice-8-save.spec.ts처럼 로컬에서만 켜지는 테스트 로그인(src/app/auth/test-login.ts)이 대신한다
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

const toast = (page: Page) => page.getByRole("region", { name: /알림/ }).locator("li");

for (const query of ["login=done&saved=1", "saved=1"]) {
  test(`로그인하지 않은 채 /?${query} 를 열면 알림 없이 주소의 표시만 지운다`, async ({ page }) => {
    await page.goto(`/?${query}`);
    // 주소가 지워졌다 = 표시를 읽는 효과가 이미 돌았다. 그 뒤에도 알림이 없어야 한다
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("main article").first()).toBeVisible();
    await expect(toast(page)).toHaveCount(0);
    await expect(page.getByText("로그인했어요")).toHaveCount(0);
    await expect(page.getByText("저장했어요")).toHaveCount(0);
  });
}

test("로그인 전 하트로 로그인하면 '로그인했어요' 다음 '저장했어요'가 차례로 뜬다", async ({ page }) => {
  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "동의하고 시작하기" }).click();

  await expect(toast(page)).toContainText("로그인했어요");
  await expect(toast(page)).toContainText("저장했어요");
  await expect(page).toHaveURL(/\/$/);
});

/** 로그인 창에서 동의하고 로그인한다. 테스트 로그인은 할 때마다 새 계정이다 */
async function logIn(page: Page) {
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "동의하고 시작하기" }).click();
  await expect(sheet).toHaveCount(0, { timeout: 15_000 });
}

/**
 * 첫 카드를 찜하고, 그 요청을 붙잡아 둔 채 상세로 옮겨 뺀다. Next는 화면을 옮기면 앞 서버 액션의 답을 기다리지 않고
 * 다음 것을 보내므로(src/lib/serial-by-key.ts), 뒤 요청이 앞질러 가지 않는지 볼 수 있다
 */
async function saveThenUnsaveOnDetail(page: Page) {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let sent = 0;
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() !== "POST" || !req.headers()["next-action"]) return route.fallback();
    sent += 1;
    if (sent === 1) await held;
    return route.continue();
  });
  const card = page.locator("main article").first();
  await card.getByRole("button", { name: "저장", exact: true }).click();
  await expect.poll(() => sent).toBe(1);
  await card.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/items\//);
  await page.getByRole("button", { name: "저장 취소" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("button", { name: "저장", exact: true }).filter({ visible: true }).first()).toBeVisible();
  // 앞질러 가는 요청이 있다면 나갈 만큼 기다린다. '보내지 않음'은 기다릴 신호가 없다
  await page.waitForTimeout(1000);
  expect(sent).toBe(1);
  return { release, sent: () => sent };
}

test("찜하고 답이 오기 전에 상세로 옮겨 빼도, 요청이 차례로 가서 실제로도 빠져 있다", async ({ page }) => {
  await page.goto("/saved");
  await logIn(page);
  await page.goto("/");
  const { release, sent } = await saveThenUnsaveOnDetail(page);
  release();
  await expect.poll(sent).toBe(2);
  await expect(toast(page)).toContainText("저장함에서 뺐어요");
  await page.goto("/saved");
  await expect(page.getByRole("heading", { name: "저장한 항목이 없어요" })).toBeVisible();
});

test("빼기가 기다리는 사이 다른 탭에서 계정이 바뀌면, 새 계정의 찜을 지우지 않는다", async ({ page, context }) => {
  await page.goto("/saved");
  await logIn(page);
  await page.goto("/");
  const { release, sent } = await saveThenUnsaveOnDetail(page);

  // 다른 탭: 새 계정으로 로그인해 같은 항목을 찜해 둔다
  const other = await context.newPage();
  await context.clearCookies();
  await other.goto("/");
  await other.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  await logIn(other);
  await other.goto("/saved");
  await expect(other.locator("main article")).toHaveCount(1);

  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && !!r.request().headers()["next-action"] && sent() === 2,
  );
  release();
  await answered;
  await other.reload();
  await expect(other.locator("main article")).toHaveCount(1);
  await expect(other.locator("main article").getByRole("button", { name: "저장 취소" })).toBeVisible();
});

test("저장은 됐는데 답만 끊기면, 실제 저장 목록을 다시 불러와 하트가 찬다", async ({ page }) => {
  await page.goto("/saved");
  await logIn(page);
  await page.goto("/");
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() !== "POST" || !req.headers()["next-action"]) return route.fallback();
    await route.fetch(); // 서버에는 닿는다
    return route.abort("connectionreset");
  });
  const card = page.locator("main article").first();
  await card.getByRole("button", { name: "저장", exact: true }).click();
  await expect(toast(page)).toContainText("저장하지 못했어요");
  await expect(card.getByRole("button", { name: "저장 취소" })).toBeVisible();
});
