import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// 약관 동의는 가입할 때 한 번만: 소셜 로그인 뒤 동의 기록이 없는 사람(가입 전)에게만 동의 창을 연다(src/components/login-flow.tsx).
// 로그인은 로컬에서만 켜지는 테스트 로그인(src/app/auth/test-login.ts)이 대신한다. e2e_login 쿠키에 이름을 넣으면 같은 계정으로 다시 로그인한다
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

const LOGIN_MS = 15_000;
const toast = (page: Page) => page.getByRole("region", { name: /알림/ }).locator("li");
const loginSheet = (page: Page) => page.getByRole("dialog", { name: "로그인하고 저장해요" });
const consentSheet = (page: Page) => page.getByRole("dialog", { name: "약관에 동의하면 바로 시작해요" });
const firstCard = (page: Page) => page.locator("main article").first();

/** 같은 계정으로 다시 로그인할 수 있게 이름을 정한다 */
async function fixAccount(context: BrowserContext, baseURL: string | undefined) {
  const name = `once-${randomUUID()}`;
  await context.addCookies([{ name: "e2e_login", value: name, url: baseURL ?? "" }]);
  return name;
}

/** 피드 첫 카드의 하트로 로그인 창을 열고 카카오로 로그인한다 */
async function heartLogin(page: Page) {
  await page.goto("/");
  await firstCard(page).getByRole("button", { name: "저장", exact: true }).click();
  await loginSheet(page).getByRole("button", { name: "카카오 로그인" }).click();
}

async function agree(page: Page) {
  const sheet = consentSheet(page);
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "동의하고 시작하기" }).click();
}

test("(가) 처음 로그인하면 동의 창이 뜨고, 동의하면 '로그인했어요' 다음 '저장했어요'가 뜨고 저장함에 있다", async ({
  page,
}) => {
  await page.goto("/");
  const href = await firstCard(page).locator("a").first().getAttribute("href");
  await heartLogin(page);
  await expect(consentSheet(page)).toBeVisible({ timeout: LOGIN_MS });
  await agree(page);

  await expect(toast(page)).toContainText("로그인했어요", { timeout: LOGIN_MS });
  await expect(toast(page)).toContainText("저장했어요");
  await expect(consentSheet(page)).toHaveCount(0);
  await page.goto("/saved");
  await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
});

test("(나) 동의한 계정은 로그아웃 뒤 다시 로그인하면 동의 창 없이 바로 로그인된다", async ({
  page,
  context,
  baseURL,
}) => {
  const name = await fixAccount(context, baseURL);
  await heartLogin(page);
  await agree(page);
  await expect(toast(page)).toContainText("로그인했어요", { timeout: LOGIN_MS });

  // 로그아웃: 세션 쿠키를 지우고 같은 계정 이름만 다시 넣는다
  await context.clearCookies();
  await context.addCookies([{ name: "e2e_login", value: name, url: baseURL ?? "" }]);
  await heartLogin(page);
  await expect(toast(page)).toContainText("로그인했어요", { timeout: LOGIN_MS });
  await expect(consentSheet(page)).toHaveCount(0);
});

test("(다) 두 줄을 다 고르기 전에는 '동의하고 시작하기'가 눌리지 않는다", async ({ page }) => {
  await heartLogin(page);
  const sheet = consentSheet(page);
  await expect(sheet).toBeVisible({ timeout: LOGIN_MS });
  const start = sheet.getByRole("button", { name: "동의하고 시작하기" });

  await expect(start).toHaveAttribute("aria-disabled", "true");
  await start.click({ force: true }); // 흐린 버튼을 사람이 눌러 보는 것처럼(Playwright는 aria-disabled면 기다린다)
  await sheet.getByRole("checkbox", { name: "만 14세 이상입니다" }).click();
  await expect(start).toHaveAttribute("aria-disabled", "true");
  await start.click({ force: true });
  await page.waitForTimeout(1000);
  await expect(sheet).toBeVisible();
  await expect(toast(page)).toHaveCount(0);
});

