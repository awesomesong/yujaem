import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 11 끝났다는 점검: 약관 페이지·바닥글·로그인 창 링크, 동의 없이는 로그인이 시작되지 않음,
// 로그인 → 저장 → 탈퇴 → 같은 계정으로 다시 로그인하면 저장함이 빔(spec.md 만드는 순서 11).
// 같은 계정 다시 로그인은 테스트 로그인(src/app/auth/test-login.ts)의 e2e_login 쿠키로 한다
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test.beforeEach(async ({ request }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
});

const toast = (page: Page) => page.getByRole("region", { name: /알림/ }).locator("li");
// 개발 서버가 화면을 처음 만드는 동안은 로그인에 5초가 넘게 걸리기도 한다(login-flow.spec.ts와 같은 기준)
const LOGIN_MS = 15_000;

test("이용약관·개인정보 처리방침은 로그인 없이 열리고 위 탭으로 오간다", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "유잼 개인정보 처리방침" })).toBeVisible();
  await expect(page.getByText(/^시행일 \d{4}년/)).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "문서" });
  await expect(tabs.getByRole("link", { name: "개인정보 처리방침" })).toHaveAttribute("aria-current", "page");
  // 목차를 누르면 그 절로 간다
  await page.getByRole("navigation", { name: "목차" }).filter({ visible: true }).getByRole("link").nth(6).click();
  await expect(page).toHaveURL(/#privacy-7$/);
  await expect(page.locator("#privacy-7")).toContainText("국외 이전");

  await tabs.getByRole("link", { name: "이용약관" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.getByRole("heading", { level: 1, name: "유잼 이용약관" })).toBeVisible();
  // 탭으로 넘어온 뒤에도 목차는 지금 보이는 문서의 절로 간다(앞 문서는 숨겨져 남아 있다)
  await page.getByRole("navigation", { name: "목차" }).filter({ visible: true }).getByRole("link").nth(10).click();
  await expect(page).toHaveURL(/#terms-11$/);
  await expect(page.locator("#terms-11")).toBeInViewport();
  await expect(page.locator("#terms-11")).toContainText("제11조");
});

test("피드 바닥글과 로그인 창의 링크가 두 문서로 간다", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("운영자 강송희");
  await footer.getByRole("link", { name: "개인정보 처리방침" }).click();
  await expect(page).toHaveURL(/\/privacy$/);

  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("link", { name: "이용약관 보기" })).toHaveAttribute("href", "/terms");
  await expect(sheet.getByRole("link", { name: "개인정보 처리방침" })).toHaveAttribute("href", "/privacy");
});

test("동의 판을 다 고르기 전에는 로그인이 시작되지 않는다", async ({ page }) => {
  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  const kakao = sheet.getByRole("button", { name: "카카오 로그인" });

  // 흐린 버튼은 Playwright가 기다리므로 force로 눌러 아무 일도 없는지 본다
  await expect(kakao).toHaveAttribute("aria-disabled", "true");
  await kakao.click({ force: true });
  await sheet.getByRole("checkbox", { name: "만 14세 이상입니다" }).click();
  await kakao.click({ force: true });
  // 한 줄만 고르면 '모두 동의'는 꺼진 채이고 로그인 창도 그대로다
  await expect(sheet.getByRole("checkbox", { name: "모두 동의합니다" })).not.toBeChecked();
  await expect(sheet).toBeVisible();
  await expect(toast(page)).toHaveCount(0);

  await sheet.getByRole("checkbox", { name: "이용약관에 동의합니다" }).click();
  await expect(sheet.getByRole("checkbox", { name: "모두 동의합니다" })).toBeChecked();
  await expect(kakao).toHaveAttribute("aria-disabled", "false");
  await kakao.click();
  // 알림은 '로그인했어요' 다음에 '저장했어요'라 하트로 본다
  await expect(page.locator("main article").first().getByRole("button", { name: "저장 취소" })).toBeVisible({
    timeout: 15_000,
  });
});

