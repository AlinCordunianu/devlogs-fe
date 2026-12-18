import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "public.spec.ts",
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    channel: "msedge",
    headless: true,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/fixtures/public-api.mjs",
      url: "http://127.0.0.1:3109/__health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev",
      url: "http://localhost:3000",
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        DEVLOGS_API_URL: "http://127.0.0.1:3109",
        DEVLOGS_SITE_URL: "https://publication.example.test",
      },
    },
  ],
});
