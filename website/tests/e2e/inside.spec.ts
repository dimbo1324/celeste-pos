/** Inside: the rope of the languages and the journal, a receipt that the page feeds out. */
import { type Page, expect } from "@playwright/test";
import { JOURNAL } from "../../src/data/journal";
import { LANGS, ready, test } from "./helpers";

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};

/** The ways of the cables of the rope that is on the screen. */
const ways = (page: Page) =>
  page
    .locator("[data-rope]:visible [data-way]")
    .evaluateAll((all) => all.map((el) => el.getAttribute("d")));

test("four cables twist into the rope that was drawn for them, and it opens its eyes", async ({
  page,
}, info) => {
  const drawn = await (await page.request.get("/inside/")).text();
  const name = info.project.name === "phone" ? "slim" : "wide";
  const rope = [
    ...drawn.matchAll(new RegExp(`id="rope-${name}-\\d-\\d"[^>]*\\sd="([^"]+)"`, "g")),
  ].map((m) => m[1]);
  expect(rope).toHaveLength(16);
  await goTo(page, "/inside/");
  // It begins as something else.
  expect(await ways(page)).not.toEqual(rope);
  await expect.poll(() => ways(page), { timeout: 8000 }).toEqual(rope);
  await expect(page.locator("[data-rope]:visible [data-eyes]")).toHaveCSS("opacity", "1");
});

test("a payment is told language by language, and a light goes with it", async ({ page }) => {
  await goTo(page, "/inside/");
  const rows = page.locator("[data-row]");
  await expect(rows).toHaveCount(4);
  await expect(rows.locator("h2")).toHaveText(["Python", "Kotlin", "Go", "TypeScript"]);
  await expect(rows.first()).toHaveClass(/\bon\b/, { timeout: 8000 });
  await expect(rows.nth(1)).toHaveClass(/\bon\b/, { timeout: 8000 });
  await expect(page.locator("[data-row].on")).toHaveCount(1);
});

test("a language under the hand lights its cable, and the rope swings when it is struck", async ({
  page,
}, info) => {
  await goTo(page, "/inside/");
  const phone = info.project.name === "phone";
  const eyes = page.locator("[data-rope]:visible [data-eyes]");
  await expect(eyes).toHaveCSS("opacity", "1", { timeout: 8000 });
  const kotlin = page.locator('[data-row="kotlin"]');
  if (phone) await kotlin.tap();
  else await kotlin.hover();
  await expect(page.locator("[data-braid]")).toHaveAttribute("data-on", "kotlin");
  await expect(page.locator('[data-rope]:visible [data-cable="kotlin"]').first()).toHaveClass(
    /\bon\b/,
  );
  if (phone) await page.locator("h1").tap();
  else await page.locator("h1").hover();
  await expect(page.locator("[data-braid]")).not.toHaveAttribute("data-on", /./);

  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect
    .poll(async () => {
      const before = await ways(page);
      await page.waitForTimeout(200);
      return (await ways(page)).join() === before.join();
    })
    .toBe(true);
  const still = await ways(page);
  const box = await page.locator("[data-rope]:visible").boundingBox();
  if (!box) throw new Error("no rope");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.84);
  await expect.poll(async () => (await ways(page)).join() !== still.join()).toBe(true);
  // And it comes to rest where it was.
  await expect
    .poll(async () => (await ways(page)).join() === still.join(), { timeout: 12_000 })
    .toBe(true);
});

test("the receipt is printed as the page goes by, and its terminal says what", async ({ page }) => {
  await goTo(page, "/inside/");
  const roll = page.locator("[data-roll]");
  const days = page.locator("[data-day]");
  await expect(days).toHaveCount(JOURNAL.length);
  const out: number[] = [];
  for (const i of [3, 7, 11, JOURNAL.length - 1]) {
    // A day comes out of the terminal, a little more than its first line.
    await page.evaluate((n) => {
      const day = document.querySelectorAll("[data-day]")[n] as Element;
      const printer = document.querySelector("[data-printer]") as Element;
      const to = (px: number) => scrollBy({ top: px, behavior: "instant" });
      to(day.getBoundingClientRect().top - innerHeight / 2);
      to(day.getBoundingClientRect().top - printer.getBoundingClientRect().top + 30);
    }, i);
    for (const [shown, from] of [
      ["[data-now]", "data-when"],
      ["[data-title-now]", "data-title"],
    ] as const)
      await expect(page.locator(shown)).toHaveText((await days.nth(i).getAttribute(from)) ?? "?");
    out.push(
      await page
        .locator("[data-printed]")
        .evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--printed"))),
    );
  }
  expect([...out].sort((a, b) => a - b)).toEqual(out);
  expect(out[0]).toBeGreaterThan(0);
  await page.locator("[data-paper] .tail .more").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy({ top: innerHeight, behavior: "instant" }));
  await expect(roll).toHaveClass(/\bdone\b/);
});

for (const lang of LANGS)
  test(`no line of the receipt leaves its paper or its screen, in ${lang.code}`, async ({
    page,
  }, info) => {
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
      // Every title has room on the screen of the terminal: two lines at most.
      const tall = await page.locator("[data-title-now]").evaluate((el) => {
        const place = (el.parentElement as HTMLElement).clientHeight;
        const titles = [...document.querySelectorAll<HTMLElement>("[data-day]")];
        const was = el.textContent;
        const over = titles
          .map((day) => {
            el.textContent = day.dataset.title ?? "";
            return { title: el.textContent, high: (el as HTMLElement).offsetHeight - place };
          })
          .filter(({ high }) => high > 1);
        el.textContent = was;
        return over;
      });
      expect(tall, `${width}px`).toEqual([]);
    }
  });

test("with less motion the receipt and the rope are simply there", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await goTo(page, "/inside/");
  const before = await ways(page);
  expect(before).toHaveLength(16);
  await expect(page.locator("[data-rope]:visible [data-eyes]")).toHaveCSS("opacity", "1");
  await page.waitForTimeout(600);
  expect(await ways(page)).toEqual(before);
  const last = page.locator("[data-day]").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
});
