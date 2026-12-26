/** What a phone has of its own: scenes made for one hand and a narrow screen, not small copies. */
import { type Page, expect } from "@playwright/test";
import { LANGS, answer, ready, test } from "./helpers";

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};
/** The page at a place, as after a swipe: there at once, and its scenes told. */
const swipe = (page: Page, y: number) =>
  page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
const topOf = (page: Page, sel: string) =>
  page.locator(sel).evaluate((el) => el.getBoundingClientRect().top + scrollY);

test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "the phone layout"));

for (const [width, height] of [
  [412, 785],
  [390, 664],
  [360, 640],
] as const)
  test(`${width}×${height}: after the smile the first screen offers the visitor's own`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await goTo(page, "/");
    const own = page.locator("[data-hero-own]");
    await expect(own).toBeHidden();
    await page.locator("[data-handle]").tap();
    await expect(own).toBeVisible({ timeout: 8000 });
    // The page leads there on a low screen; the button stands under the words, off the line below.
    await expect(own).toBeInViewport({ ratio: 1 });
    const gap = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() as DOMRect;
      return box("[data-hero-own]").top - box("[data-paid]").bottom;
    });
    expect(gap).toBeGreaterThan(4);
    await own.tap();
    await expect(page.locator("dialog[data-tmode]")).toBeVisible({ timeout: 8000 });
  });

test("three words take turns over one line that bends from a look to a tick", async ({ page }) => {
  await goTo(page, "/");
  const steps = page.locator("[data-step]");
  const walk = await page.locator("[data-walk]").evaluate((el) => {
    const stand = el.querySelector<HTMLElement>("[data-walk-stand]") as HTMLElement;
    return {
      top: el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stand).top),
      way: (el as HTMLElement).offsetHeight - stand.offsetHeight,
    };
  });
  const shapes = new Set<string>();
  for (const [i, k] of [0, 0.5, 1, 0.5, 0].entries()) {
    await swipe(page, walk.top + walk.way * k);
    const now = [0, 1, 2, 1, 0][i] as number;
    await expect(steps.nth(now)).toHaveClass(/\bon\b/);
    await expect(page.locator("[data-step].on")).toHaveCount(1);
    await expect(steps.nth(now).locator("p")).toHaveCSS("opacity", "1");
    await expect(steps.nth((now + 1) % 3).locator("p")).toHaveCSS("opacity", "0");
    // The same place on the screen for every word.
    expect(await steps.nth(now).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(
      0,
    );
    await page.waitForTimeout(900);
    shapes.add((await page.locator("[data-wire] path").getAttribute("d")) ?? "");
  }
  expect(shapes.size).toBe(3);
});

for (const lang of LANGS)
  test(`the words of the home page keep their places, in ${lang.code}`, async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 785 });
    await goTo(page, `/${lang.prefix}`);
    // The words of a card end where its picture begins.
    const over = await page.locator("a.card").evaluateAll((cards) =>
      cards.map((card) => {
        const text = card.querySelector(".card-text")?.getBoundingClientRect() as DOMRect;
        const scene = card.querySelector(".scene")?.getBoundingClientRect() as DOMRect;
        return text.bottom - scene.top;
      }),
    );
    expect(over).toHaveLength(3);
    for (const px of over) expect(px).toBeLessThanOrEqual(1);

    // The cards lie down one on another, as far as the last one comes to rest, every title in sight.
    const list = page.locator("[data-stack]");
    await expect(list).toHaveClass(/piles/);
    const y = await list.evaluate((el) => {
      const last = el.lastElementChild as HTMLElement;
      const flow = [...el.children].slice(0, -1) as HTMLElement[];
      const gap = parseFloat(getComputedStyle(el).rowGap);
      const own = flow.reduce((sum, li) => sum + li.offsetHeight + gap, 0);
      return el.getBoundingClientRect().top + scrollY + own - parseFloat(last.style.top);
    });
    await swipe(page, Math.round(y));
    await page.waitForTimeout(150);
    const titles = await page.locator("[data-card-title]").evaluateAll((all) =>
      all.map((el) => {
        const r = el.getBoundingClientRect();
        const at = document.elementFromPoint(r.left + 20, r.top + r.height / 2);
        return { seen: el.closest("a")?.contains(at) ?? false, top: r.top, bottom: r.bottom };
      }),
    );
    for (const title of titles) {
      expect(title.seen).toBe(true);
      expect(title.top).toBeGreaterThan(0);
      expect(title.bottom).toBeLessThan(785);
    }

    // No line of the big sentence about the status holds a single sign, such as its full stop.
    for (const width of [320, 360, 390, 412, 430]) {
      await page.setViewportSize({ width, height: 785 });
      const alone = await page.locator(".statement").evaluate((el) => {
        const range = document.createRange();
        const rows = new Map<number, string>();
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode())
          [...(node.textContent ?? "")].forEach((char, i) => {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const r = range.getBoundingClientRect();
            const row = Math.round((r.top + r.height / 2) / 20);
            if (char.trim()) rows.set(row, (rows.get(row) ?? "") + char);
          });
        return [...rows.values()].some((row) => row.length < 2);
      });
      expect(alone, `${width}px`).toBe(false);
    }
  });

