import { defineConfig } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  testMatch: "admin.spec.ts",
  fullyParallel: true,
  workers: 2,
  webServer: {
    command:
      new URL(baseURL).port === "3001" ? "npm run dev:vinext" : "npm run dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
  reporter: "list",
  use: {
    baseURL,
    channel: "msedge",
    headless: true,
    trace: "retain-on-failure",
  },
});
