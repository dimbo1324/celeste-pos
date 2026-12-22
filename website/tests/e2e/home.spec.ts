import { type Page, expect } from "@playwright/test";
import { ready, test } from "./helpers";

/** How far the lowest point of the coin is from that of the line, px; the coin lies on it at zero. */
const gap = (page: Page) =>
  page.evaluate(() => {
    const bottom = (s: string) => document.querySelector(s)?.getBoundingClientRect().bottom ?? NaN;
    return Math.abs(
      bottom("section[data-hero] [data-coin]") - bottom("section[data-hero] [data-line]"),
    );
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
  await expect.poll(() => gap(page)).toBeLessThan(12);
});

test("the line throws the coin: it flies up, comes back and lies in the smile", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  const coin = page.locator("section[data-hero] [data-coin]");
  const handle = page.locator("[data-handle]");
  await expect(handle).toBeVisible();
  await expect.poll(() => gap(page)).toBeLessThan(24);
  const rest = await coin.boundingBox();
  const box = await handle.boundingBox();
  if (!rest || !box) throw new Error("no coin or no handle");
  await page.evaluate(() => {
    const seen = window as unknown as { highest: number };
    const el = document.querySelector("section[data-hero] [data-coin]") as Element;
    seen.highest = Infinity;
    const look = () => {
      seen.highest = Math.min(seen.highest, el.getBoundingClientRect().top + scrollY);
      requestAnimationFrame(look);
    };
    look();
  });
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 160, { steps: 12 });
  // The coin goes down with the line it lies on.
  await expect.poll(async () => (await coin.boundingBox())?.y ?? 0).toBeGreaterThan(rest.y + 20);
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 6000 });
  await expect.poll(() => gap(page)).toBeLessThan(12);
  const top = await page.evaluate(() => (window as unknown as { highest: number }).highest);
  // Higher than the coin is wide, and never out of the screen.
  expect(rest.y - top).toBeGreaterThan(rest.height);
  expect(top).toBeGreaterThan(0);
});
