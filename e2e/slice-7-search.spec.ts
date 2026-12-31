import { existsSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

// 조각 7 끝났다는 점검(spec.md 만드는 순서 7): 단어 검색, 지역·분야 이름 딱지, 문장 → 딱지 → 빼기, 추천(0개 숨김·누르면 같은 조건),
// AI 실패 → 단어 검색, 찾는 동안 회색 카드. 문장 검색은 가짜 AI(개발 중 쿠키 yujaem-fake-ai, src/lib/search/ai/fake.ts)
// 가짜 출처: 마포구 30개(전시 29 + 교육 1, 이름이 '가짜 무료 전시 NN'), 종로구 1개. 로컬 Supabase + `supabase db reset` 뒤(harness.md L4)
if (!process.env.CRON_SECRET && existsSync(".env.development.local")) process.loadEnvFile(".env.development.local");

const SENTENCE = "이번 주말 마포구에서 혼자 갈 만한 전시";
const visibleCards = (page: Page) => page.locator("main article").filter({ visible: true });
const chips = (page: Page) => page.getByRole("list", { name: "알아들은 조건" }).filter({ visible: true }).locator("li");
const suggestions = (page: Page) =>
  page.getByRole("region", { name: "문장으로 더 찾기" }).filter({ visible: true }).getByRole("button");
const total = (page: Page) =>
  page
    .locator("p")
    .filter({ hasText: /무료 항목 \d+개/ })
    .filter({ visible: true });
const searchBox = (page: Page) => page.getByRole("searchbox", { name: "검색" });
// 화면 스크립트가 붙기 전에 누른 Enter는 아무 일도 하지 않으므로, 네트워크가 잠잠해진 뒤 입력하고 주소가 바뀔 때까지 기다린다
const search = async (page: Page, q: string) => {
  await page.waitForLoadState("networkidle");
  await searchBox(page).fill(q);
  await searchBox(page).press("Enter");
  await expect(page).toHaveURL(/[?&]q=/);
};

// 딱지는 검색 결과와 함께 늦게 그려져 보여도 아직 스크립트가 안 붙었을 수 있다: 잠잠해진 뒤 누른다.
// 주소는 새 화면을 받은 뒤에 바뀐다. 혼자 돌면 0.1초지만 테스트가 몰리면 개발 서버가 5초를 넘기기도 해 15초까지 기다린다
const dropChip = async (page: Page, name: string) => {
  await page.waitForLoadState("networkidle");
  const before = new URL(page.url()).searchParams.get("drop") ?? "";
  await page.getByRole("button", { name: `${name} 조건 빼기` }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("drop") ?? "", { timeout: 15_000 }).not.toBe(before);
};

test.beforeEach(async ({ request, context, baseURL }) => {
  const res = await request.get("/api/cron/collect/seoul-culture?fake=1", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.status()).toBe(200);
  await context.addCookies([{ name: "yujaem-fake-ai", value: "1", url: baseURL ?? "http://localhost:3200" }]);
});

test("단어 검색: 낱말은 제목·장소에서 찾고, 고른 지역을 따르며 딱지가 없다", async ({ page }) => {
  await page.goto("/?region=11110");
  await search(page, "가짜");
  await expect(page).toHaveURL(/q=%EA%B0%80%EC%A7%9C/);
  await expect(total(page)).toHaveText("무료 항목 1개");
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(chips(page)).toHaveCount(0);
});

test("검색어 속 지역·분야 이름은 AI 없이 딱지가 되고, 지역 딱지를 빼면 전국으로 넓힌다", async ({ page }) => {
  await page.goto("/?region=11110");
  await search(page, "서울 전시");
  await expect(chips(page)).toHaveText(["서울", "전시·공연"]);
  await expect(total(page)).toHaveText("무료 항목 30개");
  await dropChip(page, "서울");
  await expect(page).toHaveURL(/drop=region/);
  await expect(chips(page)).toHaveText(["전시·공연"]);
  await expect(total(page)).toHaveText("무료 항목 30개");
  await expect(searchBox(page)).toHaveValue("서울 전시");
});

test("딱지로 뺀 조건은 위쪽에서 지역을 바꿔도 다시 살아나지 않는다", async ({ page }) => {
  await page.goto("/?region=11110");
  await search(page, "서울 전시");
  await dropChip(page, "전시·공연");
  await expect(page).toHaveURL(/drop=category/);
  await page.waitForLoadState("networkidle");
  // 머리줄 지역 버튼(폰 '종로구', PC '서울 종로구')
  await page
    .getByRole("banner")
    .getByRole("button", { name: /^서울( 전체)?$/ })
    .filter({ visible: true })
    .click();
  const picker = page.getByRole("dialog");
  await picker.getByRole("button", { name: "전국", exact: true }).click();
  await picker.getByRole("button", { name: "확인" }).click();
  // 여러 테스트가 같이 돌면 개발 서버가 다음 화면을 그리는 데 5초를 넘기기도 한다
  await expect(page).toHaveURL(/region=all/, { timeout: 15_000 });
  await expect(page).toHaveURL(/drop=category/);
  await expect(chips(page)).toHaveCount(0);
});

test("문장 → 조건 딱지 → 딱지 빼기, 추천은 결과 0개인 문장을 숨기고 누르면 셀 때와 같은 조건으로 찾는다", async ({
  page,
}) => {
  await page.goto("/?region=11110");
  await search(page, SENTENCE);
  await expect(chips(page)).toHaveText(["마포구", "전시·공연", "이번 주말"]);
  await expect(total(page)).toHaveText(/무료 항목 \d+개/);
  // 가짜 AI의 추천 3개 중 '이번 주말 마포구 영화'는 결과가 0개라 빠진다
  await expect(suggestions(page)).toHaveText(["이번 주말 마포구 전시", "서울 가짜 미술관 전시"]);

  await dropChip(page, "이번 주말");
  await expect(page).toHaveURL(/drop=date/);
  await expect(chips(page)).toHaveText(["마포구", "전시·공연"]);

  await suggestions(page).filter({ hasText: "서울 가짜 미술관 전시" }).click();
  await expect(searchBox(page)).toHaveValue("서울 가짜 미술관 전시");
  await expect(page).not.toHaveURL(/drop=/);
  // 이 추천은 남는 낱말이 둘이라 단어 검색: 찾을 말('가짜'·'미술관')은 검색 칸에 보이고 딱지로는 보이지 않는다(decisions/0012)
  await expect(chips(page)).toHaveText(["서울", "전시·공연"]);
  // 서울 전시 중 제목·장소에 '가짜'와 '미술관'이 모두 있는 것(가짜 출처 30개 중 하나는 장소에 '미술관'이 없다)
  await expect(total(page)).toHaveText("무료 항목 29개");
});

test("AI가 실패하면 실패 문구 없이 단어 검색으로 찾고, 코드가 알아들은 딱지는 남는다", async ({ page }) => {
  await page.goto("/?region=11110");
  await search(page, "서울 가짜 근처 실패 전시");
  await expect(chips(page)).toHaveText(["서울", "전시·공연"]);
  await expect(suggestions(page)).toHaveCount(0);
  // '실패'는 가짜 AI를 실패시키는 말이라 제목에 없어 0개가 된다. 빈 화면이고 실패를 알리는 문구는 없다
  await expect(total(page)).toHaveText("무료 항목 0개");
  await expect(page.getByText(/AI|실패했/)).toHaveCount(0);
});

test("찾는 동안 결과 자리에 회색 카드가 보이고, 결과가 오면 사라진다", async ({ page, context, baseURL }) => {
  // 가짜 AI가 2초 늦게 답하게 한다(쿠키 값이 지연 ms)
  await context.addCookies([{ name: "yujaem-fake-ai", value: "2000", url: baseURL ?? "http://localhost:3200" }]);
  // 캐시에 있으면 AI를 부르지 않아 늦지 않으므로 처음 보는 문장을 쓴다(가짜 AI는 모르는 문장에 빈 조건을 준다)
  const fresh = `마포구 전시 회색카드 확인 ${Math.random().toString(36).slice(2, 8)}`;
  await page.goto("/?region=11110");
  await search(page, fresh);
  await expect(page.getByTestId("search-skeleton-card").first()).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "불러오는 중이에요" })).toBeAttached();
  // 코드가 알아들은 마포구·전시는 AI가 빈 답을 줘도 딱지로 남는다
  await expect(chips(page)).toHaveText(["마포구", "전시·공연"]);
  await expect(page.getByTestId("search-skeleton-card")).toHaveCount(0);
});

