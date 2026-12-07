import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: false,
  reporter: "html",
  use: {
    baseURL: "http://127.0.0.1:5500",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command:
        "npx prisma db push --schema prisma/schema.prisma --accept-data-loss && npx tsx src/prisma/seed.ts && npx tsx src/server.ts",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        DATABASE_URL: "file:./e2e.db",
        JWT_SECRET: "e2e-secret",
        JWT_EXPIRES_IN: "1h",
        EMAIL_MODE: "smtp",
        SMTP_HOST: "127.0.0.1",
        SMTP_PORT: "1",
        SMTP_USER: "e2e",
        SMTP_PASS: "e2e",
      },
    },
    {
      command: "py -m http.server 5500",
      url: "http://127.0.0.1:5500",
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
});
