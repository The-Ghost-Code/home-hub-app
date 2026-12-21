import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.js",
  use: {
    baseURL: "http://127.0.0.1:43173",
    channel: process.env.HOMEHUB_BROWSER || undefined,
  },
  webServer: {
    command: "npm run start",
    env: { HOMEHUB_PORT: "43173" },
    url: "http://127.0.0.1:43173",
    reuseExistingServer: false,
  },
});