for (const lang of LANGS)
  test(`the first screen of a small phone holds all of its scene, in ${lang.code}`, async ({
    page,
  }) => {
    await page.addInitScript(() => sessionStorage.setItem("celeste-hero", "day"));
    for (const [width, height] of [
      [360, 650],
      [320, 560],
    ] as const) {
      await page.setViewportSize({ width, height });
      await goTo(page, `/${lang.prefix}`);
      const size = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() as DOMRect;
        const title = document.querySelector("h1") as HTMLElement;
        const row = parseFloat(getComputedStyle(title).lineHeight);
        return {
          button: box("[data-hero-own]").bottom,
          rows: Math.round(title.offsetHeight / row),
          header: box(".head-row .brand").bottom - box("h1").top,
        };
      });
      expect(size.button, `${width}×${height}`).toBeLessThanOrEqual(height);
      expect(size.rows, `${width}×${height}`).toBe(3);
      expect(size.header).toBeLessThanOrEqual(0);
    }
  });

test("the notes on one line move under a finger, and the next one looks in", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 650 });
  for (const path of ["/", "/ar/"]) {
    await goTo(page, path);
    const rows = await page.locator(".notes").all();
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      await row.scrollIntoViewIfNeeded();
      const seen = await row.evaluate((el) => {
        const notes = [...el.children].map((li) => li.getBoundingClientRect());
        const inside = (r: DOMRect | undefined) =>
          r ? Math.min(r.right, innerWidth) - Math.max(r.left, 0) : 0;
        const before = { first: inside(notes[0]) / (notes[0]?.width ?? 1), next: inside(notes[1]) };
        el.scrollTo({ left: el.scrollWidth * (getComputedStyle(el).direction === "rtl" ? -1 : 1) });
        const last = el.lastElementChild?.getBoundingClientRect();
        return { ...before, last: inside(last) / (last?.width ?? 1) };
      });
      expect(seen.first).toBe(1);
      expect(seen.next).toBeGreaterThan(30);
      expect(seen.last).toBeGreaterThan(0.98);
    }
  }
});

test("the menu leaves while the page is read on and comes back with a move up", async ({
  page,
}) => {
  await goTo(page, "/inside/");
  const header = page.locator("[data-header]");
  const bottom = () => header.evaluate((el) => el.getBoundingClientRect().bottom);
  expect(await bottom()).toBeGreaterThan(60);
  for (const y of [300, 600, 900]) await swipe(page, y);
  await expect.poll(bottom).toBeLessThanOrEqual(0);
  // The tremble of a resting finger is no move.
  await swipe(page, 895);
  await page.waitForTimeout(600);
  expect(await bottom()).toBeLessThanOrEqual(0);
  await swipe(page, 840);
  await expect.poll(bottom).toBeGreaterThan(60);
  await swipe(page, 0);
  await expect.poll(bottom).toBeGreaterThan(60);
  // Whoever goes through the page with a keyboard sees where it is, and the menu waits for it.
  for (const y of [300, 600, 900]) await swipe(page, y);
  await expect.poll(bottom).toBeLessThanOrEqual(0);
  await page.keyboard.press("Tab");
  await header.locator(".head-row .brand").focus();
  await expect.poll(bottom).toBeGreaterThan(60);
  for (const y of [1100, 1300, 1500]) await swipe(page, y);
  await page.waitForTimeout(600);
  expect(await bottom()).toBeGreaterThan(60);
});

