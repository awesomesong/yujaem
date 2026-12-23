import { expect, type Page, test } from "@playwright/test";

// 공개 확인: 띄워 둔 사이트(운영 https://www.yujaem.com 등)를 읽기만 하며 피드·상세·검색·약관·처리방침·로그인 창과
// 공개 준비로 더한 보안 머리·robots·sitemap·공유 정보가 살아 있는지 본다. 수집·로그인·저장은 하지 않는다
// SMOKE_URL이 없으면 건너뛴다(평소 `pnpm test:e2e`에는 영향 없음). 실행 예:
//   SMOKE_URL=https://www.yujaem.com BASE_URL=http://localhost:3200 pnpm exec playwright test e2e/launch-smoke.spec.ts
// 운영은 피드를 늦게 흘려보낼 수 있어 첫 카드는 15초까지 기다린다
// 단어 검색만 쓰고 '문장으로 더 찾기'(OpenAI를 부름) 요청은 막는다: 확인 때문에 검색어가 외부 AI나 검색 기억에 남지 않게
const SMOKE_URL = process.env.SMOKE_URL?.replace(/\/$/, "");
test.skip(!SMOKE_URL, "SMOKE_URL이 없으면 공개 확인을 건너뛴다");
test.use({ baseURL: SMOKE_URL });

// 링크 미리보기 봇(카톡의 긴 UA에 들어 있는 이름). 이 UA에는 공유 정보를 흘려보내지 않고 <head>에 넣어 준다
const PREVIEW_BOT = "facebookexternalhit/1.1;kakaotalk-scrap/1.0";

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 500 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

const firstItemPath = async (page: Page) => {
  await page.goto("/");
  const link = page.locator('main a[href^="/items/"]').first();
  await expect(link).toBeVisible({ timeout: 15_000 });
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/items\/[0-9a-f-]{36}$/);
  return href as string;
};

test("첫 화면: 피드 카드가 보이고 보안 머리가 붙는다", async ({ page }) => {
  const errors = watchErrors(page);
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  await expect(page.locator("main article").first()).toBeVisible({ timeout: 15_000 });
  const h = res?.headers() ?? {};
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
  expect(errors).toEqual([]);
});

test("상세: 카드를 누르면 행사 이름이 보이고, 미리보기 봇에는 <head>에 공유 정보가 있다", async ({ page, request }) => {
  const errors = watchErrors(page);
  const path = await firstItemPath(page);
  await page.locator(`main a[href="${path}"]`).first().click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  const title = (await page.getByRole("heading", { level: 1 }).textContent())?.trim();
  expect(title).toBeTruthy();

  const html = await (await request.get(path, { headers: { "user-agent": PREVIEW_BOT } })).text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toContain('property="og:title"');
  expect(head).toMatch(/property="og:title" content="[^"]+ · 유잼"/);
  expect(head).toMatch(/property="og:image" content="https:\/\/[^"]+"/);
  expect(errors).toEqual([]);
});

test("검색: 단어로 찾으면 결과나 빈 결과 안내가 보인다", async ({ page }) => {
  const errors = watchErrors(page);
  await page.route("**/search/suggestions**", (route) => route.fulfill({ json: { suggestions: [] } }));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const box = page.getByRole("searchbox", { name: "검색" });
  await box.fill("전시");
  await box.press("Enter");
  await expect(page).toHaveURL(/[?&]q=/);
  await expect(
    page
      .locator("main article")
      .filter({ visible: true })
      .first()
      .or(page.getByText(/찾지 못했어요|없어요/).first()),
  ).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("이용약관·처리방침이 열리고, 처리방침에 검색어 처리 내용이 있다", async ({ page }) => {
  for (const [path, name] of [
    ["/terms", "이용약관"],
    ["/privacy", "개인정보 처리방침"],
  ] as const) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
  }
  await expect(page.getByText("OpenAI OpCo, LLC").first()).toBeVisible();
  await expect(page.getByText("검색 기억").first()).toBeVisible();
});

test("로그인 창: 저장함을 누르면 카카오·구글 로그인 버튼이 있는 창이 열린다(누르지는 않는다)", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator("header").getByRole("button", { name: "저장함" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /카카오/ })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Google 계정으로 로그인" })).toBeVisible();
});

test("검색 등록: robots·sitemap·공유 사진이 열린다", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /*?q=");
  expect(robots).toContain("Sitemap: https://www.yujaem.com/sitemap.xml");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const url of ["https://www.yujaem.com", "https://www.yujaem.com/terms", "https://www.yujaem.com/privacy"]) {
    expect(sitemap).toContain(`<loc>${url}</loc>`);
  }

  const og = await request.get("/opengraph-image.png");
  expect(og.status()).toBe(200);
  expect(og.headers()["content-type"]).toBe("image/png");
});
