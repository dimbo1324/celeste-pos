/** Inside: the ring of the languages and the journal, a receipt that the page feeds out. */
import { type Page, expect } from "@playwright/test";
import { LINES } from "../../src/data/facts";
import { JOURNAL } from "../../src/data/journal";
import { LANGS, ready, test } from "./helpers";

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};

test("the line of the languages closes into the ring that was drawn for it", async ({ page }) => {
  const drawn = await (await page.request.get("/inside/")).text();
  const ring = [...drawn.matchAll(/<path class="arc[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  expect(ring).toHaveLength(4);
  await goTo(page, "/inside/");
  const now = () =>
    page.locator("[data-arc]").evaluateAll((all) => all.map((el) => el.getAttribute("d")));
  await expect.poll(now, { timeout: 6000 }).toEqual(ring);
  await expect(page.locator("[data-middle]")).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-middle] b")).toHaveText("215,000");
  for (const [id, lines] of Object.entries(LINES.value))
    await expect(page.locator(`[data-row="${id}"] .lines`)).toContainText(
      lines.toLocaleString("en-US"),
    );
  // It is said that this is an estimate.
  await expect(page.locator("[data-ring] figcaption")).toContainText(/estimate/i);
});

test("a language under the hand comes into the middle of the ring", async ({ page }, info) => {
  await goTo(page, "/inside/");
  const middle = page.locator("[data-middle]");
  await expect(middle).toHaveCSS("opacity", "1", { timeout: 6000 });
  const kotlin = page.locator('[data-row="kotlin"]');
  if (info.project.name === "phone") await kotlin.tap();
  else await kotlin.hover();
  await expect(middle.locator("span")).toHaveText("Kotlin");
  await expect(middle.locator("b")).toHaveText((await kotlin.getAttribute("data-percent")) ?? "?");
  await expect(page.locator('[data-arc="kotlin"]')).toHaveClass(/\bon\b/);
  if (info.project.name === "phone") await page.locator("h1").tap();
  else await page.locator("h1").hover();
  await expect(middle.locator("b")).toHaveText("215,000");
});

test("the receipt is printed as the page goes by, and its terminal counts the code", async ({
  page,
}) => {
  await goTo(page, "/inside/");
  const roll = page.locator("[data-roll]");
  const count = page.locator("[data-count]");
  const days = page.locator("[data-day]");
  await expect(days).toHaveCount(JOURNAL.length);
  const seen: number[] = [];
  for (const i of [3, 7, 11, JOURNAL.length - 1]) {
    // A day comes out of the terminal, a little more than its first line.
    await page.evaluate((n) => {
      const day = document.querySelectorAll("[data-day]")[n] as Element;
      const printer = document.querySelector("[data-printer]") as Element;
      const to = (px: number) => scrollBy({ top: px, behavior: "instant" });
      to(day.getBoundingClientRect().top - innerHeight / 2);
      to(day.getBoundingClientRect().top - printer.getBoundingClientRect().top + 30);
    }, i);
    await expect(page.locator("[data-now]")).toHaveText(
      (await days.nth(i).getAttribute("data-when")) ?? "?",
    );
    seen.push(Number((await count.innerText()).replace(/\D/g, "")));
  }
  expect([...seen].sort((a, b) => a - b)).toEqual(seen);
  expect(seen[0]).toBeGreaterThan(0);
  await page.locator("[data-paper] .tail .more").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy({ top: innerHeight, behavior: "instant" }));
  await expect(roll).toHaveClass(/\bdone\b/);
  await expect(count).toHaveText("215,000");
});

for (const lang of LANGS)
  test(`no line of the receipt leaves its paper, in ${lang.code}`, async ({ page }, info) => {
    await goTo(page, `/${lang.prefix}inside/`);
    for (const width of info.project.name === "phone" ? [412, 360, 320] : [1440, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      const out = await page.locator("[data-paper]").evaluate((paper) => {
        const sheet = paper.getBoundingClientRect();
        const range = document.createRange();
        const walk = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
        const lost: string[] = [];
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          if (!node.textContent?.trim() || node.parentElement?.closest(".sr-only")) continue;
          range.selectNodeContents(node);
          for (const r of range.getClientRects())
            if (r.left < sheet.left - 0.5 || r.right > sheet.right + 0.5)
              lost.push(node.textContent.trim().slice(0, 40));
        }
        return lost;
      });
      expect(out, `${width}px`).toEqual([]);
    }
  });

test("with less motion the receipt and the ring are simply there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await goTo(page, "/inside/");
  await expect(page.locator("[data-middle] b")).toHaveText("215,000");
  const last = page.locator("[data-day]").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
});
