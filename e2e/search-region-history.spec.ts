import { expect, type Page, test } from "@playwright/test";

const box = (page: Page) => page.getByRole("searchbox", { name: "검색" });
const header = (page: Page, city: string) =>
  page
    .getByRole("banner")
    .getByRole("button", { name: new RegExp(`^${city}( 전체)?$`) })
    .filter({ visible: true });

async function submit(page: Page, q: string) {
  await box(page).fill(q);
  await box(page).press("Enter");
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === q);
}

async function state(page: Page, region: string, city: string, q: string, drop: string | null = null) {
  await expect(header(page, city)).toBeEnabled();
  await expect(box(page)).toHaveValue(q);
  await expect(page).toHaveURL(
    ({ searchParams: params }) =>
      params.get("region") === region && params.get("q") === (q || null) && params.get("drop") === drop,
  );
}

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "yujaem-fake-ai", value: "1", url: new URL("/", baseURL).href }]);
  await page.goto("/?region=11");
  await header(page, "서울").click();
  const picker = page.getByRole("dialog");
  await picker.getByRole("button", { name: "확인" }).click();
  await state(page, "11", "서울", "");
  await submit(page, "부산 전시");
  await state(page, "11", "부산", "부산 전시");
});

test("지역명만 지워 재검색하거나 검색어를 비우면 직접 고른 서울로 돌아간다", async ({ page }) => {
  await submit(page, "전시");
  await state(page, "11", "서울", "전시");
  await submit(page, "부산 전시");
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await state(page, "11", "서울", "");
});

test("검색 뒤 직접 선택한 대구와 그 전의 서울 선택을 방문 기록마다 복원한다", async ({ page }) => {
  await header(page, "부산").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "대구", exact: true }).click();
  await dialog.getByRole("button", { name: "확인" }).click();
  await state(page, "27", "대구", "부산 전시", "picked");
  await page.reload();
  await state(page, "27", "대구", "부산 전시", "picked");
  await page.goBack();
  await state(page, "11", "부산", "부산 전시");
  await page.goBack();
  await state(page, "11", "서울", "");
  await page.goForward();
  await state(page, "11", "부산", "부산 전시");
  await page.goForward();
  await state(page, "27", "대구", "부산 전시", "picked");
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await state(page, "27", "대구", "");
});
