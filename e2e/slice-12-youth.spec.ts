import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 조각 12 온통청년: 구직자가 신청하는 지원만 취업에 보이고, 원문은 온통청년 상세로 간다. 가짜 출처(youth.fake.ts)는 강릉
// 로컬 Supabase + `supabase db reset` 뒤(harness.md L4)
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

test("강릉 취업: 남는 두 건만 보이고 상세에서 온통청년으로 간다", async ({ page, request }) => {
  const res = await request.get("/api/cron/collect/youth-policy?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
  expect(await res.json()).toMatchObject({ free: 2, rejected: { "대상 아님": 3, 끝남: 1 } });

  await page.goto("/?category=job&region=51150");
  const cards = page.locator("main article").filter({ visible: true });
  await expect(cards.filter({ hasText: "가짜 강릉" })).toHaveCount(2);
  for (const bad of ["창업", "기업", "농업", "마감"]) await expect(cards.filter({ hasText: bad })).toHaveCount(0);

  await cards.filter({ hasText: "가짜 강릉 이력서 사진 촬영" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("가짜 강릉 이력서 사진 촬영");
  await expect(page.getByRole("link", { name: /온통청년에서 보기/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.youthcenter\.go\.kr\/youthPolicy\/ythPlcyTotalSearch\/ythPlcyDetail\/\d+$/,
  );
});