test("로그인 → 저장 → 탈퇴 → 같은 계정으로 다시 로그인하면 저장함이 비어 있다", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "e2e_login", value: `withdraw-${randomUUID()}`, url: baseURL ?? "" }]);

  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.locator("main article").first().getByRole("button", { name: "저장 취소" })).toBeVisible({
    timeout: 15_000,
  });

  // 내 계정의 '회원 탈퇴' 줄로 탈퇴 화면에 간다
  await page.goto("/account");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  await expect(page.getByText("1개 모두 지워져요")).toBeVisible();
  await expect(page.getByText("카카오 로그인 연결")).toBeVisible();

  const go = page.getByRole("button", { name: "탈퇴하기" });
  await expect(go).toHaveAttribute("aria-disabled", "true");
  await go.click({ force: true });
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  await page.getByRole("checkbox", { name: "위 내용을 확인했어요" }).click();
  await go.click();

  await expect(page).toHaveURL(/\/$/);
  await expect(toast(page)).toContainText("탈퇴했어요");
  await expect(page.locator("main article").first().getByRole("button", { name: "저장", exact: true })).toBeVisible();
  // 알림은 한 번만: 새로 고쳐도 다시 뜨지 않는다
  await page.reload();
  const again = await toast(page)
    .filter({ hasText: "탈퇴했어요" })
    .waitFor({ timeout: 3000 })
    .then(
      () => true,
      () => false,
    );
  expect(again).toBe(false);

  // 같은 계정으로 다시 로그인: 새 계정이라 저장함이 비어 있다
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page).toHaveURL(/\/saved$/);
  await expect(page.locator("main article")).toHaveCount(0);
  await expect(page.getByText("저장한 항목이 없어요")).toBeVisible();
});

test("로그인 전에는 탈퇴 화면 대신 피드로 간다", async ({ page }) => {
  await page.goto("/account/withdraw");
  await expect(page).toHaveURL(/\/$/);
});

test("다른 탭에서 계정을 바꾸면 탈퇴 화면에서 확인한 계정이 아니라서 지우지 않는다", async ({ context, baseURL }) => {
  const name = (who: string) => [{ name: "e2e_login", value: `${who}-${randomUUID()}`, url: baseURL ?? "" }];
  const logIn = async (page: Page) => {
    await page.goto("/saved");
    await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
    await expect(page.getByRole("heading", { name: "저장함" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });
  };
  await context.addCookies(name("tab-a"));
  const first = await context.newPage();
  await logIn(first);
  await first.goto("/account/withdraw");

  // 둘째 탭에서 로그아웃하고 다른 계정으로 로그인
  const second = await context.newPage();
  await second.goto("/account");
  await second.getByRole("button", { name: "로그아웃" }).click();
  await second.getByRole("alertdialog").getByRole("button", { name: "확인" }).click();
  await expect(second).toHaveURL(/\/$/);
  await context.addCookies(name("tab-b"));
  await logIn(second);
  await second.goto("/account");
  const otherEmail = await second
    .getByRole("main")
    .getByText(/@yujaem\.test$/)
    .textContent();

  await first.getByRole("checkbox", { name: "위 내용을 확인했어요" }).click();
  await first.getByRole("button", { name: "탈퇴하기" }).click();
  await expect(toast(first)).toContainText("로그인한 계정이 바뀌었어요");
  await expect(first).toHaveURL(/\/account\/withdraw$/);
  await expect(first.getByRole("checkbox", { name: "위 내용을 확인했어요" })).not.toBeChecked();

  // 둘째 탭의 계정은 그대로 남아 있다
  await second.reload();
  await expect(second.getByRole("main").getByText(otherEmail ?? "")).toBeVisible();
});

test("화면이 낮아도 로그인 창의 닫기와 동의 판에 닿고, 좁아도 가로로 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  const box = await sheet.boundingBox();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  await expect(sheet.getByRole("button", { name: "닫기" })).toBeInViewport();
  await sheet.getByRole("button", { name: "Google 계정으로 로그인" }).scrollIntoViewIfNeeded();
  await expect(sheet.getByRole("button", { name: "Google 계정으로 로그인" })).toBeInViewport();
  // 가로 넘침을 숨기지 않고, 안의 요소가 모두 창 폭 안에 들어가야 한다
  const overflow = await sheet.evaluate((d) => {
    const left = d.getBoundingClientRect().left;
    const out = [...d.querySelectorAll("*")]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && (r.right - left > d.clientWidth + 0.5 || r.left < left - 0.5)).length;
    return { out, scroll: d.scrollWidth - d.clientWidth, overflowX: getComputedStyle(d).overflowX };
  });
  expect(overflow).toEqual({ out: 0, scroll: 0, overflowX: "auto" });
});

