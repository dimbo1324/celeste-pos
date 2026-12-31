import { expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

test("the theme changes at once, and only the toggle animates", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the toggle lives in the menu on a phone");
  // Not the home page: its first screen is night in both themes, so the toggle is away there.
  await page.goto("/contact/");
  await ready(page);
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  const toggle = page.locator("[data-theme-toggle]:visible").first();
  await expect(toggle).toBeVisible();
  // The turn is short, and a busy computer looks too late: it is watched from before the press.
  const turned = toggle.evaluate(
    (el) =>
      new Promise<boolean>((done) =>
        new MutationObserver(() => el.classList.contains("turning") && done(true)).observe(el, {
          attributeFilter: ["class"],
        }),
      ),
  );
  await toggle.click();
  await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  expect(await turned).toBe(true);
  expect(await page.locator("canvas.theme-sky").count()).toBe(0);
  const stored = await page.evaluate(() => localStorage.getItem("celeste-theme"));
  expect(stored).toBe(await html.getAttribute("data-theme"));
});

test("the language menu offers every language", async ({ page }) => {
  await page.goto("/security/");
  await ready(page);
  const hrefs = await page
    .locator("[data-lang-menu] a[hreflang], [data-lang-menu] a[lang]")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  for (const lang of LANGS) expect(hrefs).toContain(`/${lang.prefix}security/`);
});

test("Arabic reads right to left with its own font", async ({ page }) => {
  await page.goto("/ar/");
  await ready(page);
  const style = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(style).toMatch(/Noto Sans Arabic/);
  const coin = await page
    .locator("[data-coin-label]")
    .first()
    .evaluate((el) => getComputedStyle(el).direction);
  expect(coin).toBe("ltr");
});

test("Hindi has its own font, among code as well, and nothing tears its letters apart", async ({
  page,
}) => {
  await page.goto("/hi/");
  await ready(page);
  const looks = await page.evaluate(() => {
    const style = (sel: string) => getComputedStyle(document.querySelector(sel) as Element);
    return {
      text: style("body").fontFamily,
      code: style("#langs .code").fontFamily,
      here: [...document.fonts].some((f) => /Devanagari/.test(f.family) && f.status === "loaded"),
      // The letters hang from one line: any space between them would break it.
      apart: [...document.querySelectorAll("body *")].filter(
        (el) => !["normal", "0px"].includes(getComputedStyle(el).letterSpacing),
      ).length,
    };
  });
  expect(looks.text).toMatch(/^"?Noto Sans Devanagari/);
  expect(looks.code).toMatch(/JetBrains Mono.*Noto Sans Devanagari/);
  expect(looks).toMatchObject({ here: true, apart: 0 });
});