test("(라) 동의 창을 닫으면 로그인 전 상태이고, 같은 이름으로 다시 로그인하면 동의 창이 다시 뜬다", async ({
  page,
  context,
  baseURL,
}) => {
  await fixAccount(context, baseURL);
  await heartLogin(page);
  const sheet = consentSheet(page);
  await expect(sheet).toBeVisible({ timeout: LOGIN_MS });
  // 닫으면 서버가 가입 전 계정을 지우고 로그아웃한다(auth/actions.ts leave). 그 요청이 끝날 때까지 기다린다
  const left = page.waitForResponse((r) => r.request().method() === "POST");
  await sheet.getByRole("button", { name: "닫기" }).click();
  await left;
  await expect(sheet).toHaveCount(0);

  await page.goto("/");
  await firstCard(page).getByRole("button", { name: "저장", exact: true }).click();
  await expect(loginSheet(page)).toBeVisible();
  await loginSheet(page).getByRole("button", { name: "카카오 로그인" }).click();
  await expect(consentSheet(page)).toBeVisible({ timeout: LOGIN_MS });
});

test("(마) 동의 창을 둔 채 피드를 새로 열면 로그인 전 화면이고 하트를 누르면 로그인 창이 뜬다", async ({ page }) => {
  await heartLogin(page);
  await expect(consentSheet(page)).toBeVisible({ timeout: LOGIN_MS });

  await page.goto("/");
  await expect(firstCard(page)).toBeVisible();
  await expect(consentSheet(page)).toHaveCount(0);
  await firstCard(page).getByRole("button", { name: "저장", exact: true }).click();
  await expect(loginSheet(page)).toBeVisible();

  // 가입 전에는 탈퇴 화면도 로그인 전처럼 피드로 돌아간다
  await page.goto("/account/withdraw");
  await expect(page).toHaveURL(/\/$/);
});

test("(바) 로그인하지 않고 /?login=consent 를 열어 동의를 눌러도 로그인되지 않는다", async ({ page }) => {
  await page.goto("/?login=consent");
  await expect(consentSheet(page)).toBeVisible();
  await agree(page);

  // 로그인이 없어 가입하지 못하고 실패 이유와 함께 로그인 창이 열린다
  const sheet = page.getByRole("dialog", { name: "로그인", exact: true });
  await expect(sheet.getByRole("alert")).toHaveText("로그인하지 못했어요. 다시 시도해 주세요", { timeout: LOGIN_MS });
  await expect(page.getByText("로그인했어요")).toHaveCount(0);
});

