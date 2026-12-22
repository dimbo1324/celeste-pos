/** What the project is written in: four scenes that the scroll moves sideways, on a black ground. */
import { type Page, expect } from "@playwright/test";
import { slideAt, stopOf } from "../../src/lib/slides";
import { LANGS, PAGES, ready, test } from "./helpers";

const SHOTS = [
  { id: "go", x: "start", y: "top" },
  { id: "kotlin", x: "end", y: "top" },
  { id: "typescript", x: "start", y: "bottom" },
  { id: "python", x: "end", y: "bottom" },
] as const;

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};

/** Scrolls the block to a part of its way, 0..1, at once. */
const stand = (page: Page, u: number) =>
  page.locator("#langs").evaluate((el, part) => {
    const pin = el.querySelector("[data-pin]") as HTMLElement;
    const box = el.getBoundingClientRect();
    const top = box.top + scrollY + (box.height - pin.offsetHeight) * part;
    scrollTo({ top, behavior: "instant" });
  }, u);

/** Which scene the scroll stands at now: 1.5 is half way from the second to the third. */
const place = async (page: Page) =>
  slideAt(
    await page.locator("#langs").evaluate((el) => {
      const pin = el.querySelector("[data-pin]") as HTMLElement;
      const box = el.getBoundingClientRect();
      return -box.top / (box.height - pin.offsetHeight);
    }),
    SHOTS.length,
  );

/** Goes to a scene and waits until the camera has come to rest there. */
async function open(page: Page, i: number): Promise<void> {
  await stand(page, stopOf(i, SHOTS.length));
  await expect(page.locator("#langs")).toHaveAttribute("data-now", SHOTS[i]?.id ?? "");
  await expect
    .poll(() =>
      page
        .locator(`#langs [data-shot="${SHOTS[i]?.id}"] [data-column]`)
        .evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).e)),
    )
    .toBeLessThan(1);
}

/** Where the parts of a scene are on the screen, in shares of it; words by the lines they take. */
const boxes = (page: Page, id: string) =>
  page.locator(`#langs [data-shot="${id}"]`).evaluate((el) => {
    const box = (sel: string) => {
      const range = document.createRange();
      const part = el.querySelector(sel) as Element;
      if (part.tagName === "IMG") range.selectNode(part);
      else range.selectNodeContents(part);
      const all = [...range.getClientRects()].filter((r) => r.width > 1);
      const [l, r] = [Math.min(...all.map((r) => r.left)), Math.max(...all.map((r) => r.right))];
      const [t, b] = [Math.min(...all.map((r) => r.top)), Math.max(...all.map((r) => r.bottom))];
      return { l: l / innerWidth, r: r / innerWidth, t: t / innerHeight, b: b / innerHeight };
    };
    return {
      badge: box("[data-badge] img"),
      figures: box(".figures"),
      title: box("h3"),
      lead: box("[data-words] p"),
    };
  });

test("the languages come one after another, each with its emblem in a corner of its own", async ({
  page,
}) => {
  await goTo(page, "/");
  await expect(page.locator("#langs [data-shot]")).toHaveCount(4);
  // The ground is black, as in a cinema.
  await expect(page.locator("#langs")).toHaveCSS("background-color", "rgb(3, 3, 5)");
  for (const [i, { id, x, y }] of SHOTS.entries()) {
    await open(page, i);
    const { badge, title } = await boxes(page, id);
    const middle = { x: (badge.l + badge.r) / 2, y: (badge.t + badge.b) / 2 };
    expect(middle.x < 0.5, id).toBe(x === "start");
    expect(middle.y < 0.5, id).toBe(y === "top");
    // The words stand at the other end.
    expect(title.t > badge.b, id).toBe(y === "top");
    // The line of the page wears the emblem and the colours of this language.
    await expect(page.locator("html")).toHaveAttribute("data-shot", id);
    await expect(page.locator("[data-sline-grip] img.now")).toHaveAttribute("data-sign", id);
    // The code is typed to its end.
    await expect(page.locator(`#langs [data-shot="${id}"]`)).toHaveClass(/typed/);
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator("html")).not.toHaveAttribute("data-shot", /./);
});