test("the pages lie at the thumb: with a move up and at the end, never over what is read", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 650 });
  await goTo(page, "/ru/");
  const dock = page.locator("[data-dock]");
  const shows = () =>
    dock.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return getComputedStyle(el).visibility === "visible" && r.bottom <= innerHeight;
    });
  await expect(dock.locator("a")).toHaveCount(5);
  await expect(dock.locator('a[aria-current="page"]')).toHaveCount(1);
  // The first screen is a scene of its own.
  expect(await shows()).toBe(false);
  for (const y of [500, 900, 1300]) await swipe(page, y);
  await page.waitForTimeout(500);
  expect(await shows()).toBe(false);
  await swipe(page, 1220);
  await expect.poll(shows).toBe(true);
  // The languages have the screen to themselves.
  await swipe(page, (await topOf(page, "#langs")) + 1200);
  await page.waitForTimeout(500);
  await swipe(page, (await topOf(page, "#langs")) + 1000);
  await page.waitForTimeout(600);
  expect(await shows()).toBe(false);
  // At the end of the page it stands ready, under the last line.
  await swipe(page, 99_999);
  await expect.poll(shows).toBe(true);
  await swipe(page, 99_999);
  const room = await page.evaluate(() => {
    const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() as DOMRect;
    return box("[data-dock]").top - box(".fine").bottom;
  });
  expect(room).toBeGreaterThanOrEqual(0);
  // One tap, and another page is there.
  await dock.locator("a").nth(2).tap();
  await expect(page).toHaveURL(/\/ru\/security\/$/);
  expect(await shows()).toBe(false);
  await swipe(page, 99_999);
  await expect.poll(shows).toBe(true);
  // A scene with buttons of its own at the bottom keeps them to itself: the gates, the drawn terminal.
  const inside = async (sel: string) => {
    const top = await topOf(page, sel);
    await swipe(page, top + 420);
    await swipe(page, top + 300);
    await page.waitForTimeout(500);
    return shows();
  };
  expect(await inside("#try")).toBe(false);
  await goTo(page, "/ru/how-it-works/");
  expect(await inside("[data-no-dock]")).toBe(false);
  expect(await inside("#asks")).toBe(true);
  // The last one opens the form right here.
  await dock.locator("a").last().tap();
  await expect(page.locator("[data-sheet]")).toBeVisible();
});

