import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /qa-remediation\.spec\.ts/,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3025",
    channel: "chrome",
    screenshot: "only-on-failure",
  },
});
