import { expect } from "@playwright/test";
import { LANGS, PAGES, ready, savesTraffic, watchErrors, test } from "./helpers";

for (const lang of LANGS) {
  for (const slug of PAGES) {
    test(`/${lang.prefix}${slug} opens clean in ${lang.code}`, async ({ page }) => {
      const errors = watchErrors(page);
      if (slug === "pay/") await savesTraffic(page);
      const response = await page.goto(`/${lang.prefix}${slug}`);
      expect(response?.status()).toBe(200);
      await ready(page);
      const html = page.locator("html");
      await expect(html).toHaveAttribute("lang", lang.code);
      await expect(html).toHaveAttribute("dir", lang.dir);
      await expect(page).toHaveTitle(/Celeste POS/);
      await expect(page.locator("h1")).toHaveCount(1);
      // Nothing sticks out sideways.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      // Every image says what it shows, or is marked as decoration.
      const unnamed = await page.locator("img:not([alt])").count();
      expect(unnamed).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}

test("an unknown address gets the page that says nothing is here", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

test("every button and link has a name a screen reader can say", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const nameless = await page.evaluate(() =>
    [...document.querySelectorAll("a[href], button")]
      .filter((el) => !el.closest("[aria-hidden=true], [inert]"))
      .filter(
        (el) =>
          !(el.getAttribute("aria-label") || el.textContent?.trim() || el.getAttribute("title")),
      )
      .map((el) => el.outerHTML.slice(0, 80)),
  );
  expect(nameless).toEqual([]);
});
