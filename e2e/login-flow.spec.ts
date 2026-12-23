import { existsSync } from "node:fs";
import { type BrowserContext, expect, type Page, type Route, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

// 로그인 표시와 실패 안내, 이 기기만 로그아웃(spec.md 수용 조건 5, DESIGN.md LoginSheet·Toast, design/briefs/error-states.md 16)
// 로그인은 slice-8-save.spec.ts와 같은 테스트 로그인. 취소·실패는 공급자가 돌려보내는 주소를 직접 연다
if (!process.env.SUPABASE_URL && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

const CANCELLED = "로그인을 취소했어요";
const FAILED = "로그인하지 못했어요. 다시 시도해 주세요";
const CANCEL_URL = "/auth/callback?error=access_denied&error_description=denied&next=%2F";

const toast = (page: Page) => page.getByRole("region", { name: /알림/ }).locator("li");
const header = (page: Page) => page.locator("header");
// 머리줄은 휴대폰 '내 계정' 링크와 PC 계정 메뉴를 둘 다 그리고 CSS로 하나만 보인다. getByLabel은 숨긴 것도 잡으니 보이는 것만
const accountButton = (page: Page) => header(page).getByLabel("내 계정").filter({ visible: true });

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

async function logIn(page: Page) {
  await page.goto("/");
  await header(page).getByRole("button", { name: "저장함" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Google 계정으로 로그인" }).click();
  // 개발 서버가 화면을 처음 만드는 동안은 로그인에 5초가 넘게 걸리기도 한다
  await expect(toast(page)).toContainText("로그인했어요", { timeout: 15_000 });
  await expect(page).toHaveURL(/\/saved$/);
}

async function openLogoutConfirm(page: Page, project: string) {
  await accountButton(page).click();
  if (project === "pc") await page.getByRole("menuitem", { name: "로그아웃" }).click();
  else await page.getByRole("button", { name: "로그아웃" }).click();
  return page.getByRole("alertdialog");
}

/** 세션 쿠키(조각으로 나뉠 수 있음)에서 로그인한 사람의 이메일 */
async function sessionEmail(context: BrowserContext) {
  const parts = (await context.cookies())
    .filter((c) => /^sb-.*-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const raw = parts.map((c) => c.value).join("");
  return JSON.parse(Buffer.from(raw.replace(/^base64-/, ""), "base64url").toString()).user.email as string;
}

test("로그인하면 '로그인했어요'가 보이고 머리줄에 내 계정이 생긴다", async ({ page }) => {
  await logIn(page);
  await expect(accountButton(page)).toBeVisible();
});

// 휴대폰·PC 모두 머리줄에 로그인 버튼이 있다(DESIGN.md AppHeader)
test("머리줄 로그인 버튼으로 연 창의 제목은 '로그인'", async ({ page }) => {
  await page.goto("/");
  await header(page).getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("heading")).toHaveText("로그인");
});

test("취소와 실패는 다른 문장으로 알리고 주소에는 표시가 남지 않는다", async ({ page }) => {
  await page.goto(CANCEL_URL);
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(CANCELLED);
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/auth/callback?error=server_error&error_code=unexpected_failure&next=%2F");
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(FAILED);
  await expect(page).toHaveURL(/\/$/);
});

test("주소에 항목 번호를 넣은 링크로는 저장할 항목이 생기지 않는다", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator("main article a").first().getAttribute("href");
  const id = href?.match(/[0-9a-f-]{36}/)?.[0];
  await page.goto(`/?login=failed&save=${id}`);
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("alert")).toHaveText(FAILED);
  await expect(sheet).not.toContainText("가짜 무료 전시");
});

test("인터넷이 끊겨 로그인을 시작하지 못하면 창 안에서 알린다", async ({ page }) => {
  await page.goto("/");
  await header(page).getByRole("button", { name: "저장함" }).click();
  await page.route("**/*", (r) => (r.request().method() === "POST" ? r.abort() : r.fallback()));
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(FAILED);
});

test("로그아웃은 이 기기만, 같은 사람의 다른 기기 로그인은 남는다", async ({ page, context }, info) => {
  await logIn(page);
  const url = process.env.SUPABASE_URL ?? "";
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY ?? "", options);
  const other = createClient(url, process.env.SUPABASE_PUBLISHABLE_KEY ?? "", options);
  const email = await sessionEmail(context);
  const { data: link } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const signedIn = await other.auth.verifyOtp({ type: "email", token_hash: link.properties?.hashed_token ?? "" });
  expect(signedIn.error).toBeNull();

  const confirm = await openLogoutConfirm(page, info.project.name);
  await confirm.getByRole("button", { name: "확인" }).click();
  // 새로고침 없이 머리줄이 로그인 전으로
  await expect(page).toHaveURL(/\/$/);
  await expect(header(page).getByRole("button", { name: "저장함" })).toBeVisible();

  // 토큰을 새로 받을 수 있어야 다른 기기의 로그인이 살아 있는 것이다
  const refreshed = await other.auth.refreshSession();
  expect(refreshed.error).toBeNull();
  expect(refreshed.data.user?.email).toBe(email);
});

test("로그아웃 요청이 실패하면 알리고, 다시 시도하면 로그아웃된다", async ({ page }, info) => {
  await logIn(page);
  const confirm = await openLogoutConfirm(page, info.project.name);
  await page.route("**/*", (r) => (r.request().method() === "POST" ? r.abort() : r.fallback()));
  await confirm.getByRole("button", { name: "확인" }).click();
  const failed = toast(page).filter({ hasText: "로그아웃하지 못했어요" });
  await expect(failed).toBeVisible();
  await page.unroute("**/*");
  await failed.getByRole("button", { name: "다시 시도" }).click();
  await expect(header(page).getByRole("button", { name: "저장함" })).toBeVisible();
});

test("내 계정에 이름과 이메일이 보이고 로그인한 회사는 쓰지 않는다", async ({ page, context }, info) => {
  await logIn(page);
  const email = await sessionEmail(context);
  await accountButton(page).click();
  const place = info.project.name === "pc" ? page.getByRole("menu") : page.getByRole("main");
  await expect(place).toContainText("테스트 사용자");
  await expect(place).toContainText(email);
  await expect(place).not.toContainText("구글");
  if (info.project.name === "phone") await expect(place).toContainText(/저장한 항목\s*0개/);
});

test("휴대폰 내 계정은 글자의 왼쪽 선과 오른쪽 선이 하나다", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "휴대폰 화면");
  await logIn(page);
  await accountButton(page).click();
  await expect(page).toHaveURL(/\/account$/);
  /** 글자가 실제로 그려진 자리 */
  const ink = (text: string) =>
    page
      .getByText(text, { exact: true })
      .filter({ visible: true })
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const { left, right } = range.getBoundingClientRect();
        return { left: Math.round(left), right: Math.round(right) };
      });
  // 이름 왼쪽에 사람 아이콘 원이 있어, 제목·아이콘 원·로그아웃 글자의 왼쪽이 한 선이다(DESIGN.md AccountMenu)
  const circle = await page
    .getByText("테스트 사용자", { exact: true })
    .filter({ visible: true })
    .locator("xpath=../preceding-sibling::span")
    .evaluate((el) => Math.round(el.getBoundingClientRect().left));
  const lefts = [(await ink("내 계정")).left, circle, (await ink("로그아웃")).left];
  expect(new Set(lefts).size, `왼쪽 ${lefts}`).toBe(1);
  const chevron = await page
    .getByRole("button", { name: "로그아웃" })
    .locator("svg path")
    .evaluate((el) => Math.round(el.getBoundingClientRect().right));
  expect(Math.abs(chevron - (await ink("0개")).right)).toBeLessThanOrEqual(2);
});