test("a scroll that stops half way is carried on to the next language", async ({ page }) => {
  await goTo(page, "/");
  await open(page, 1);
  const half = (stopOf(1, SHOTS.length) + stopOf(2, SHOTS.length)) / 2;
  // A little further than where the change begins.
  let u = stopOf(1, SHOTS.length);
  while (slideAt(u, SHOTS.length) < 1.2 && u < half + 0.2) u += 0.002;
  await stand(page, u);
  await expect.poll(() => place(page), { timeout: 6000 }).toBe(2);
  await expect(page.locator("#langs")).toHaveAttribute("data-now", "typescript");
});

test("a finger swipes from one language to the next, and back in Arabic", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "a computer has no finger");
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (from: number, to: number) => {
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y: 420 }],
      });
    await touch("touchStart", from);
    for (let i = 1; i <= 6; i++) await touch("touchMove", from + ((to - from) * i) / 6);
    await touch("touchEnd");
  };
  for (const [path, from, to] of [
    ["/", 330, 90],
    ["/ar/", 90, 330],
  ] as const) {
    await goTo(page, path);
    await open(page, 0);
    await swipe(from, to);
    await expect.poll(() => place(page), { timeout: 6000 }).toBe(1);
    await swipe(to, from);
    await expect.poll(() => place(page), { timeout: 6000 }).toBe(0);
  }
});

for (const lang of LANGS)
  test(`the words, the figures and the emblem keep apart on every screen, in ${lang.code}`, async ({
    page,
  }, info) => {
    // The scenes are drawn without a graphics card here: six browsers at once take their time.
    test.slow();
    // The tightest of each kind: a low window, a tablet, a short phone and the smallest one.
    const sizes: [number, number][] =
      info.project.name === "desktop"
        ? [
            [1366, 650],
            [1024, 768],
          ]
        : [
            [390, 664],
            [320, 560],
          ];
    await goTo(page, `/${lang.prefix}`);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const [i, { id }] of SHOTS.entries()) {
        await open(page, i);
        const all = Object.entries(await boxes(page, id));
        const where = `${id} at ${width}×${height}`;
        for (const [name, box] of all) {
          expect(box.l, `${name} of ${where}`).toBeGreaterThanOrEqual(0);
          expect(box.r, `${name} of ${where}`).toBeLessThanOrEqual(1);
          expect(box.t, `${name} of ${where}`).toBeGreaterThanOrEqual(0);
          expect(box.b, `${name} of ${where}`).toBeLessThanOrEqual(1);
          for (const [other, that] of all) {
            if (other <= name) continue;
            const apart = Math.max(that.l - box.r, box.l - that.r, that.t - box.b, box.t - that.b);
            // The rows of a Chinese font are a little taller than what is seen of them.
            expect(apart, `${name} and ${other} of ${where}`).toBeGreaterThan(-0.008);
          }
        }
      }
    }
  });

for (const [name, options] of [
  ["with less motion", { reducedMotion: "reduce" }],
  ["without scripts", { javaScriptEnabled: false }],
] as const)
  test(`${name} the four languages stand one under another, complete`, async ({
    browser,
  }, info) => {
    const size =
      info.project.name === "phone" ? { width: 412, height: 840 } : { width: 1440, height: 900 };
    const context = await browser.newContext({
      ...options,
      viewport: size,
      baseURL: info.project.use.baseURL ?? "",
    });
    const page = await context.newPage();
    await page.goto("/");
    let last = -Infinity;
    for (const { id } of SHOTS) {
      const shot = page.locator(`#langs [data-shot="${id}"]`);
      await shot.scrollIntoViewIfNeeded();
      await expect(shot.locator("h3")).toBeVisible();
      await expect(shot.locator("h3")).toHaveCSS("opacity", "1");
      await expect(shot.locator("[data-badge] img")).toBeVisible();
      const at = await shot.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + scrollY, high: r.height, left: r.left };
      });
      expect(at.top, id).toBeGreaterThan(last);
      expect(at.left, id).toBe(0);
      last = at.top + at.high - 2;
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide).toBeLessThanOrEqual(1);
    await context.close();
  });

test("Rust is named only in the journal, as history", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the same pages for both");
  for (const { prefix } of LANGS)
    for (const slug of PAGES) {
      const html = await (await page.request.get(`/${prefix}${slug}`)).text();
      const rest = html.replace(/<section[^>]*id="journal"[\s\S]*?<\/section>/, "");
      if (slug === "inside/") expect(rest.length, prefix).toBeLessThan(html.length);
      expect(rest, `/${prefix}${slug}`).not.toMatch(/\bRust\b/i);
    }
});
