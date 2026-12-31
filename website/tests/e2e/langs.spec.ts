/** What the project is written in: four scenes on a black ground, and the ways of the camera between them. */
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
      does: box(".does"),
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
  test(`the words, the lines and the emblem keep apart on every screen, in ${lang.code}`, async ({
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

test("the light that runs over a title cuts no letter off, in any language", async ({ page }) => {
  for (const { prefix } of LANGS) {
    await goTo(page, `/${prefix}`);
    const cut = await page.locator("#langs h3").evaluateAll((titles) =>
      (titles as HTMLElement[]).map((title) => {
        // A sign without height stands on the line of the first row.
        const sign = document.createElement("i");
        sign.style.cssText = "display:inline-block;width:0;height:0";
        title.prepend(sign);
        const line = sign.offsetTop - title.offsetTop;
        sign.remove();
        const { fontWeight, fontSize, fontFamily } = getComputedStyle(title);
        const pen = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
        pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
        return pen.measureText(title.textContent ?? "").actualBoundingBoxAscent - line;
      }),
    );
    expect(cut, prefix).toHaveLength(4);
    expect(Math.max(...cut), prefix).toBeLessThanOrEqual(0.5);
  }
});

/** Holds the page as a finger does: nothing goes on by itself until it is let go. */
const hold = (page: Page) =>
  page.locator("[data-pin]").evaluate((pin) => {
    const finger = new Touch({ identifier: 1, target: pin, clientX: 9, clientY: 9 });
    pin.dispatchEvent(new TouchEvent("touchstart", { touches: [finger] }));
  });

/** Scrolls to a place between the scenes: 1.5 is half way from the second to the third. */
async function between(page: Page, goal: number) {
  let u = 0;
  while (u < 1 && slideAt(u, SHOTS.length) < goal) u += 0.0005;
  await stand(page, u);
  await expect.poll(() => place(page)).toBeCloseTo(goal, 1);
  await page.waitForTimeout(700);
}

/** How large a part of a scene is on the screen, and how much of its editor is to be seen. */
const looks = (page: Page, id: string, sel: string) =>
  page.locator(`#langs [data-shot="${id}"]`).evaluate((el, part) => {
    const box = el.querySelector(part)?.getBoundingClientRect();
    const rig = el.querySelector("[data-rig]") as HTMLElement;
    return { wide: (box?.width ?? 0) / innerWidth, seen: Number(getComputedStyle(rig).opacity) };
  }, sel);

test("the camera goes to every language in another way, and back again the same", async ({
  page,
}) => {
  test.slow();
  await goTo(page, "/");
  for (const i of [0, 1, 2, 3]) await open(page, i);
  await hold(page);
  const fly = page.locator("[data-fly]");
  /** Whether anything is drawn on the canvas in front of the editors. */
  const drawn = () =>
    fly.evaluate((el: HTMLCanvasElement) => {
      const { data } = (el.getContext("2d") as CanvasRenderingContext2D).getImageData(
        0,
        0,
        el.width,
        el.height,
      );
      let lit = 0;
      for (let i = 3; i < data.length; i += 4 * 97) if ((data[i] ?? 0) > 8) lit++;
      return lit;
    });
  // Into Kotlin the lines of the code come loose and fly past.
  const loose = () =>
    page
      .locator('#langs [data-shot="go"] [data-row]')
      .evaluateAll((all) => all.filter((el) => (el as HTMLElement).style.transform).length);
  await between(page, 0.35);
  expect(await loose()).toBeGreaterThan(9);
  await expect(fly).toBeVisible();
  expect(await drawn()).toBeGreaterThan(20);
  await between(page, 0);
  await expect.poll(loose).toBe(0);
  await expect(fly).toBeHidden();
  // Into TypeScript it dives through the screen of the terminal.
  await between(page, 1);
  const before = (await looks(page, "kotlin", "[data-till]")).wide;
  await between(page, 1.45);
  expect((await looks(page, "kotlin", "[data-till]")).wide).toBeGreaterThan(before * 2);
  expect(await drawn()).toBeGreaterThan(20);
  await between(page, 1.6);
  expect((await looks(page, "kotlin", "[data-till]")).seen).toBe(0);
  expect((await looks(page, "typescript", "[data-win]")).seen).toBeGreaterThan(0.5);
  // Into Python the window itself comes apart: half way there are only its pieces.
  await between(page, 2.5);
  expect((await looks(page, "typescript", "[data-win]")).seen).toBe(0);
  expect((await looks(page, "python", "[data-win]")).seen).toBe(0);
  expect(await drawn()).toBeGreaterThan(20);
  await between(page, 2);
  expect((await looks(page, "typescript", "[data-win]")).seen).toBe(1);
  await expect(fly).toBeHidden();
});

test("every scene does what its code says", async ({ page }) => {
  test.slow();
  await goTo(page, "/");
  const shot = (id: string) => page.locator(`#langs [data-shot="${id}"]`);
  await open(page, 0);
  // Three checks side by side, and then the bank.
  await expect(shot("go").locator(".row.passed:visible")).toHaveCount(4, { timeout: 20_000 });
  await open(page, 1);
  await expect(shot("kotlin").locator('.row.runs:visible[data-part="look"]')).toHaveCount(1, {
    timeout: 20_000,
  });
  await open(page, 2);
  await expect(shot("typescript")).toHaveClass(/wrong/, { timeout: 20_000 });
  const answer = shot("typescript").locator("[data-answer]:visible");
  await expect(answer).toHaveText('"maybe"');
  await expect(shot("typescript").locator("[data-hint]")).toContainText("is not assignable");
  await expect(shot("typescript")).not.toHaveClass(/wrong/, { timeout: 20_000 });
  await expect(answer).toHaveText('"yes"');
  await open(page, 3);
  await expect(shot("python").locator("[data-file].sure")).toHaveCount(4, { timeout: 25_000 });
  // The sums have come to rest: they are what they were in the page.
  const drawnSums = [
    ...(await (await page.request.get("/")).text()).matchAll(/data-sum[^>]*>([^<]+)/g),
  ];
  expect(await shot("python").locator("[data-sum]").allTextContents()).toEqual(
    drawnSums.map((m) => m[1]),
  );
});

test("one swipe is one language, however hard it is", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "a computer has no finger");
  test.slow();
  await goTo(page, "/");
  await open(page, 0);
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (way: number, steps: number) => {
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y = 0) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: 200, y }],
      });
    const from = way < 0 ? 620 : 200;
    await touch("touchStart", from);
    for (let i = 1; i <= steps; i++) {
      await touch("touchMove", from + (way * i) / steps);
      await page.waitForTimeout(12);
    }
    await touch("touchEnd");
  };
  for (const [way, steps, to] of [
    [-400, 14, 1],
    [-420, 6, 2],
    [-400, 9, 3],
    [380, 6, 2],
  ] as const) {
    await swipe(way, steps);
    await expect.poll(() => place(page), { timeout: 8000 }).toBe(to);
    await expect(page.locator("#langs")).toHaveAttribute("data-now", SHOTS[to]?.id ?? "");
    await page.waitForTimeout(300);
  }
});

test("nothing says that the code was written for the page, and nothing counts it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "the same pages for both");
  for (const { prefix } of LANGS)
    for (const slug of PAGES) {
      const html = await (await page.request.get(`/${prefix}${slug}`)).text();
      const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ");
      expect(text, `/${prefix}${slug}`).not.toMatch(
        /lines of code|строк кода|líneas de código|linhas de código|lignes de code|Zeilen Code|行代码|行のコード|سطر من الكود|कोड की (लाइन|पंक्ति)/i,
      );
      expect(text, `/${prefix}${slug}`).not.toMatch(
        /written for this page|для этой страницы|para esta página|pour cette page|für diese Seite|为本页|このページ用|لهذه الصفحة|इस पेज के लिए/i,
      );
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
