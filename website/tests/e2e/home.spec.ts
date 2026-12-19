import { expect, test } from "@playwright/test";
import { ready } from "./helpers";

test("the Rust logo stands centred over the three figures, Ferris at the lower right", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "the computer layout");
  await page.goto("/");
  await ready(page);
  const rust = page.locator("#rust");
  const top = await rust.evaluate((el) => el.getBoundingClientRect().top + scrollY);
  for (const k of [0.6, 1.2, 1.8, 2.25]) {
    await page.evaluate((y) => scrollTo(0, y), top + 900 * k);
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(800);
  const gear = await page.locator("[data-hud-gear]").boundingBox();
  const facts = await page.locator(".hud-facts").boundingBox();
  const crab = await page.locator("[data-crab]").boundingBox();
  const size = page.viewportSize() ?? { width: 1440, height: 900 };
  expect(gear && facts).toBeTruthy();
  if (gear && facts) {
    expect(Math.abs(gear.x + gear.width / 2 - (facts.x + facts.width / 2))).toBeLessThan(3);
    expect(gear.y + gear.height).toBeLessThanOrEqual(facts.y);
  }
  expect(crab).toBeTruthy();
  if (crab) {
    expect(crab.x + crab.width / 2).toBeGreaterThan(size.width * 0.6);
    expect(crab.y + crab.height / 2).toBeGreaterThan(size.height * 0.55);
  }
});

test("the hero pays with a smile when the line is pulled", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const handle = page.locator("[data-handle]");
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  if (!box) throw new Error("no handle");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 220, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 6000 });
});
