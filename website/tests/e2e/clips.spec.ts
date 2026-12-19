/** The two silent films of the site: the living picture of the gallery and the way to Russian. */
import { type Page, expect } from "@playwright/test";
import { ready, test } from "./helpers";

const clip = (page: Page) => page.locator("#gallery [data-gallery-clip]");
const playing = (page: Page) =>
  clip(page).evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0);

async function showClip(page: Page): Promise<void> {
  await page.goto("/");
  await ready(page);
  await page
    .locator("#gallery")
    .evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 40));
  await clip(page).evaluate((v) => {
    const row = v.closest<HTMLElement>("[data-gallery-row]");
    const li = v.closest("li");
    if (row && li) row.scrollLeft = li.offsetLeft - 40;
  });
}

test("the living picture plays while it is seen, silent, and stops when it is not", async ({
  page,
}) => {
  await showClip(page);
  await expect.poll(() => playing(page), { timeout: 15_000 }).toBe(true);
  await expect(clip(page)).toHaveClass(/alive/);
  expect(await clip(page).evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => clip(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test("the living picture lives on the whole screen too", async ({ page }) => {
  await showClip(page);
  await page.locator("[data-gallery-open]:has([data-gallery-clip])").click();
  const film = page.locator("[data-gallery-stage] video");
  await expect(film).toHaveClass(/alive/, { timeout: 15_000 });
  await page.keyboard.press("Escape");
  await expect(film).toHaveCount(0);
});

test("who asked for less motion sees a photograph", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await showClip(page);
  await page.waitForTimeout(900);
  expect(await clip(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await expect(clip(page)).not.toHaveClass(/alive/);
});

/** Opens the list of languages and waits until the film is ready to run. */
async function languages(page: Page, name: string): Promise<void> {
  await page.goto("/security/");
  await ready(page);
  if (name === "phone") await page.locator("header button:visible").last().click();
  else await page.locator("[data-lang-menu] summary").click();
  await expect
    .poll(() => page.locator("[data-leave-film]").evaluate((v: HTMLVideoElement) => v.readyState), {
      timeout: 15_000,
    })
    .toBeGreaterThan(2);
}

test("on the way to Russian the film plays, and the same page opens in Russian", async ({
  page,
}, info) => {
  await languages(page, info.project.name);
  await page.locator('[data-lang-link="ru"]:visible').click({ noWaitAfter: true });
  const glass = page.locator("[data-leave]");
  await expect(glass).toHaveClass(/with-film/);
  await expect(page.locator("[data-leave-text]")).toHaveText("Русский");
  await page.waitForURL("**/ru/security/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  // The glass runs off and leaves nothing behind.
  await expect(glass).toBeHidden();
  await expect(glass).not.toHaveClass(/with-film|arrived/);
});

test("on the way to any other language the sign smiles as ever", async ({ page }, info) => {
  await languages(page, info.project.name);
  await page.locator('[data-lang-link="de"]:visible').click({ noWaitAfter: true });
  const glass = page.locator("[data-leave]");
  await expect(glass).toBeVisible();
  await expect(glass).not.toHaveClass(/with-film/);
  await page.waitForURL("**/de/security/");
  await expect(glass).toBeHidden();
});
