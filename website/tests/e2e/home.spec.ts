import { expect } from "@playwright/test";
import { ready, test } from "./helpers";

test("the Rust logo stands centred over the three figures, Ferris right after the word Rust", async ({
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
  expect(gear && facts).toBeTruthy();
  if (gear && facts) {
    expect(Math.abs(gear.x + gear.width / 2 - (facts.x + facts.width / 2))).toBeLessThan(3);
    expect(gear.y + gear.height).toBeLessThanOrEqual(facts.y);
  }
  // Ferris stands on the line of the word, right behind its full stop.
  const word = await page.locator("#rust-title .rust-word").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.firstChild ?? el);
    const r = range.getBoundingClientRect();
    return { right: r.right, top: r.top, bottom: r.bottom, height: r.height };
  });
  expect(crab).toBeTruthy();
  if (crab) {
    expect(crab.x).toBeGreaterThanOrEqual(word.right - 4);
    expect(crab.x - word.right).toBeLessThan(word.height);
    const middle = crab.y + crab.height / 2;
    expect(middle).toBeGreaterThan(word.top);
    expect(middle).toBeLessThan(word.bottom);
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

test("whoever pulls the line while the coin still falls gets the sun on the line", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const watch = new MutationObserver(() => {
      const handle = document.querySelector<HTMLElement>("section[data-hero].live [data-handle]");
      if (!handle) return;
      watch.disconnect();
      setTimeout(() => handle.click(), 80);
    });
    watch.observe(document, { subtree: true, childList: true, attributeFilter: ["class"] });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  const gap = await page.evaluate(() => {
    const bottom = (s: string) => document.querySelector(s)?.getBoundingClientRect().bottom ?? NaN;
    return bottom("section[data-hero] [data-coin]") - bottom("section[data-hero] [data-line]");
  });
  expect(Math.abs(gap)).toBeLessThan(12);
});
