import { expect, type FrameLocator, type Page, test } from "@playwright/test";

test("피드·견본·보드의 제목과 검색 칸은 같은 공통 규격을 쓴다", async ({ page }) => {
  async function measure(view: Page | FrameLocator) {
    const search = view.getByRole("searchbox").first();
    await expect(search).toBeVisible();
    await search.evaluate(() => document.fonts.ready);
    return view
      .locator("main h1")
      .first()
      .evaluate((heading) => {
        const { x, width } = heading.getBoundingClientRect();
        const { fontSize, fontWeight } = getComputedStyle(heading);
        const input = document.querySelector("main input[type=search]");
        return { x, width, fontSize, fontWeight, searchHeight: input?.getBoundingClientRect().height };
      });
  }
  await page.goto("/");
  const feed = await measure(page);
  expect(feed.searchHeight).toBeGreaterThan(0);
  await page.goto("/dev/components");
  expect(await measure(page)).toEqual(feed);
  await page.goto("/dev/board");
  const frame = page.locator(`iframe[width="${page.viewportSize()?.width}"]`).first();
  await frame.scrollIntoViewIfNeeded();
  expect(await measure(frame.contentFrame())).toEqual(feed);
});