test("지역·분야 이름이 여러 개면 그중 어느 하나에 맞는 항목을 모두 찾고, 딱지 X는 그 이름 하나만 뺀다(ADR 0012)", async ({
  page,
}) => {
  await page.goto("/?region=11110");
  await search(page, "마포구 종로구 전시");
  await expect(chips(page)).toHaveText(["마포구", "종로구", "전시·공연"]);
  await expect(total(page)).toHaveText("무료 항목 30개");
  await dropChip(page, "종로구");
  await expect(page).toHaveURL(/drop=region%3A11110/);
  await expect(chips(page)).toHaveText(["마포구", "전시·공연"]);
  await expect(total(page)).toHaveText("무료 항목 29개");
  await dropChip(page, "마포구");
  await expect(chips(page)).toHaveText(["전시·공연"]);
  await expect(total(page)).toHaveText("무료 항목 30개");
});

test("분야 이름이 두 개면 두 분야 중 어느 하나('전시 교육')", async ({ page }) => {
  await page.goto("/?region=11440");
  await search(page, "전시 교육");
  await expect(chips(page)).toHaveText(["전시·공연", "교육"]);
  await expect(total(page)).toHaveText("무료 항목 30개");
  await dropChip(page, "전시·공연");
  await expect(chips(page)).toHaveText(["교육"]);
  await expect(total(page)).toHaveText("무료 항목 1개");
});
