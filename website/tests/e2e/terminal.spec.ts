/**
 * The terminal of "Try it yourself": where the buttons stand and how the page leads a phone to the
 * button and then to the receipt (src/components/how/Demo.astro, src/scripts/terminal.ts).
 */
import { expect, type Page } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

const demo = (page: Page) => page.locator("[data-demo]");
const dock = (page: Page, answer: "yes" | "no") =>
  page.locator(`[data-demo-dock] [data-demo-smile="${answer}"]`);
const beside = (page: Page) => page.locator('.demo-buttons [data-demo-smile="yes"]');
const height = (page: Page) => page.evaluate(() => Math.round(scrollY));

/** Opens the page and pays up to the moment when the terminal waits for a smile. */
async function askForSmile(page: Page, prefix = "") {
  await page.goto(`/${prefix}how-it-works/`);
  await ready(page);
  await page.locator("[data-demo] [data-charge]").click();
  await expect(demo(page)).toHaveAttribute("data-state", "smile");
}

/** It is all the way out, between the header and the line of the scroll, and the page is at rest. */
async function inFreePart(page: Page, sel: string) {
  await expect
    .poll(() =>
      page.evaluate(async (s) => {
        const el = document.querySelector(s) as HTMLElement;
        const before = scrollY;
        await new Promise((r) => setTimeout(r, 150));
        const box = el.getBoundingClientRect();
        const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        const out = getComputedStyle(el).transform === "none";
        const seen = box.top >= header && box.bottom <= innerHeight - 40;
        return out && seen && before === scrollY;
      }, sel),
    )
    .toBe(true);
}

test.describe("on a phone", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "the phone layout"));

  for (const [width, height] of [
    [320, 480],
    [360, 560],
    [412, 740],
  ] as const)
    test(`${width}×${height}: the page leads to the button, then to the receipt`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await askForSmile(page);
      await expect(dock(page, "yes")).toBeVisible();
      await inFreePart(page, "[data-demo-dock]");
      await dock(page, "yes").tap();
      await expect(demo(page)).toHaveAttribute("data-state", "paid");
      await expect(dock(page, "yes")).toBeHidden();
      await inFreePart(page, "[data-slip]");
    });

  test("the buttons come only when it is time to smile", async ({ page }) => {
    await page.goto("/how-it-works/");
    await ready(page);
    await expect(beside(page)).toBeHidden();
    await expect(dock(page, "yes")).toBeHidden();
    await page.locator("[data-demo] [data-charge]").tap();
    await expect(demo(page)).toHaveAttribute("data-state", "look");
    await expect(dock(page, "yes")).toBeHidden();
    await expect(dock(page, "yes")).toBeVisible();
    await expect(dock(page, "yes")).toBeEnabled();
    await dock(page, "no").tap();
    await expect(demo(page)).toHaveAttribute("data-state", "refused");
    await expect(dock(page, "no")).toBeHidden();
  });

  test("both buttons fit in every language", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const { prefix } of LANGS) {
      await page.goto(`/${prefix}how-it-works/`);
      await ready(page);
      const bad = await page.locator("[data-demo-dock] .btn").evaluateAll((all) =>
        all
          .filter((b) => {
            const dock = b.parentElement as HTMLElement;
            const left = dock.getBoundingClientRect().left;
            return (
              b.scrollWidth > b.clientWidth ||
              dock.scrollWidth > dock.clientWidth ||
              left < 0 ||
              left + dock.offsetWidth > innerWidth
            );
          })
          .map((b) => b.textContent?.trim()),
      );
      expect(bad, prefix || "en").toEqual([]);
    }
  });

  test("the visitor's own touch stops the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await askForSmile(page);
    await inFreePart(page, "[data-demo-dock]");
    const before = await height(page);
    await dock(page, "yes").tap();
    await expect.poll(() => height(page), { intervals: [20] }).toBeLessThan(before - 5);
    const stopped = await page.evaluate(() => {
      dispatchEvent(new Event("touchstart"));
      return Math.round(scrollY);
    });
    await page.waitForTimeout(700);
    expect(await height(page)).toBe(stopped);
  });

  test("somebody who went on reading is left alone", async ({ page }) => {
    await page.goto("/how-it-works/");
    await ready(page);
    await page.locator("[data-demo] [data-charge]").tap();
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(demo(page)).toHaveAttribute("data-state", "smile");
    await page.waitForTimeout(700);
    expect(await height(page)).toBe(0);
  });

  test("with less motion the page is there at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 560 });
    await askForSmile(page);
    await inFreePart(page, "[data-demo-dock]");
  });
});

test("on a computer the buttons stay beside the terminal and the page stands still", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "the computer layout");
  await askForSmile(page);
  await expect(page.locator("[data-demo-dock]")).toBeHidden();
  await expect(beside(page)).toBeEnabled();
  await beside(page).click();
  const before = await height(page);
  await expect(demo(page)).toHaveAttribute("data-state", "paid");
  await page.waitForTimeout(700);
  expect(await height(page)).toBe(before);
});
