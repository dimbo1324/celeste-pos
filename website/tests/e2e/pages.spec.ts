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
  await expect(page.locator("[data-nf-list] h2").first()).toBeVisible();
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
  // The language of the address comes first.
  await page.goto("/ru/no-such-page/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("[data-nf-list] > *").first()).toHaveAttribute("lang", "ru");
  // And the menu speaks it as well, and leads to its pages.
  const links = await page
    .locator(".menu-nav a")
    .evaluateAll((all) => all.map((a) => [a.textContent?.trim(), a.getAttribute("href")]));
  expect(links[0]).toEqual(["Главная", "/ru/"]);
  expect(links[2]).toEqual(["Безопасность", "/ru/security/"]);
  await expect(page.locator(".menu-cta")).toHaveAttribute("href", "/ru/contact/");
  await page.goto("/ar/no-such-page/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("its snakes crawl round the number, and lie still for who wants less motion", async ({
  page,
}) => {
  const errors = watchErrors(page);
  const bodies = () =>
    page.locator("[data-lost-body]").evaluateAll((all) => all.map((el) => el.getAttribute("d")));
  for (const motion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/no-such-page/");
    await ready(page);
    const before = await bodies();
    expect(before).toHaveLength(2);
    await page.waitForTimeout(700);
    const after = await bodies();
    expect(after.join() === before.join(), motion).toBe(motion === "reduce");
    for (const d of after) expect(d).not.toMatch(/NaN|Infinity/);
  }
  // The answer 404 itself is written down as an error by the browser.
  expect(errors.filter((e) => !/404/.test(e))).toEqual([]);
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
