import { expect } from "@playwright/test";
import { ready, test } from "./helpers";

/** Which gates pass, stop or are never reached, for each try (as in src/scripts/security.ts). */
const EXPECTED = [
  ["is-pass", "is-pass", "is-pass", "is-pass"],
  ["is-stop", "is-missed", "is-missed", "is-missed"],
  ["is-pass", "is-pass", "is-stop", "is-missed"],
  ["is-pass", "is-pass", "is-pass", "is-stop"],
];

for (const [attempt, states] of EXPECTED.entries())
  test(`try ${attempt} lights the gates it passes and stops at the right one`, async ({ page }) => {
    await page.goto("/security/");
    await ready(page);
    await page.locator("[data-gates-scene]").scrollIntoViewIfNeeded();
    // Another try first: what it has lit goes out again.
    await page.locator(`label:has([data-try="${(attempt + 3) % 4}"])`).click();
    await page.locator(`label:has([data-try="${attempt}"])`).click();
    for (const [i, state] of states.entries())
      await expect(page.locator(`[data-gate="${i}"]`)).toHaveClass(new RegExp(state), {
        timeout: 6000,
      });
    await expect(page.locator(`[data-verdict="${attempt}"]`)).toBeVisible();
    const bank = page.locator("[data-gates-bank]");
    if (attempt === 0) await expect(bank).toHaveClass(/is-pass/);
    else await expect(bank).not.toHaveClass(/is-pass/);
  });

test("each gate says what it checks", async ({ page }) => {
  await page.goto("/security/");
  const hints = await page.locator("[data-gate] .hint").allTextContents();
  expect(hints).toHaveLength(4);
  for (const hint of hints) expect(hint.trim().length).toBeGreaterThan(5);
});