test("(사) 동의 창을 연 뒤 약관이 바뀌었으면 체크를 풀고 알린 뒤, 다시 동의하면 로그인된다", async ({ page }) => {
  await heartLogin(page);
  const sheet = consentSheet(page);
  await expect(sheet).toBeVisible({ timeout: LOGIN_MS });

  // 창을 연 뒤 약관이 바뀐 것처럼: 첫 동의 요청의 약관 판을 옛 날짜로 바꿔 보내고, 뒤이어 새로 받는 화면의 판도 다른 날짜로 바꾼다
  const DATE = /\d{4}-\d{2}-\d{2}/;
  let sent = false;
  let received = false;
  await page.route("**/*", async (route) => {
    const req = route.request();
    const body = req.postData();
    if (!sent && req.method() === "POST" && body && DATE.test(body)) {
      sent = true;
      return route.continue({ postData: body.replace(DATE, "2000-01-01") });
    }
    if (sent && !received && req.method() === "GET" && req.headers().rsc) {
      const res = await route.fetch();
      const text = await res.text();
      const changed = text.replace(/("termsVersion":")\d{4}-\d{2}-\d{2}/g, "$12000-02-02");
      received = changed !== text;
      return route.fulfill({ response: res, body: changed });
    }
    return route.fallback();
  });

  const all = sheet.getByRole("checkbox", { name: "모두 동의합니다" });
  await agree(page);
  await expect(sheet.getByRole("alert")).toHaveText("약관이 바뀌었어요. 다시 확인해 주세요", { timeout: LOGIN_MS });
  await expect(all).not.toBeChecked();
  expect(received).toBe(true);

  // 화면이 든 판(2000-02-02)이 또 옛것이라 한 번 더 다시 확인하고, 지금 판을 받은 뒤 동의하면 가입된다
  await agree(page);
  await expect(all).not.toBeChecked({ timeout: LOGIN_MS });
  await agree(page);
  await expect(toast(page)).toContainText("로그인했어요", { timeout: LOGIN_MS });
});

test("(아) 가입한 회원이 /?login=consent 를 열어도 동의 창이 뜨지 않고 로그인이 유지된다", async ({ page }) => {
  await heartLogin(page);
  await agree(page);
  await expect(toast(page)).toContainText("로그인했어요", { timeout: LOGIN_MS });
  await page.goto("/?login=consent");
  await expect(page).toHaveURL(/\/$/);
  await expect(consentSheet(page)).toHaveCount(0);
  await expect(firstCard(page).getByRole("button", { name: "저장 취소" })).toBeVisible();
});

/** 한 탭에 계정 A의 동의 창을 둔 채, 다른 탭에서 가입 전 계정 B로 로그인한다 */
async function twoAccounts(page: Page, context: BrowserContext, baseURL: string | undefined) {
  await fixAccount(context, baseURL);
  await heartLogin(page);
  await expect(consentSheet(page)).toBeVisible({ timeout: LOGIN_MS });
  await fixAccount(context, baseURL);
  const other = await context.newPage();
  await heartLogin(other);
  await expect(consentSheet(other)).toBeVisible({ timeout: LOGIN_MS });
  return other;
}

test("(자) 다른 탭에서 다른 계정으로 로그인했으면, 옛 동의 창을 닫아도 그 계정은 지워지지 않는다", async ({
  page,
  context,
  baseURL,
}) => {
  const other = await twoAccounts(page, context, baseURL);
  const left = page.waitForResponse((r) => r.request().method() === "POST");
  await consentSheet(page).getByRole("button", { name: "닫기" }).click();
  await left;
  await agree(other);
  await expect(toast(other)).toContainText("로그인했어요", { timeout: LOGIN_MS });
});

test("(차) 다른 탭에서 다른 계정으로 로그인했으면, 옛 동의 창에서 동의해도 그 계정이 가입되지 않는다", async ({
  page,
  context,
  baseURL,
}) => {
  const other = await twoAccounts(page, context, baseURL);
  const joined = page.waitForResponse((r) => r.request().method() === "POST");
  await agree(page);
  await joined;
  await expect(consentSheet(page)).toHaveCount(0, { timeout: LOGIN_MS });
  await other.goto("/");
  await expect(other.getByRole("button", { name: "로그인", exact: true })).toBeVisible();
});

test("(카) 동의 창을 두고 떠난 기기는, 다른 기기에서 가입해도 로그인되지 않는다", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const name = await fixAccount(context, baseURL);
  await heartLogin(page);
  await expect(consentSheet(page)).toBeVisible({ timeout: LOGIN_MS });
  // 돌아온 주소에 회원 번호가 남지 않는다
  await expect(page).toHaveURL(/\/$/);

  const second = await browser.newContext({ baseURL });
  await second.addCookies([{ name: "e2e_login", value: name, url: baseURL ?? "" }]);
  const other = await second.newPage();
  await heartLogin(other);
  await agree(other);
  await expect(toast(other)).toContainText("로그인했어요", { timeout: LOGIN_MS });
  await other.goto("/account");
  await expect(other).toHaveURL(/\/account$/);

  await page.goto("/");
  await expect(page.getByRole("button", { name: "로그인", exact: true })).toBeVisible();
  await page.goto("/account/withdraw");
  await expect(page).toHaveURL(/\/$/);
  await second.close();
});
