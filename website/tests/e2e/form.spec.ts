import { expect, test } from "@playwright/test";
import { ready } from "./helpers";

test.describe("the contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact/");
    await ready(page);
  });

  test("names what is wrong and sends nothing", async ({ page }) => {
    await page.locator("[data-cf-send]").click();
    await expect(page.locator("[data-cf-summary]")).toBeVisible();
    await expect(page.locator('[data-field="given"] .error')).toBeVisible();
    await expect(page.locator('input[name="given"]')).toBeFocused();
  });

  test("hands a correct message to the visitor's own mail app while it is a stub", async ({
    page,
  }) => {
    await page.locator('label:has(input[name="topic"][value="invest"])').click();
    await page.fill('input[name="given"]', "Anna");
    await page.fill('input[name="family"]', "Silva");
    await page.fill('input[name="email"]', "anna@example.com");
    await page.fill('textarea[name="message"]', "I would like to talk about investing in Celeste.");
    await page.locator('[data-field][data-kind="consent"] label').click();
    await page.locator("[data-cf-send]").click();
    const mail = page.locator('[data-cf-panel="stub"] [data-cf-mail]').first();
    await expect(mail).toBeVisible();
    const href = (await mail.getAttribute("href")) ?? "";
    expect(href).toMatch(/^mailto:/);
    expect(decodeURIComponent(href)).toContain("Investing");
    expect(decodeURIComponent(href)).toContain("Anna Silva");
  });

  test("its smiley stays visible, big, and clear of words and fields", async ({ page }) => {
    await page.fill('input[name="given"]', "Anna");
    const mate = page.locator("[data-mate]");
    await expect(mate).toHaveClass(/here/);
    await page.waitForTimeout(900);
    const box = await mate.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width };
    });
    expect(box.w).toBeGreaterThanOrEqual(60);
    const overlaps = await page.evaluate((m) => {
      const things = [
        ...document.querySelectorAll(
          "[data-contact-form] :is(input:not([type=radio],[type=checkbox]), textarea, .chip, .btn, h1, h2, p, label)",
        ),
      ];
      return things
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.height)
        .some((r) => r.left < m.r && r.right > m.l && r.top < m.b && r.bottom > m.t);
    }, box);
    expect(overlaps).toBe(false);
  });
});
