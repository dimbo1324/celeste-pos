/**
 * What lies over what. Each of these once ran into something on the page: letters into their glass, a
 * line into words, a bar into a link. A test here keeps the two apart in every place it happened.
 */
import { type Locator, type Page, expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};
const toEnd = (page: Page) => page.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }));

/** The boxes of an element's words, not of the element: a heading is wider than what it says. */
const words = (what: Locator) =>
  what.evaluateAll((all) =>
    all.flatMap((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()]
        .filter((r) => r.width > 1)
        .map(({ left, right, top, bottom }) => ({ left, right, top, bottom }));
    }),
  );
const box = (what: Locator) =>
  what.evaluate((el) => {
    const { left, right, top, bottom, width } = el.getBoundingClientRect();
    return { left, right, top, bottom, width };
  });
type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
const meet = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * How well words stand out, as a person sees them: the contrast between the colour most of the picture
 * has and the one that differs from it most. `lab` is an empty page that reads the picture.
 */
async function standsOut(lab: Page, what: Locator): Promise<number> {
  const picture = (await what.screenshot()).toString("base64");
  return lab.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [image.width, image.height];
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    pen.drawImage(image, 0, 0);
    const px = pen.getImageData(0, 0, image.width, image.height).data;
    const part = (v: number) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const light: number[] = [];
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0];
      light.push(0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b));
    }
    light.sort((a, b) => a - b);
    const at = (share: number) => light[Math.floor((light.length - 1) * share)] ?? 0;
    const ground = at(0.5);
    return Math.max((at(0.995) + 0.05) / (ground + 0.05), (ground + 0.05) / (at(0.005) + 0.05));
  }, picture);
}

