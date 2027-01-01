import { expect, type Page, test } from "@playwright/test";

const header = (page: Page, name: RegExp) => page.getByRole("banner").getByRole("button", { name });
const box = (page: Page) => page.getByRole("searchbox", { name: "검색" });
const clear = (page: Page) => page.getByRole("button", { name: "검색어 지우기" }).click();
const region = (page: Page, value: string) => expect(page).toHaveURL((url) => url.searchParams.get("region") === value);
const submit = async (page: Page, text: string) => {
  await page.waitForLoadState("networkidle");
  await box(page).fill(text);
  await box(page).press("Enter");
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === text);
};

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "yujaem-fake-ai", value: "1", url: baseURL ?? "http://localhost:3200" }]);
});

test("검색 지역을 직접 바꾼 링크는 원문과 선택을 함께 복원한다", async ({ page, context }) => {
  await page.goto("/?region=11110");
  await submit(page, "부산 전시");
  await region(page, "11110");
  await header(page, /^부산( 전체)?$/).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "부산 전체", pressed: true })).toBeVisible();
  await dialog.getByRole("button", { name: "서울", exact: true }).click();
  await dialog.getByRole("button", { name: "확인" }).click();
  await region(page, "11");
  const shared = page.url();
  await page.reload();
  const other = await context.newPage();
  await other.goto(shared);
  for (const p of [page, other]) {
    await expect(p.getByRole("button", { name: "전시·공연", pressed: true })).toBeVisible();
    await expect(p.getByRole("button", { name: "부산 조건 빼기" })).toHaveCount(0);
    await expect(header(p, /^서울( 전체)?$/)).toBeVisible();
    await expect(box(p)).toHaveValue("부산 전시");
  }
  await clear(page);
  await expect(page.getByRole("heading", { name: /오늘 서울에서/ })).toBeVisible();
  await page.goBack();
  await expect(box(page)).toHaveValue("부산 전시");
  await expect(header(page, /^서울( 전체)?$/)).toBeVisible();
  await page.goBack();
  await expect(header(page, /^부산( 전체)?$/)).toBeVisible();
});

test("복수 지역 검색을 지우거나 다시 방문하면 전국, 하나만 남기면 그 지역", async ({ page }) => {
  await page.goto("/?region=11110");
  await submit(page, "마포구 종로구 전시");
  await region(page, "11110");
  await expect(header(page, /마포구 외 1곳/)).toBeVisible();
  const multi = page.url();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /오늘 전국에서/ })).toBeVisible();
  await page.goto(multi);
  await page.waitForLoadState("networkidle");
  await clear(page);
  await region(page, "all");
  await page.goto(multi);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "종로구 조건 빼기" }).click();
  await region(page, "11110");
  await expect(header(page, /마포구$/)).toBeVisible();
  await page.getByRole("button", { name: "마포구 조건 빼기" }).click();
  await region(page, "11110");
  await expect(header(page, /^전국$/)).toBeVisible();
});

test("공유 링크는 기본 지역을 변경하지 않는다", async ({ page }) => {
  await page.goto("/?region=11110&q=서울+전시");
  await region(page, "11110");
  await expect(header(page, /^서울( 전체)?$/)).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /오늘 전국에서/ })).toBeVisible();
});