for (const lang of LANGS)
  test(`the words of that bar have their places on the smallest phone, in ${lang.code}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 560 });
    await goTo(page, `/${lang.prefix}inside/`);
    const over = await page.locator("[data-dock] a").evaluateAll((all) =>
      all.map((a) => {
        const range = document.createRange();
        range.selectNodeContents(a);
        const word = range.getBoundingClientRect();
        const own = a.getBoundingClientRect();
        return Math.max(own.left - word.left, word.right - own.right);
      }),
    );
    expect(over).toHaveLength(5);
    for (const px of over) expect(px).toBeLessThanOrEqual(1);
  });

test("of the three steps one word is to be seen at a time, and all of them get their turn", async ({
  page,
}) => {
  for (const [path, width, height] of [
    ["/ru/", 360, 650],
    ["/ar/", 390, 780],
    ["/ru/", 844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    await goTo(page, path);
    const turns = new Set<string>();
    const [from, to] = await page.locator("[data-walk]").evaluate((walk) => {
      const r = walk.getBoundingClientRect();
      const stand = walk.querySelector("[data-walk-stand]") as HTMLElement;
      const top = r.top + scrollY - (innerHeight - stand.offsetHeight) / 2;
      return [top, top + r.height - stand.offsetHeight] as const;
    });
    for (const k of [0, 0.5, 1]) {
      await swipe(page, from + (to - from) * k);
      await page.waitForTimeout(1300);
      const seen = await page.locator("[data-step] .hl > span").evaluateAll((all) =>
        all
          .filter((word) => {
            const r = word.getBoundingClientRect();
            // What is clipped away is not found at its place.
            const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
            return document.elementsFromPoint(x, y).some((el) => word.contains(el));
          })
          .map((word) => word.textContent?.trim() ?? ""),
      );
      expect(seen, `${path} ${width}px, ${k} of the way`).toHaveLength(1);
      turns.add(seen[0] ?? "");
    }
    expect(turns.size, `${path} ${width}px`).toBe(3);
  }
});

test("the line of the scroll lies at the very edge", async ({ page }) => {
  await goTo(page, "/ru/");
  await swipe(page, 2000);
  await page.waitForTimeout(700);
  const line = await page
    .locator("[data-sline-done]")
    .last()
    .evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
  expect(line).toBeGreaterThanOrEqual(-1);
  expect(line).toBeLessThan(8);
});

test("the gates come one at a time: the coin really runs, and all of it is on one screen", async ({
  page,
}) => {
  // The smallest screen first: there the two lower buttons were under its edge.
  await page.setViewportSize({ width: 320, height: 560 });
  await goTo(page, "/ru/security/");
  for (const label of await page.locator("label:has([data-try])").all())
    await expect(label).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 360, height: 640 });
  await goTo(page, "/security/");
  const coinX = () =>
    page.locator("[data-gates-coin]").evaluate((el) => {
      const track = el.closest("[data-gates-track]")?.getBoundingClientRect() as DOMRect;
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2 - track.left;
    });
  const start = await page.locator("[data-gates-start]").evaluate((el) => {
    const track = el.closest("[data-gates-track]")?.getBoundingClientRect() as DOMRect;
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2 - track.left;
  });
  // The last try and the last gate: both were under the edge of the screen once.
  await page.locator('label:has([data-try="3"])').tap();
  const gate = page.locator('[data-gate="3"]');
  await expect(gate).toHaveClass(/is-stop/, { timeout: 8000 });
  await page.waitForTimeout(700);
  expect((await coinX()) - start).toBeGreaterThan(360 * 2);
  await expect(gate.locator(".disc")).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-verdict="3"]')).toBeInViewport({ ratio: 1 });
  for (const label of await page.locator("label:has([data-try])").all())
    await expect(label).toBeInViewport({ ratio: 0.9 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // A real customer: the line smiles from one side of the screen to the other.
  await page.locator('label:has([data-try="0"])').tap();
  await expect(page.locator("[data-gates-bank]")).toHaveClass(/is-pass/, { timeout: 9000 });
  await page.waitForTimeout(1300);
  const smile = await page.locator("[data-gates-line]").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: innerWidth - r.right, deep: r.height };
  });
  expect(smile.left).toBeLessThanOrEqual(0);
  expect(smile.right).toBeLessThanOrEqual(0);
  expect(smile.deep).toBeGreaterThan(30);
});

test("a face turns into numbers and the numbers into an ID as the page goes by", async ({
  page,
}) => {
  await goTo(page, "/security/");
  const morph = page.locator("[data-morph]");
  const top = await topOf(page, "[data-morph]");
  const height = page.viewportSize()?.height ?? 800;
  const part = (name: string) =>
    morph.evaluate((el, n) => Number(getComputedStyle(el).getPropertyValue(n)), name);
  const lines = page.locator("[data-morph-line]");
  for (const [k, a, b, line] of [
    [0.78, 0, 0, 0],
    [0.42, 1, 0, 1],
    [0.08, 1, 1, 2],
  ] as const) {
    await swipe(page, top - height * k);
    await expect.poll(() => part("--a")).toBeCloseTo(a, 1);
    await expect.poll(() => part("--b")).toBeCloseTo(b, 1);
    await expect(lines.nth(line)).toHaveClass(/now/);
  }
  // On its way the snapshot flies apart, but never over the heading.
  await page.setViewportSize({ width: 360, height: 650 });
  for (let k = 0.7; k > 0.35; k -= 0.05) {
    await swipe(page, (await topOf(page, "[data-morph]")) - 650 * k);
    await page.waitForTimeout(60);
    const gap = await page.evaluate(() => {
      const cells = [...document.querySelectorAll("[data-morph] .cell")];
      const title = document.querySelector("#face-title")?.getBoundingClientRect().bottom ?? 0;
      return Math.min(...cells.map((el) => el.getBoundingClientRect().top)) - title;
    });
    expect(gap).toBeGreaterThan(0);
  }
  // The three pictures of the wide layout do not stand under it as well.
  await expect(page.locator(".flow .tile")).toBeHidden();
});

test("the coin rolls down the route, and each stop lights up when it comes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await goTo(page, "/how-it-works/");
  const stops = page.locator("[data-stop]");
  const lit = () => page.locator("[data-stop].on").count();
  await expect(page.locator("[data-route-coin]")).toBeVisible();
  expect(await lit()).toBeLessThan(3);
  const before = await lit();
  await swipe(page, 260);
  await expect.poll(lit).toBeGreaterThan(before);
  await swipe(page, 900);
  await expect.poll(lit).toBe(4);
  await expect(stops.last().locator(".dot")).toHaveCSS("background-color", "rgb(255, 200, 61)");
  await swipe(page, 0);
  await expect.poll(lit).toBe(before);
});

test("the drawn terminal stands right under its heading, with only the step that is due", async ({
  page,
}) => {
  await goTo(page, "/how-it-works/");
  const way = await page.evaluate(() => {
    const box = (s: string) => document.querySelector(s)?.getBoundingClientRect() as DOMRect;
    return box(".demo [data-device]").top - box("#demo-title").bottom;
  });
  expect(way).toBeLessThan(260);
  const shown = () =>
    page
      .locator(".demo-steps li")
      .evaluateAll((all) => all.map((li) => Number(getComputedStyle(li).opacity)));
  await expect.poll(shown).toEqual([1, 0, 0, 0]);
  await page.locator("[data-demo] [data-charge]").tap();
  await expect.poll(shown).toEqual([0, 1, 0, 0]);
  await answer(page, page.locator('[data-demo-dock] [data-demo-smile="yes"]'));
  await expect(page.locator("[data-demo]")).toHaveAttribute("data-state", "paid");
  // The receipt comes out where the words were, and they are gone from there.
  await expect.poll(shown).toEqual([0, 0, 0, 0]);
});
