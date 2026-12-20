import { expect } from "@playwright/test";
import { ready, test } from "./helpers";

test.describe("the gallery", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await ready(page);
    await page.locator("[data-gallery-row]").scrollIntoViewIfNeeded();
  });

  test("on a phone a finger moves the row: no buttons lie in its way", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "the phone layout");
    await expect(page.locator("[data-gallery-next]")).toBeHidden();
    const row = page.locator("[data-gallery-row]");
    expect(await row.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(800);
    await expect(page.locator("[data-gallery-open]").nth(1)).toBeInViewport();
  });

  test("keeps its buttons under the pictures, never over them", async ({ page }, info) => {
    test.skip(info.project.name === "phone", "a phone has no buttons there");
    const nav = await page.locator(".gallery-nav").boundingBox();
    const frames = await page.locator("[data-gallery-open]").evaluateAll((all) =>
      all.map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right };
      }),
    );
    const top = (nav?.y ?? 0) + (await page.evaluate(() => scrollY));
    for (const f of frames) {
      const overlaps =
        f.left < (nav?.x ?? 0) + (nav?.width ?? 0) &&
        f.right > (nav?.x ?? 0) &&
        f.top < top + (nav?.height ?? 0) &&
        f.bottom > top;
      expect(overlaps).toBe(false);
    }
  });

  test("goes round: after the last picture the first, before the first the last", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "phone", "a phone has no buttons there");
    const row = page.locator("[data-gallery-row]");
    const left = () => row.evaluate((el) => Math.round(el.scrollLeft));
    const max = await row.evaluate((el) => el.scrollWidth - el.clientWidth);
    await page.locator("[data-gallery-prev]").click();
    await expect.poll(left).toBeGreaterThanOrEqual(max - 2);
    await page.locator("[data-gallery-next]").click();
    await expect.poll(left).toBe(0);
    await page.locator("[data-gallery-next]").click();
    await expect.poll(left).toBeGreaterThan(0);
  });

  test("opens a picture on the whole screen and goes round there too", async ({ page }) => {
    await page.locator("[data-gallery-open]").first().click();
    const viewer = page.locator("[data-gallery-viewer]");
    await expect(viewer).toBeVisible();
    const count = page.locator("[data-gallery-count]");
    const total = await page.locator("[data-gallery-open]").count();
    await expect(count).toContainText(`1`);
    await page.locator("[data-viewer-prev]").click();
    await expect(count).toContainText(`${total}`);
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
  });
});
