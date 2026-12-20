import { expect, test } from "@playwright/test";

// 조각 0 끝났다는 점검: 견본 페이지가 휴대폰·PC에서 오류 없이 뜨고, 누르는 것은 44px 이상
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto("/dev/components");
  await page.waitForLoadState("networkidle");
  // 불러오다 실패한 이미지(아래쪽 lazy 이미지는 아직 불러오지 않은 상태라 뺀다)
  const broken = await page.$$eval("img", (imgs) =>
    imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc),
  );
  expect(broken).toEqual([]);
  test.info().annotations.push({ type: "console", description: errors.join("\n") });
  expect(errors).toEqual([]);
});

test("모든 공통 컴포넌트 구역이 있다", async ({ page }) => {
  for (const name of [
    "FeedCard",
    "FeedCardTextCover",
    "SaveHeart",
    "SectionHeader",
    "SearchBar",
    "DetailInfo",
    "RegionPicker",
    "LoginSheet",
    "AccountMenu",
    "EmptyState",
  ]) {
    await expect(page.locator(`section#${name}`)).toBeVisible();
  }
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "분야" })).toBeVisible();
});

test("누르는 것은 44px 이상", async ({ page }) => {
  const small = await page.$$eval("button, a[href], input, [role=button]", (els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false; // 보이지 않는 것
        if (el.closest("p")) return false; // 문장 속 글 링크(WCAG 2.5.8 예외)
        if (el.tagName === "INPUT") return false; // 칸 전체(label)가 누름 영역
        const touch = (pseudo: string) => {
          const s = getComputedStyle(el, pseudo);
          if (s.content === "none" || s.position !== "absolute") return null;
          return { w: Number.parseFloat(s.minWidth) || 0, h: Number.parseFloat(s.minHeight) || 0, inset: s.inset };
        };
        const before = touch("::before");
        const after = touch("::after");
        const w = Math.max(r.width, before?.w ?? 0);
        const h = Math.max(r.height, before?.h ?? 0);
        if (after?.inset === "0px") return false; // 카드 전체를 덮는 링크
        return w < 44 || h < 44;
      })
      .map((el) => `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.trim()}`),
  );
  expect(small).toEqual([]);
});

test("저장 → 로그인 창 → 로그인하면 저장되고 알림", async ({ page }) => {
  const card = page.getByRole("article").first();
  await card.getByRole("button", { name: "저장", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "로그인하고 저장해요" })).toBeVisible();
  await sheet.getByRole("checkbox", { name: "모두 동의합니다" }).click();
  await sheet.getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page.locator("li[data-state=open]", { hasText: "저장했어요" })).toBeVisible();
  await expect(card.getByRole("button", { name: "저장 취소" })).toBeVisible();
});

test("확인 창은 Esc로 닫힌다", async ({ page }) => {
  await page.getByRole("button", { name: "회원 탈퇴 확인" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("저장한 항목이 모두 지워지고 되돌릴 수 없어요");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("화면 사진", async ({ page }, info) => {
  await page.screenshot({ path: `e2e/__screenshots__/feed-${info.project.name}.png` });
  await page.screenshot({ path: `e2e/__screenshots__/all-${info.project.name}.png`, fullPage: true });
});
