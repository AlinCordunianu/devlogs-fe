import { defineConfig } from "@playwright/test";

const vinext = process.env.MOTION_E2E_RUNTIME === "vinext";
const port = vinext ? 3011 : 3010;

export default defineConfig({
  testDir: "./tests",
  testMatch: ["public.spec.ts", "motion.spec.ts", "admin.spec.ts"],
  workers: 1,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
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
      command: vinext
        ? `npx vite dev --port ${port}`
        : `npm run dev -- --port ${port}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
      timeout: 90000,
      env: {
        DEVLOGS_API_URL: "http://127.0.0.1:3109",
        DEVLOGS_SITE_URL: "https://publication.example.test",
      },
    },
  ],
});