test.describe("on a computer", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "the computer layout"));

  for (const theme of ["light", "dark"] as const)
    test(`the names of the languages stand out on their glass, ${theme}`, async ({
      page,
      context,
    }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      const lab = await context.newPage();
      const menu = page.locator("[data-lang-menu]");
      // The night of the first screen, a dark page, the page that is not there, a blue sky, a plain page.
      for (const path of ["/", "/security/", "/no-such-page/", "/how-it-works/", "/privacy/"]) {
        await goTo(page, path);
        for (const down of [0, 900]) {
          await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), down);
          await page.waitForTimeout(350);
          await menu.locator("summary").click();
          await expect(menu.locator(".lang-list")).toBeVisible();
          for (const code of ["es-419", "ar", "hi"])
            expect(
              await standsOut(lab, menu.locator(`[data-lang-link="${code}"]`)),
              `${code} on ${path}, ${down} px down`,
            ).toBeGreaterThan(4.5);
          await menu.locator("summary").click();
          await expect(menu.locator(".lang-list")).toBeHidden();
        }
      }
    });

  test("the glass on the way to another language is night over a night, light over a day", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const glass = page.locator("[data-leave]");
    for (const [path, down, night] of [
      ["/", 0, true],
      ["/how-it-works/", 0, false],
      ["/security/", 0, true],
      ["/", 900, false],
    ] as const) {
      await goTo(page, path);
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), down);
      await page.waitForTimeout(300);
      await page.locator("[data-lang-menu] summary").click();
      await page.locator('.lang-list [data-lang-link="fr"]').click();
      await expect(glass).toBeVisible();
      const [words, sign] = night
        ? ["rgb(255, 255, 255)", "rgb(255, 200, 61)"]
        : ["rgb(18, 18, 63)", "rgb(46, 139, 255)"];
      const looks = async (where: string) => {
        await expect(glass, where).toHaveCSS("color", words);
        await expect(page.locator("[data-leave-line]"), where).toHaveCSS("stroke", sign);
      };
      await looks(`${path}, ${down} px down`);
      // The next page begins under the same glass.
      await page.waitForURL(/\/fr\//);
      await looks(`from ${path}, ${down} px down`);
      await expect(glass).toBeHidden();
    }
  });

  test("the line under the three words runs the way they are read", async ({ page }) => {
    for (const { path, rtl } of [
      { path: "/", rtl: false },
      { path: "/ar/", rtl: true },
    ]) {
      await goTo(page, path);
      const [line = [], tick = []] = await page
        .locator("[data-steps-svg] path")
        .evaluateAll((paths) =>
          (paths as SVGPathElement[]).map((path) => {
            const onScreen = path.getScreenCTM() as DOMMatrix;
            const long = path.getTotalLength();
            return Array.from({ length: 300 }, (_, i) => {
              const { x, y } = path.getPointAtLength((long * i) / 299).matrixTransform(onScreen);
              return { x, y };
            });
          }),
        );
      const [first, second, third] = await words(page.locator("[data-step] .hl > span"));
      const lowest = (points: { x: number; y: number }[]) =>
        points.reduce((low, at) => (at.y > low.y ? at : low)).x;
      if (!first || !second || !third) throw new Error("three words");
      const half = Math.abs(second.left - third.left) / 2;
      // The smile hangs under the second word, the foot of the tick under the third.
      expect(Math.abs(lowest(line) - (second.left + second.right) / 2)).toBeLessThan(half);
      const foot = lowest(rtl ? tick : line.slice(-60));
      expect(Math.abs(foot - (third.left + third.right) / 2)).toBeLessThan(half);
      // It comes in from the side the reading starts at, and never runs over its own tick.
      expect(line[0]?.x).toBeCloseTo(rtl ? 1452 : -12, 0);
      if (rtl)
        expect(Math.max(...tick.map(({ x }) => x))).toBeLessThan(
          Math.min(...line.map(({ x }) => x)),
        );
    }
  });

  test("a low window of a laptop holds the whole first screen", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const day of [false, true]) {
      if (day) await page.addInitScript(() => sessionStorage.setItem("celeste-hero", "day"));
      for (const path of ["/", "/de/", "/ar/", "/hi/"]) {
        await goTo(page, path);
        for (const [width, height] of [
          [1366, 650],
          [1536, 730],
          [1280, 720],
        ] as const) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(150);
          const where = `${path} ${width}×${height}`;
          if (day) {
            // "Paid" stands on the screen, over the line of the scroll and its mist.
            const paid = await words(page.locator("[data-paid]"));
            expect(Math.max(...paid.map((r) => r.bottom)), where).toBeLessThan(height - 36);
          } else {
            const coin = await box(page.locator("[data-coin]"));
            const text = await words(page.locator(".hero-sub"));
            expect(Math.max(...text.map((r) => r.bottom)) + 6, where).toBeLessThan(coin.top);
          }
        }
      }
    }
  });

  test("the page goes out of focus before it comes to the line of the scroll", async ({ page }) => {
    await goTo(page, "/privacy/");
    const mist = await box(page.locator(".sline-mist"));
    const line = await box(page.locator("[data-sline-rail]"));
    expect(mist.bottom).toBeCloseTo(900, 0);
    expect(mist.top).toBeLessThan(line.top - 8);
    // At the end of a page nothing is left in it.
    for (const path of ["/", "/privacy/", "/contact/", "/no-such-page/"]) {
      await goTo(page, path);
      await toEnd(page);
      const last = await words(page.locator("main :is(a, p, span, small):visible"));
      const lowest = Math.max(...last.filter((r) => r.top < 900).map((r) => r.bottom));
      expect(lowest, path).toBeLessThan(900 - 40);
    }
  });

  test("the last lines of the page keep beside the small player", async ({ page }) => {
    await page.route(/youtube|ytimg/, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<title>player</title>" }),
    );
    for (const path of ["/", "/ar/"]) {
      await goTo(page, path);
      await page.locator("#video [data-play]").click();
      await toEnd(page);
      const player = page.locator("#video .player.mini");
      await expect(player).toBeVisible();
      await page.waitForTimeout(700);
      await toEnd(page);
      const small = await box(player);
      // It hangs where a line ends: on the right, in Arabic on the left.
      expect(small.left > 720).toBe(path === "/");
      for (const at of await words(
        page.locator("#foot :is(.contacts a, .contacts small, .fine *)"),
      ))
        expect(meet(at, small), path).toBe(false);
    }
  });

  test("the contacts never leave one alone in a row", async ({ page }) => {
    await goTo(page, "/de/");
    const rows = async () => {
      const tops = await page
        .locator("#foot .contacts li")
        .evaluateAll((all) => all.map((li) => Math.round(li.getBoundingClientRect().top)));
      return [...new Set(tops)].map((top) => tops.filter((t) => t === top).length);
    };
    for (const [width, wanted] of [
      [1440, [5]],
      [1024, [5]],
      [820, [3, 2]],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      expect(await rows(), `${width} px`).toEqual(wanted);
    }
  });

  test("no language stands alone in a row of the page that is not there", async ({ page }) => {
    await goTo(page, "/no-such-page/");
    for (const [width, columns] of [
      [1440, 3],
      [820, 3],
      [390, 2],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await page.locator("[data-nf-list] > :not(:first-child)").evaluateAll((all) => {
        const list = (all[0]?.parentElement as Element).getBoundingClientRect().width;
        const seen = new Map<number, { count: number; full: boolean }>();
        for (const el of all) {
          const { top, width } = el.getBoundingClientRect();
          const row = seen.get(Math.round(top)) ?? { count: 0, full: width > list - 2 };
          seen.set(Math.round(top), { ...row, count: row.count + 1 });
        }
        return [...seen.values()];
      });
      for (const { count, full } of rows)
        expect(full ? columns : count, `${width} px`).toBe(columns);
    }
  });

  test("the smiley sees the code in the panel and keeps off it", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await goTo(page, "/de/contact/");
    await expect(page.locator(".mate-layer .say")).toHaveClass(/here/);
    const code = page.locator(".cf-side .qr svg");
    for (const above of [420, 260, 120]) {
      await code.evaluate((el, y) => scrollBy(0, el.getBoundingClientRect().top - y), above);
      await page.waitForTimeout(700);
      const at = await box(code);
      for (const part of ["[data-mate]", ".mate-layer .say"])
        expect(meet(await box(page.locator(part)), at), `${part}, ${above} px`).toBe(false);
    }
  });

  test("an address stays on one line in the panel of the form, at any width", async ({ page }) => {
    for (const path of ["/contact/", "/ar/contact/"]) {
      await goTo(page, path);
      for (const width of [1024, 1280, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const lines = await words(page.locator('.cf-side a[href^="mailto:"]'));
        expect(lines, `${path} ${width} px`).toHaveLength(2);
      }
    }
  });
});