test("탈퇴 화면에서 체크하고 취소한 뒤 다시 들어오면 체크가 풀려 있다", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "e2e_login", value: `cancel-${randomUUID()}`, url: baseURL ?? "" }]);
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  // 저장함 제목은 로그인 전에도 보이므로 로그인 창이 닫혔는지로 로그인을 확인한다
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });
  await expect(page).toHaveURL(/\/saved$/);

  await page.goto("/account");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  // 다녀온 화면은 숨겨져 남을 수 있어(Next.js Activity) 보이는 것만 본다
  const confirm = page.getByRole("checkbox", { name: "위 내용을 확인했어요" }).filter({ visible: true });
  await confirm.click();
  await expect(confirm).toBeChecked();
  await page.getByRole("button", { name: "취소" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("button", { name: "회원 탈퇴" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  await expect(confirm).not.toBeChecked();
  await expect(page.getByRole("button", { name: "탈퇴하기" }).filter({ visible: true })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

test("탈퇴 화면을 새 탭에서 바로 열어도 취소하면 내 계정으로 간다", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "e2e_login", value: `direct-${randomUUID()}`, url: baseURL ?? "" }]);
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });
  await expect(page).toHaveURL(/\/saved$/);

  // 앞 화면이 없는 새 탭: 뒤로 갈 곳이 없으니 내 계정으로
  const fresh = await context.newPage();
  await fresh.goto("/account/withdraw");
  await fresh.getByRole("button", { name: "취소" }).click();
  await expect(fresh).toHaveURL(/\/account$/);
});

test("다른 탭에서 계정을 바꾼 뒤 탈퇴 화면에 들어오면 지워질 계정의 이메일이 보인다", async ({ context, baseURL }) => {
  const logIn = async (page: Page, who: string) => {
    await context.addCookies([{ name: "e2e_login", value: who, url: baseURL ?? "" }]);
    await page.goto("/saved");
    await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });
  };
  const first = `first-${randomUUID()}`;
  const second = `second-${randomUUID()}`;
  const tab1 = await context.newPage();
  await logIn(tab1, first);
  await tab1.goto("/account");
  await expect(tab1.getByText(`e2e-${first}@yujaem.test`).filter({ visible: true }).first()).toBeVisible();

  // 다른 탭에서 로그아웃하고 다른 계정으로 로그인
  await context.clearCookies({ name: /^sb-/ });
  await logIn(await context.newPage(), second);

  await tab1.getByRole("button", { name: "회원 탈퇴" }).click();
  await expect(tab1).toHaveURL(/\/account\/withdraw$/);
  const screen = tab1.locator("main").filter({ visible: true });
  await expect(screen.getByText(`e2e-${second}@yujaem.test`)).toBeVisible();
  await expect(screen.getByText(`e2e-${first}@yujaem.test`)).toHaveCount(0);
});

