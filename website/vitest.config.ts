import { defineConfig } from "vitest/config";

/**
 * Unit tests: the logic that does not need a browser (i18n, data, rules, helpers). Browser
 * behaviour is covered end to end by Playwright (playwright.config.ts, tests/e2e).
 */
export default defineConfig({
  // public/sw.js is tested like any other module, not served as a finished file.
  publicDir: false,
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: [
        "src/lib/**/*.ts",
        "src/i18n/**/*.ts",
        "src/data/**/*.ts",
        "src/config/site.ts",
        "src/config/form.ts",
        "src/config/video.ts",
        "src/config/font-vars.ts",
        "src/scripts/motion.ts",
        "src/scripts/memory.ts",
        "src/pages/**/*.ts",
        "public/sw.js",
      ],
      reporter: ["text", "html"],
      thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 },
    },
  },
});
