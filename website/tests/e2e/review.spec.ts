/** The owner's review of 2026-12-19: each remark that became a behaviour keeps a test here. */
import { expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

const desktopOnly = "the computer layout";
const phoneOnly = "the phone layout";

test("the privacy page is one step from the footer and from the consent box", async ({ page }) => {
  await page.goto("/ru/contact/");
  await ready(page);
  await expect(page.locator('.fine a[href="/ru/privacy/"]')).toHaveCount(1);
  await page.locator('[data-kind="consent"] a.privacy-link').click();
  await expect(page).toHaveURL(/\/ru\/privacy\/$/);
  await expect(page.locator("h1")).toBeVisible();
  // It tells where a letter goes, now that the form sends by itself.
  await expect(page.locator("main")).toContainText("Formspree");
});

test("a phone shows the verdict without scrolling after a try", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", phoneOnly);
  // The browser of a Galaxy A71 with its bars.
  await page.setViewportSize({ width: 412, height: 740 });
  await page.goto("/security/");
  await ready(page);
  const tries = page.locator("label:has([data-try])");
  await tries.first().evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 90));
  for (const i of [0, 2, 3, 1]) {
    await page.locator(`label:has([data-try="${i}"])`).tap();
    const verdict = page.locator(`[data-verdict="${i}"]`);
    await expect(verdict).toBeVisible();
    await expect(verdict).toBeInViewport({ ratio: 1, timeout: 8000 });
  }
});

test("the QR code is for a screen one can point a phone at", async ({ page }, info) => {
  await page.goto("/contact/");
  await ready(page);
  const qr = page.locator(".cf-side .qr");
  if (info.project.name === "phone") await expect(qr).toBeHidden();
  else await expect(qr).toBeVisible();
});

test("the theme toggle steps away where both themes look the same", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the toggle lives in the menu on a phone");
  await page.goto("/");
  await ready(page);
  const toggle = page.locator(".head-tools .theme-toggle");
  await expect(toggle).toBeHidden(); // the night of the first screen
  await page.evaluate(() => {
    const steps = document.querySelector("#video");
    if (steps) scrollTo(0, steps.getBoundingClientRect().top + scrollY);
  });
  await expect(toggle).toBeVisible();
  await page.goto("/security/");
  await ready(page);
  await expect(toggle).toBeVisible();
});

test("the gallery buttons stay in reach when a window is too short for their place", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", desktopOnly);
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/");
  await ready(page);
  const gallery = page.locator("#gallery");
  await gallery.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY));
  const nav = page.locator(".gallery-nav");
  await expect(nav).toBeInViewport({ ratio: 1 });
  const row = page.locator("[data-gallery-row]");
  const before = await row.evaluate((el) => el.scrollLeft);
  await nav.locator("button").last().click();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).not.toBe(before);
});

test("YouTube is asked for nothing before the press, and only its no-cookie player after", async ({
  page,
}) => {
  const asked: string[] = [];
  await page.route(/youtube|ytimg|googlevideo|doubleclick|google\.com/, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/html", body: "<title>player</title>" });
  });
  await page.goto("/");
  await ready(page);
  const coin = page.locator("#video [data-play]");
  await coin.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  await coin.click();
  const player = page.locator("#video iframe");
  await expect(player).toHaveCount(1);
  const src = new URL((await player.getAttribute("src")) ?? "");
  expect(src.host).toBe("www.youtube-nocookie.com");
  expect(src.searchParams.get("list")).toBe("UUcF9AimsgH37SmzZlklqDEA");
  expect(src.searchParams.get("cc_load_policy")).toBe("0");
  expect(src.searchParams.get("origin")).toBe(new URL(page.url()).origin);
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  for (const url of asked) expect(new URL(url).host).toBe("www.youtube-nocookie.com");
  // Closing it takes the player off the page.
  await page.locator("#video [data-video-close]").dispatchEvent("click");
  await expect(player).toHaveCount(0);
});

test("a robot that fills the hidden field sends nothing", async ({ page, sentToFormspree }) => {
  await page.goto("/contact/");
  await ready(page);
  await page.fill('input[name="given"]', "Robot");
  await page.fill('input[name="family"]', "Robot");
  await page.fill('input[name="email"]', "robot@example.com");
  await page.fill('textarea[name="message"]', "Buy something wonderful right now.");
  await page.locator('[data-kind="consent"] label').click();
  await page.locator('input[name="nickname_2"]').evaluate((el: HTMLInputElement) => {
    el.value = "robot";
  });
  await page.locator("[data-cf-send]").click();
  await expect(page.locator('[data-cf-panel="sent"]')).toBeHidden();
  await expect(page.locator('[data-cf-panel="failed"]')).toBeVisible();
  expect(sentToFormspree).toHaveLength(0);
});

test("a draft outlives a reload and goes once the letter is sent", async ({ page }) => {
  await page.goto("/contact/");
  await ready(page);
  const message = page.locator('textarea[name="message"]');
  await page.fill('input[name="given"]', "Anna");
  await page.fill('input[name="family"]', "Silva");
  await page.fill('input[name="email"]', "anna@example.com");
  await message.fill("A draft that must not get lost.");
  await page.locator('[data-kind="consent"] label').click();
  await page.reload();
  await ready(page);
  await expect(message).toHaveValue("A draft that must not get lost.");
  await page.locator("[data-cf-send]").click();
  await expect(page.locator('[data-cf-panel="sent"]')).toBeVisible();
  await page.reload();
  await ready(page);
  await expect(message).toHaveValue("");
});

test("an email address stays on one line on the narrowest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ["/contact/", "/ar/contact/"]) {
    await page.goto(path);
    await ready(page);
    const lines = await page.locator('.cf-side a[href^="mailto:"]').evaluateAll((links) =>
      links.map((a) => {
        const range = document.createRange();
        range.selectNodeContents(a);
        const tops = [...range.getClientRects()].filter((r) => r.width).map((r) => r.top);
        return new Set(tops.map(Math.round)).size;
      }),
    );
    expect(lines).toEqual([1, 1]);
  }
});

test("the gallery shows its photographs, not empty frames", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page
    .locator("#gallery")
    .evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 40));
  const first = page.locator("#gallery [data-gallery-open] img").first();
  await expect
    .poll(() => first.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 100))
    .toBe(true);
});

test("the sign of a people card never lies on its words, in any language", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "one run sets each width itself");
  for (const lang of LANGS) {
    await page.goto(`/${lang.prefix}`);
    await ready(page);
    for (const width of [320, 390, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const gaps = await page.locator("#people .go-zone").evaluateAll((zones) =>
        zones.map((zone) => {
          const words = zone.querySelector(".go")?.getBoundingClientRect();
          const sign = zone.querySelector(".sign")?.getBoundingClientRect();
          if (!words || !sign) return -1;
          return Math.max(sign.left - words.right, words.left - sign.right);
        }),
      );
      expect(gaps).toHaveLength(3);
      for (const gap of gaps) expect(gap, `${lang.code} at ${width}px`).toBeGreaterThanOrEqual(0);
    }
  }
});
