import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts", "frontend/js/**/*.mjs"],
      exclude: ["src/server.ts", "src/prisma/seed.ts"],
      all: true,
      thresholds: {
        statements: 60,
        branches: 65,
        functions: 75,
        lines: 60,
      },
    },
    include: [
      "tests/unit/**/*.test.ts",
      "tests/frontend/**/*.test.ts",
      "tests/**/*.api.test.ts",
      "tests/**/*.test.ts",
    ],
    exclude: ["tests/e2e/**", "node_modules/**", "dist/**"],
    noFileParallelism: true,
  },
});
