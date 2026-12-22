/**
 * The terminal of "Try it yourself": where the buttons stand and how the page leads a phone to the
 * button and then to the receipt (src/components/how/Demo.astro, src/scripts/terminal.ts).
 */
import { expect, type Page } from "@playwright/test";
import { LANGS, answer, ready, test } from "./helpers";

const demo = (page: Page) => page.locator("[data-demo]");
const dock = (page: Page, says: "yes" | "no") =>
  page.locator(`[data-demo-dock] [data-demo-smile="${says}"]`);
const beside = (page: Page) => page.locator('.demo-buttons [data-demo-smile="yes"]');
/** The smiley that shows which buttons to press, and what it says. */
const guide = (page: Page) => page.locator("[data-guide]");
const words = (page: Page) => guide(page).locator("[data-mate-say]");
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
      await answer(page, dock(page, "yes"));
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
    await answer(page, dock(page, "no"));
    await expect(demo(page)).toHaveAttribute("data-state", "refused");
    await expect(dock(page, "no")).toBeHidden();
  });

  for (const { code, prefix } of LANGS)
    test(`the buttons, the smiley over them and its words fit a small phone, in ${code}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await askForSmile(page, prefix);
      await expect(words(page)).toHaveClass(/here/);
      await inFreePart(page, "[data-demo-dock]");
      const bad = await page
        .locator("[data-demo-dock]")
        .locator(".btn, [data-mate-body], [data-mate-say]")
        .evaluateAll((all) =>
          all
            .filter((el) => {
              const r = el.getBoundingClientRect();
              // Its words by the lines they take: a button that calls has a ring around it.
              const range = document.createRange();
              range.selectNodeContents(el);
              const lines = [...range.getClientRects()].filter((line) => line.width > 1);
              return (
                r.left < 0 ||
                r.right > innerWidth ||
                lines.some((line) => line.left < r.left - 1 || line.right > r.right + 1)
              );
            })
            .map((el) => el.textContent?.trim()),
        );
      expect(bad).toEqual([]);
    });

  test("the visitor's own touch stops the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await askForSmile(page);
    await inFreePart(page, "[data-demo-dock]");
    const before = await height(page);
    await answer(page, dock(page, "yes"));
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
  await beside(page).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const before = await height(page);
  await answer(page, beside(page));
  await expect(demo(page)).toHaveAttribute("data-state", "paid");
  await page.waitForTimeout(700);
  expect(await height(page)).toBe(before);
});

test("the smiley points at the two buttons when it is time to choose, and is glad of a smile", async ({
  page,
}, info) => {
  const phone = info.project.name === "phone";
  await page.goto("/how-it-works/");
  await ready(page);
  const says = JSON.parse((await words(page).getAttribute("data-lines")) ?? "{}") as Record<
    string,
    string
  >;
  const said = words(page).locator("[data-mate-words]");
  if (!phone) {
    // First it shows where to begin.
    await demo(page).scrollIntoViewIfNeeded();
    await expect(said).toHaveText(says.first ?? "?");
    await expect(demo(page)).toHaveClass(/calls/);
  }
  await page.locator("[data-demo] [data-charge]").click();
  await expect(demo(page)).toHaveAttribute("data-state", "smile");
  await expect(demo(page)).toHaveClass(/asks/);
  await expect(said).toHaveText(says.choose ?? "?");
  await expect(words(page)).toHaveClass(/here/);
  // It stands over the two buttons and covers neither of them.
  const yes = phone ? dock(page, "yes") : beside(page);
  const [me, button] = [await guide(page).boundingBox(), await yes.boundingBox()];
  if (!me || !button) throw new Error("no smiley or no button");
  expect(me.y + me.height).toBeLessThanOrEqual(button.y + 4);
  expect(button.y - me.y - me.height).toBeLessThan(80);
  await answer(page, yes);
  await expect(demo(page)).not.toHaveClass(/asks/);
  await expect(demo(page)).toHaveAttribute("data-state", "paid");
  if (!phone) await expect(said).toHaveText(says.paid ?? "?");
});

test("on a computer the smiley answers a press that came too early", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "a phone has no buttons yet");
  await page.goto("/how-it-works/");
  await ready(page);
  await beside(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await beside(page).click({ force: true });
  await expect(demo(page)).toHaveClass(/calls/);
  await expect(demo(page)).toHaveAttribute("data-state", "entry");
});