test("로그인 시작이 늦게 실패해도 닫은 창이 다시 열리지 않는다", async ({ page }) => {
  await page.goto("/");
  await page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await new Promise((done) => setTimeout(done, 3000));
    return route.abort();
  });
  const failed = page.waitForEvent("requestfailed", (r) => r.method() === "POST");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await sheet.getByRole("button", { name: "닫기" }).click();
  await expect(sheet).toHaveCount(0);
  await failed;
  await page.waitForTimeout(1000);
  await expect(sheet).toHaveCount(0);
});

/** 하트를 눌러 로그인 회사로 떠난 것까지. 테스트 로그인은 바로 로그인돼 버리므로 그 요청만 끊는다 */
async function leaveToLogIn(page: Page, title: string) {
  await page.goto("/");
  const cut = (route: Route) => (route.request().method() === "POST" ? route.abort() : route.fallback());
  await page.route("**/*", cut);
  await page.locator("main article", { hasText: title }).getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await expect(sheet.getByRole("alert")).toHaveText(FAILED);
  await page.unroute("**/*", cut);
}

test("취소하고 돌아와도 저장하려던 항목이 보이고, 다시 로그인하면 저장된다", async ({ page }) => {
  await leaveToLogIn(page, "가짜 무료 전시 01");
  await page.goto(CANCEL_URL);
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("alert")).toHaveText(CANCELLED);
  await expect(sheet).toContainText("가짜 무료 전시 01");
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await expect(toast(page).filter({ hasText: "저장했어요" })).toBeVisible({ timeout: 15_000 });

  // 로그인이 끝나면 잊는다
  await page.goto(CANCEL_URL);
  await expect(sheet.getByRole("alert")).toHaveText(CANCELLED);
  await expect(sheet).not.toContainText("가짜 무료 전시");
});

test("탭 두 개에서 로그인해도 저장하려던 항목이 섞이지 않는다", async ({ page, context }) => {
  const other = await context.newPage();
  await leaveToLogIn(page, "가짜 무료 전시 01");
  await leaveToLogIn(other, "가짜 무료 전시 02");
  await page.goto(CANCEL_URL);
  await expect(page.getByRole("dialog")).toContainText("가짜 무료 전시 01");
  await other.goto(CANCEL_URL);
  await expect(other.getByRole("dialog")).toContainText("가짜 무료 전시 02");
});

test("다시 뜬 창을 닫으면 저장하려던 항목을 잊는다", async ({ page }) => {
  await leaveToLogIn(page, "가짜 무료 전시 01");
  await page.goto(CANCEL_URL);
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("가짜 무료 전시 01");
  await sheet.getByRole("button", { name: "닫기" }).click();
  await page.goto(CANCEL_URL);
  await expect(sheet.getByRole("alert")).toHaveText(CANCELLED);
  await expect(sheet).not.toContainText("가짜 무료 전시");
});

test("저장함에서 취소하고 돌아와 닫은 창은 다시 열리지 않는다", async ({ page }) => {
  await page.goto(CANCEL_URL.replace("next=%2F", "next=%2Fsaved"));
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("alert")).toHaveText(CANCELLED);
  await sheet.getByRole("button", { name: "닫기" }).click();
  await page.waitForLoadState("networkidle");
  await expect(sheet).toHaveCount(0);
});
