import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests in the Chrome installed on the machine (no browser download): the built site,
 * served as a static host would (tests/serve.mjs), on a computer and on a phone. Unit tests:
 * vitest.config.ts.
 */
/** Another port (`E2E_PORT=4410`) when a server of an earlier run still holds this one. */
const PORT = Number(process.env.E2E_PORT ?? 4400);
const ASTRO = "node node_modules/astro/bin/astro.mjs";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  // Every worker is a browser that takes up to 800 MB: with more of them a computer with 16 GB starts
  // to swap, and tests that measure time fail.
  workers: 6,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome",
    // The terminal mode gets a made-up camera picture: no real camera, no question about it.
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `${ASTRO} build && node tests/serve.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
});
