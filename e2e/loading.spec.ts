import { type Browser, expect, type Page, test } from "@playwright/test";

// 첫 화면 로딩(브리프 error-states 6번 FeedLoading). 데이터가 늦으면 흰 화면 대신 자리 화면이 보인다.
// 자바스크립트를 끄면 브라우저가 늦게 도착한 본문으로 바꿔 끼우지 못해, 먼저 보낸 로딩 화면이 그대로 남는다
// (Suspense 스트리밍: https://react.dev/reference/react/Suspense). 그래서 DB를 늦추지 않고도 잴 수 있다

async function openLoading(browser: Browser, page: Page, path: string) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: page.viewportSize() });
  const loading = await context.newPage();
  await loading.goto(new URL(path, test.info().project.use.baseURL).href);
  return loading;
}

for (const [name, path] of [
  ["피드", "/"],
  ["저장함", "/saved"],
]) {
  test(`${name}: 데이터가 오기 전에 포스터 자리가 보인다`, async ({ browser, page }) => {
    const loading = await openLoading(browser, page, path);
    await expect(loading.getByRole("status")).toHaveText("불러오는 중이에요");
    const poster = loading.getByTestId("skeleton-poster").first();
    await expect(poster).toBeInViewport();
    const box = await poster.boundingBox();
    expect((box?.height ?? 0) / (box?.width ?? 1)).toBeCloseTo(1.5, 1);
    await loading.context().close();
  });

  test(`${name}: 본문이 오면 로딩 화면이 사라진다`, async ({ page }) => {
    await page.goto(path);
    // 저장함은 로그인 창이 열려 본문이 화면 낭독기에서 가려지므로 역할이 아니라 요소로 찾는다
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByTestId("skeleton-poster")).toHaveCount(0);
  });
}

test("피드: 로딩 화면의 포스터 자리와 실제 첫 포스터 자리가 같다", async ({ browser, page }) => {
  await page.goto("/?region=all");
  const real = await page.locator("main article > div").first().boundingBox();
  const loading = await openLoading(browser, page, "/?region=all");
  const skeleton = await loading.getByTestId("skeleton-poster").first().boundingBox();
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(Math.abs((skeleton?.[key] ?? -999) - (real?.[key] ?? 0)), key).toBeLessThanOrEqual(2);
  }
  await loading.context().close();
});

test("동작 줄이기 설정에서는 로딩 화면이 움직이지 않는다", async ({ browser, page }) => {
  const loading = await openLoading(browser, page, "/");
  const animation = () =>
    loading
      .getByTestId("skeleton-poster")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
  expect(await animation()).not.toBe("none");
  await loading.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).toBe("none");
  await loading.context().close();
});