test("내 계정 주소로 바로 들어와 탈퇴 화면으로 가도 맨 위 뒤로는 내 계정으로 간다", async ({
  page,
  context,
  baseURL,
}, info) => {
  test.skip(info.project.name !== "phone", "맨 위 뒤로 버튼은 휴대폰 화면");
  await context.addCookies([{ name: "e2e_login", value: `back-${randomUUID()}`, url: baseURL ?? "" }]);
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });

  await page.goto("/account");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  await page.getByRole("link", { name: "뒤로" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test("약관에서 목차와 탭을 여러 번 눌러도 뒤로 한 번이면 들어오기 전 화면이다", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "개인정보 처리방침" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  const toc = () => page.getByRole("navigation", { name: "목차" }).filter({ visible: true });
  await toc().getByRole("link").nth(2).click();
  await expect(page).toHaveURL(/#privacy-3$/);
  await toc().getByRole("link").nth(6).click();
  await expect(page).toHaveURL(/#privacy-7$/);
  await expect(page.locator("#privacy-7")).toBeInViewport();
  await page
    .getByRole("navigation", { name: "문서" })
    .filter({ visible: true })
    .getByRole("link", { name: "이용약관" })
    .click();
  await expect(page).toHaveURL(/\/terms$/);
  await toc().getByRole("link").nth(3).click();
  await expect(page).toHaveURL(/#terms-4$/);

  if (info.project.name === "phone") await page.getByRole("link", { name: "뒤로" }).filter({ visible: true }).click();
  else await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test("PC 상세의 뒤로를 Ctrl·Cmd+클릭하면 새 탭으로 열고 지금 화면은 그대로다", async ({ page, context }, info) => {
  test.skip(info.project.name !== "pc", "PC 화면");
  await page.goto("/");
  const href = await page.locator("main article a").first().getAttribute("href");
  await page.goto(href ?? "/");
  const detail = page.url();
  const opened = context.waitForEvent("page");
  await page
    .locator("main")
    .getByRole("link", { name: "뒤로" })
    .click({ modifiers: ["ControlOrMeta"] });
  const tab = await opened;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe("/");
  await page.waitForTimeout(500);
  expect(page.url()).toBe(detail);
});

test("주소에 withdrawn=1을 붙인 링크로 들어와도 '탈퇴했어요'가 뜨지 않는다", async ({ page }) => {
  await page.goto("/?withdrawn=1");
  // 알림은 잠깐 떴다 사라지므로, 3초 동안 한 번도 뜨지 않는지 본다
  const appeared = await toast(page)
    .filter({ hasText: "탈퇴했어요" })
    .waitFor({ timeout: 3000 })
    .then(
      () => true,
      () => false,
    );
  expect(appeared).toBe(false);
});

test("로그인 창을 연 뒤 약관이 바뀌었으면 체크를 풀고 알린 뒤, 다시 동의하면 로그인된다", async ({ page }) => {
  await page.goto("/");
  // 창을 연 뒤 약관이 바뀐 것처럼: 로그인 창이 보내는 약관 판(시행일)을 옛 날짜로 바꿔 보낸다(첫 요청만)
  let stale = true;
  await page.route("**/*", async (route) => {
    const body = route.request().postData();
    const version = body?.match(/"(\d{4}-\d{2}-\d{2})"/)?.[1];
    if (stale && route.request().method() === "POST" && body && version) {
      stale = false;
      return route.continue({ postData: body.replace(`"${version}"`, '"2000-01-01"') });
    }
    return route.fallback();
  });
  await page.locator("main article").first().getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  const all = sheet.getByRole("checkbox", { name: "모두 동의합니다" });
  await all.click();
  // 화면을 새로 불러오지 않고(깜박임 없음) 같은 창에서 알리는지 보려고 표시를 남긴다
  await page.evaluate(() => {
    (window as { stayed?: boolean }).stayed = true;
  });
  await sheet.evaluate((el) => {
    el.dataset.same = "1";
  });
  await sheet.getByRole("button", { name: "Google 계정으로 로그인" }).click();

  await expect(sheet.getByRole("alert")).toHaveText("약관이 바뀌었어요. 다시 확인해 주세요");
  expect(await page.evaluate(() => (window as { stayed?: boolean }).stayed)).toBe(true);
  await expect(sheet).toHaveAttribute("data-same", "1");
  await expect(all).not.toBeChecked();
  await expect(sheet.getByRole("checkbox", { name: "만 14세 이상입니다" })).not.toBeChecked();
  expect(stale).toBe(false);

  await all.click();
  await sheet.getByRole("button", { name: "Google 계정으로 로그인" }).click();
  // 저장 하트로 연 창이라, 로그인되면 그 항목이 저장된다
  await expect(page.locator("main article").first().getByRole("button", { name: "저장 취소" })).toBeVisible({
    timeout: LOGIN_MS,
  });
});

test("탈퇴하는 중에는 맨 위 뒤로도 눌리지 않는다", async ({ page, context, baseURL }, info) => {
  test.skip(info.project.name !== "phone", "맨 위 뒤로 버튼은 휴대폰 화면");
  await context.addCookies([{ name: "e2e_login", value: `pending-${randomUUID()}`, url: baseURL ?? "" }]);
  await page.goto("/saved");
  await page.getByRole("dialog").getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: LOGIN_MS });

  await page.goto("/account");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  // 탈퇴 요청을 3초 늦춰 '탈퇴하는 중…'인 동안 뒤로를 눌러 본다
  await page.route("**/account/withdraw", async (route) => {
    if (route.request().method() === "POST") await new Promise((done) => setTimeout(done, 3000));
    return route.fallback();
  });
  await page.getByRole("checkbox", { name: "위 내용을 확인했어요" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "탈퇴하기" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "탈퇴하는 중…" })).toBeVisible();
  const back = page.getByRole("link", { name: "뒤로" }).filter({ visible: true });
  await expect(back).toHaveAttribute("aria-disabled", "true");
  await back.click({ force: true }); // 흐린 버튼을 사람이 눌러 보는 것처럼(Playwright는 aria-disabled면 기다린다)
  await expect(page).toHaveURL(/\/account\/withdraw$/);
  // 탈퇴가 끝나면 피드로 간다
  await expect(page).toHaveURL(/\/$/, { timeout: LOGIN_MS });
});
