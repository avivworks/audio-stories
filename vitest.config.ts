import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "contract", include: ["tests/contract/**/*.test.ts"] } },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/support/global-setup.ts"],
          testTimeout: 30_000,
          // Files share one database (and one jobs table), so run them one at a time.
          fileParallelism: false,
        },
      },
      // Live-provider suites: opt-in only, they cost real API credits.
      { resolve: { alias }, test: { name: "live", include: ["tests/live/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "eval", include: ["evaluation/**/*.eval.ts"] } },
      { resolve: { alias }, test: { name: "benchmark", include: ["evaluation/benchmark/*.run.ts"] } },
      { resolve: { alias }, test: { name: "bakeoff", include: ["evaluation/bakeoff/*.run.ts"] } },
    ],
  },
});
