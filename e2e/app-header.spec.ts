import { expect, type Page, type Route, test } from "@playwright/test";

// 머리줄 배치는 CSS(md:)로만 나눈다. 서버가 그린 HTML이 휴대폰·PC 모두 처음부터 맞아 하이드레이션 뒤에
// 버튼이 끼어들거나 '저장함'이 밀리지 않아야 한다(DESIGN.md AppHeader, src/components/app-header.tsx)
// 휴대폰 프로젝트는 390px, PC 프로젝트는 1440px(playwright.config.ts)

const header = (page: Page) => page.locator("header");
const savedButton = (page: Page) => header(page).getByRole("button", { name: "저장함" });
const loginButton = (page: Page) => header(page).getByRole("button", { name: "로그인", exact: true });

test("로그인 전 머리줄에 로그인 버튼과 저장함 버튼이 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(loginButton(page)).toBeVisible();
  await expect(savedButton(page)).toBeVisible();
});

test("하이드레이션 전후로 저장함·로그인 버튼 자리가 바뀌지 않는다", async ({ page }) => {
  // 앱 JS를 붙잡아 두어 서버가 그린 HTML 그대로의 자리를 먼저 잰다
  const held: Route[] = [];
  let released = false;
  await page.route(/\/_next\/static\/chunks\/.+\.js/, (route) => (released ? route.continue() : held.push(route)));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  // 준비 전에는 눌러도 사라지므로 누를 수 없게 그려진다
  await expect(savedButton(page)).toBeDisabled();
  await expect(loginButton(page)).toBeDisabled();
  // 글꼴이 바뀌며 글자 폭이 달라지는 것은 하이드레이션과 상관없으니 먼저 기다린다
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const savedBefore = await savedButton(page).boundingBox();
  const loginBefore = await loginButton(page).boundingBox();
  expect(savedBefore).not.toBeNull();
  expect(loginBefore).not.toBeNull();

  released = true;
  await Promise.all(held.map((route) => route.continue()));
  await expect(savedButton(page)).toBeEnabled();
  await expect(loginButton(page)).toBeEnabled();
  expect(await savedButton(page).boundingBox()).toEqual(savedBefore);
  expect(await loginButton(page).boundingBox()).toEqual(loginBefore);
});

test("320px 폭에서도 머리줄 버튼이 화면 밖으로 넘치지 않는다", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "휴대폰 가장 좁은 폭");
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await expect(loginButton(page)).toBeEnabled();
  const controls = header(page).locator("a, button").filter({ visible: true });
  const count = await controls.count();
  expect(count).toBeGreaterThanOrEqual(4);
  for (let i = 0; i < count; i += 1) {
    const box = await controls.nth(i).boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("320px 폭에서도 가장 긴 지역 이름(4글자)이 '…'로 잘리지 않는다", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "휴대폰 가장 좁은 폭");
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/?region=11230");
  const name = header(page).getByText("동대문구", { exact: true }).filter({ visible: true });
  await expect(name).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // truncate는 넘친 글자를 '…'로 바꾼다. 글자의 실제 폭이 보이는 폭보다 크면 잘린 것
  expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});
