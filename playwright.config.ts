import { defineConfig, devices } from "@playwright/test";

// 이미 켜 둔 개발 서버가 있으면 BASE_URL로 그 서버를 쓴다(Next는 폴더마다 개발 서버 하나만 띄운다)
const baseURL = process.env.BASE_URL ?? "http://localhost:3200";

// 휴대폰은 시안 아트보드(390×844)와, PC는 1440×900 아트보드와 같은 크기
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL },
  projects: [
    {
      name: "phone",
      use: { ...devices["iPhone 13"], browserName: "chromium", viewport: { width: 390, height: 844 } },
    },
    { name: "pc", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: "pnpm dev --port 3200",
    url: `${baseURL}/dev/components`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
