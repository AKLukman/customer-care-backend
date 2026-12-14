import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",

    include: ["tests/**/*.test.ts"],

    env: {
      NODE_ENV: "test",
      FRONTEND_URL: "http://localhost:3000",
      LOG_LEVEL: "silent",
      DATABASE_URL: "postgresql://test:test@localhost:5432/trade_saas_test",
    },

    clearMocks: true,
    restoreMocks: true,
  },
});
