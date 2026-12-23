import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// 탈퇴 뒤 이 기기의 로그인 정리(actions.ts clearWithdrawnSession): 로그인 → 탈퇴 → 피드가 로그인 전 상태이고 세션 쿠키가 없다.
// clearWithdrawnSession 요청이 실패해도 탈퇴 액션이 남긴 표시 쿠키(withdraw.ts WITHDRAWN_COOKIE)로 피드는 로그인 전 상태이고,
// 미리 열어 둔 다른 탭의 하트(서버 액션)도 로그인 창으로 이어진다(supabase/server.ts signedInDb).
// 로그인은 테스트 로그인(src/app/auth/test-login.ts)의 e2e_login 쿠키로 한다(slice-11-withdraw.spec.ts와 같은 방식).
// 다른 탭 로그인과 겹치는 경우, 탈퇴 화면을 열 때 로그인 서버가 일시 오류를 내는 경우, 표시 쿠키 판단, 세션 쿠키 고르기(code-verifier 남김)는
// 단위 테스트(src/lib/withdraw.test.ts, src/lib/supabase/session-cookies.test.ts)로만 본다:
// getUser·getClaims는 서버에서 Supabase를 부르므로 Playwright의 page.route로 막을 수 없고, 두 탭의 요청 순서도 정해 둘 수 없다
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

// 개발 서버가 화면을 처음 만드는 동안은 로그인에 5초가 넘게 걸리기도 한다(login-flow.spec.ts와 같은 기준)
const LOGIN_MS = 15_000;

const sessionCookies = async (context: BrowserContext) =>
  (await context.cookies()).filter((c) => c.name.includes("auth-token") && !c.name.includes("code-verifier"));

async function login(page: Page, context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: "e2e_login", value: `session-${randomUUID()}`, url: baseURL ?? "" }]);
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "동의하고 시작하기" }).click();
  // 저장함 제목은 로그인 전에도 보이므로 로그인 창이 닫혔는지로 로그인을 확인한다
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });
  expect((await sessionCookies(context)).length).toBeGreaterThan(0);
}

async function withdrawNow(page: Page) {
  await page.goto("/account/withdraw");
  await page.getByRole("checkbox", { name: "위 내용을 확인했어요" }).click();
  await page.getByRole("button", { name: "탈퇴하기" }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** 피드가 로그인 전 상태: 하트를 누르면 로그인 창이 뜨고, 탈퇴 화면을 다시 열면 피드로 간다 */
async function expectLoggedOut(page: Page) {
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" })).toBeVisible();
  await page.goto("/account/withdraw");
  await expect(page).toHaveURL(/\/$/);
}

test("탈퇴하면 이 기기의 로그인이 지워져 피드가 로그인 전 상태다", async ({ page, context, baseURL }) => {
  await login(page, context, baseURL);
  await withdrawNow(page);

  // 세션 쿠키가 지워졌다(탈퇴 액션이 아니라 뒤따르는 clearWithdrawnSession이 지운다)
  await expect.poll(async () => (await sessionCookies(context)).length).toBe(0);
  await expectLoggedOut(page);
});

/** 탈퇴하되 뒤따르는 정리 요청(clearWithdrawnSession)은 끊는다. 지운 계정의 세션 쿠키가 남은 상태를 만든다 */
async function withdrawWithoutCleanup(page: Page) {
  await page.goto("/account/withdraw");
  await page.getByRole("checkbox", { name: "위 내용을 확인했어요" }).click();

  // 서버 액션은 화면 주소로 Next-Action 머리글을 붙인 POST다. 첫 번째(withdraw)는 보내고, 뒤따르는 clearWithdrawnSession은 끊는다
  let actions = 0;
  await page.route("**/account/withdraw", async (route) => {
    const req = route.request();
    if (req.method() !== "POST" || !(await req.headerValue("next-action"))) return route.continue();
    actions += 1;
    return actions === 1 ? route.continue() : route.abort("failed");
  });
  await page.getByRole("button", { name: "탈퇴하기" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(actions).toBe(2);
  await page.unroute("**/account/withdraw");
}

test("로그아웃 요청(clearWithdrawnSession)이 실패해도 피드를 새로 열면 로그인 전 상태다", async ({
  page,
  context,
  baseURL,
}) => {
  await login(page, context, baseURL);
  await withdrawWithoutCleanup(page);

  // 피드를 새로 연다: 지운 계정의 세션 쿠키가 남아 있어도 표시 쿠키로 로그인 없음으로 본다
  await page.goto("/");
  await expectLoggedOut(page);
});

test("정리 요청이 끊긴 뒤 미리 열어 둔 다른 탭에서 하트를 누르면 '저장하지 못했어요'가 아니라 로그인 창이 뜬다", async ({
  page,
  context,
  baseURL,
}) => {
  await login(page, context, baseURL);
  // 같은 브라우저(같은 쿠키)의 두 번째 탭에 로그인된 피드를 미리 열어 둔다
  const page2 = await context.newPage();
  await page2.goto("/");
  const heart = page2.locator("main article").first().getByRole("button", { name: "저장", exact: true });
  await expect(heart).toBeVisible();

  await withdrawWithoutCleanup(page);

  // 새로 고치지 않고 하트를 누른다: 서버 액션(saved/actions.ts saveItem)도 화면과 같은 로그인 확인(supabase/server.ts signedInDb)을 써서
  // 지운 계정의 남은 세션을 로그인 없음으로 보고 'login'을 돌려준다
  await heart.click();
  await expect(page2.getByRole("dialog").getByRole("button", { name: "카카오 로그인" })).toBeVisible();
  await expect(page2.getByText("저장하지 못했어요")).toHaveCount(0);
});