test.describe("on a phone", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "the phone layout"));

  test("the end of a page lies over the bar of pages, the smile of the scroll under it", async ({
    page,
  }) => {
    for (const path of ["/", "/contact/", "/no-such-page/"]) {
      await goTo(page, path);
      await toEnd(page);
      const dock = page.locator("[data-dock]");
      await expect(dock).toHaveAttribute("data-shown");
      await page.waitForTimeout(900);
      const bar = await box(dock);
      const last = await words(page.locator("main a:visible"));
      expect(Math.max(...last.map((r) => r.bottom)), path).toBeLessThan(bar.top);
      for (const eye of await page.locator("[data-sline-dot]").all())
        expect((await box(eye)).top, path).toBeGreaterThanOrEqual(bar.bottom - 0.5);
    }
  });

  test("without the film no emblem lies on the words", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await goTo(page, "/");
    await page
      .locator('#langs [data-shot="go"]')
      .evaluate((el) => scrollBy(0, el.getBoundingClientRect().top));
    await page.waitForTimeout(400);
    await expect(page.locator("[data-sline-dot]").first()).toBeVisible();
    await expect(page.locator("[data-sline-grip] img")).toHaveCount(0);
  });

  test("a header that is away takes its shadow along", async ({ page }) => {
    await goTo(page, "/");
    for (const y of [500, 900, 1400]) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(80);
    }
    await expect(page.locator(".site-header")).toHaveAttribute("data-hidden");
    // The shadow reaches some 50 px below the bar.
    await expect.poll(async () => (await box(page.locator(".head-bar"))).bottom).toBeLessThan(-50);
  });
});

test("the price stays inside its coin in every language", async ({ page }) => {
  const share = async (path: string, coin: string) => {
    await goTo(page, path);
    const [price] = await words(page.locator(coin));
    return ((price?.right ?? 0) - (price?.left ?? 0)) / (await box(page.locator(coin))).width;
  };
  for (const { prefix } of LANGS)
    expect(await share(`/${prefix}security/`, "[data-gates-coin]"), prefix).toBeLessThan(0.86);
  // The longest of them, on the smaller coin of the road.
  expect(await share("/ar/how-it-works/", "[data-route-coin]")).toBeLessThan(0.86);
});

test("a link among the words is underlined", async ({ page }) => {
  await goTo(page, "/");
  for (const link of [".steps-link", ".to-journal"])
    await expect(page.locator(link)).toHaveCSS("text-decoration-line", "underline");
});

test("the page that is not there names the language it speaks", async ({ page }) => {
  await goTo(page, "/ru/no-such-page/");
  await expect(page.locator("[data-lang-menu] summary")).toHaveText("RU");
  const marked = page.locator('[data-lang-link][aria-current="true"]');
  expect(await marked.evaluateAll((all) => all.map((a) => a.getAttribute("lang")))).toEqual([
    "ru",
    "ru",
  ]);
});
