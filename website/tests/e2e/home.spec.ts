import { type Page, expect } from "@playwright/test";
import { ready, test } from "./helpers";

const COIN = "section[data-hero] [data-coin]";

/** Where the middle of the coin is, and how large it is. */
const coinAt = (page: Page) =>
  page.locator(COIN).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  });

/** Waits until the coin lies still, and tells where. */
async function rests(page: Page) {
  let last = await coinAt(page);
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(260);
        const now = await coinAt(page);
        const way = Math.hypot(now.x - last.x, now.y - last.y);
        last = now;
        return way;
      },
      { timeout: 15_000 },
    )
    .toBeLessThan(0.3);
  return last;
}

/** Takes the coin in the hand and carries it to a place, as fast as a hand does: a step for every frame. */
async function carry(page: Page, x: number, y: number, steps = 14) {
  const from = await coinAt(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
    await page.waitForTimeout(14);
  }
}

/**
 * Throws the coin as a quick hand does. When each move was made is told along with it: a computer that is
 * busy with something else does not turn a throw into a hand that hesitates.
 */
async function fling(page: Page, x: number, y: number) {
  const from = await coinAt(page);
  const cdp = await page.context().newCDPSession(page);
  const begun = Date.now() / 1000;
  const mouse = (type: "mouseMoved" | "mousePressed" | "mouseReleased", k: number, ms: number) =>
    cdp.send("Input.dispatchMouseEvent", {
      type,
      x: from.x + (x - from.x) * k,
      y: from.y + (y - from.y) * k,
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      clickCount: 1,
      timestamp: begun + ms / 1000,
    });
  await mouse("mousePressed", 0, 0);
  for (let i = 1; i <= 5; i++) await mouse("mouseMoved", i / 5, i * 16);
  await mouse("mouseReleased", 1, 96);
  await cdp.detach();
}

/** Which way the coin goes until it is down again, px to the right. */
async function flies(page: Page, throws: () => Promise<void>) {
  const from = await coinAt(page);
  const way = page.locator(COIN).evaluate(
    (el, x) =>
      new Promise<number>((done) => {
        let far = 0;
        const begun = performance.now();
        const look = () => {
          const r = el.getBoundingClientRect();
          const now = r.left + r.width / 2 - x;
          if (Math.abs(now) > Math.abs(far)) far = now;
          if (performance.now() - begun > 900) done(far);
          else requestAnimationFrame(look);
        };
        look();
      }),
    from.x,
  );
  await throws();
  return way;
}

/** How far the lowest point of the coin is from that of the line, px; the coin lies on it at zero. */
const gap = (page: Page) =>
  page.evaluate(() => {
    const bottom = (s: string) => document.querySelector(s)?.getBoundingClientRect().bottom ?? NaN;
    return Math.abs(
      bottom("section[data-hero] [data-coin]") - bottom("section[data-hero] [data-line]"),
    );
  });

test("the hero pays with a smile when the line is pulled", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const handle = page.locator("[data-handle]");
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  if (!box) throw new Error("no handle");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 220, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 6000 });
});

test("whoever pulls the line while the coin still falls gets the sun on the line", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const watch = new MutationObserver(() => {
      const handle = document.querySelector<HTMLElement>("section[data-hero].live [data-handle]");
      if (!handle) return;
      watch.disconnect();
      setTimeout(() => handle.click(), 80);
    });
    watch.observe(document, { subtree: true, childList: true, attributeFilter: ["class"] });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await expect.poll(() => gap(page), { timeout: 15_000 }).toBeLessThan(12);
});

test("the line throws the coin: it flies up, comes back and lies in the smile", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  const coin = page.locator("section[data-hero] [data-coin]");
  const handle = page.locator("[data-handle]");
  await expect(handle).toBeVisible();
  await expect.poll(() => gap(page)).toBeLessThan(24);
  const rest = await coin.boundingBox();
  const box = await handle.boundingBox();
  if (!rest || !box) throw new Error("no coin or no handle");
  await page.evaluate(() => {
    const seen = window as unknown as { highest: number };
    const el = document.querySelector("section[data-hero] [data-coin]") as Element;
    seen.highest = Infinity;
    const look = () => {
      seen.highest = Math.min(seen.highest, el.getBoundingClientRect().top + scrollY);
      requestAnimationFrame(look);
    };
    look();
  });
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 160, { steps: 12 });
  // The coin goes down with the line it lies on.
  await expect.poll(async () => (await coin.boundingBox())?.y ?? 0).toBeGreaterThan(rest.y + 20);
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 6000 });
  await expect.poll(() => gap(page), { timeout: 15_000 }).toBeLessThan(12);
  const top = await page.evaluate(() => (window as unknown as { highest: number }).highest);
  // Higher than the coin is wide, and never out of the screen.
  expect(rest.y - top).toBeGreaterThan(rest.height);
  expect(top).toBeGreaterThan(0);
});

test("the coin has no place of its own: a pull on the left sends it right, one on the right sends it left", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  const wide = page.viewportSize()?.width ?? 0;
  for (const side of [0.24, 0.76]) {
    await page.reload();
    await ready(page);
    const { y } = await rests(page);
    // It is laid down where the line will be pulled, and stays there.
    await carry(page, wide * side, y - 12);
    await page.waitForTimeout(250);
    await page.mouse.up();
    const lies = await rests(page);
    expect(Math.abs(lies.x - wide * side)).toBeLessThan(wide * 0.12);
    // By the coin itself: the line goes down with it.
    await page.mouse.move(lies.x, lies.y);
    await page.mouse.down();
    await page.mouse.move(lies.x, lies.y + 150, { steps: 12 });
    await page.waitForTimeout(200);
    const way = await flies(page, () => page.mouse.up());
    expect(way * Math.sign(0.5 - side), `${side}`).toBeGreaterThan(30);
    await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
    await page.evaluate(() => sessionStorage.clear());
  }
});

test("the coin can be thrown: it flies on the way of the hand, stays on the screen, and so does the night", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  const from = await rests(page);
  const wide = page.viewportSize()?.width ?? 0;
  // How far it gets, from the moment before the throw.
  await page.locator(COIN).evaluate((el) => {
    const seen = window as unknown as { reach: [number, number] };
    const look = () => {
      const box = el.getBoundingClientRect();
      const x = box.left + box.width / 2;
      seen.reach = [Math.min(seen.reach[0], x), Math.max(seen.reach[1], x)];
      requestAnimationFrame(look);
    };
    seen.reach = [Infinity, -Infinity];
    look();
  });
  // Away from the nearer wall, low over the line. How it comes back from a wall is a matter of
  // src/lib/sling.ts and tested there.
  const side = from.x < wide / 2 ? 1 : -1;
  const goes = from.x + side * wide * 0.32;
  await fling(page, goes, from.y - from.r);
  await rests(page);
  const [least, most] = await page.evaluate(
    () => (window as unknown as { reach: [number, number] }).reach,
  );
  expect(side > 0 ? most - goes : goes - least).toBeGreaterThan(40);
  expect(least).toBeGreaterThan(from.r - 2);
  expect(most).toBeLessThan(wide - from.r + 2);
  expect(await page.locator("html").getAttribute("data-hero")).toBeNull();
});

test("a coin that falls from high presses the line into a smile", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const { x } = await rests(page);
  await carry(page, x, 60, 20);
  await page.waitForTimeout(300);
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await expect.poll(() => gap(page), { timeout: 15_000 }).toBeLessThan(12);
});

test("a tap tosses the coin, it lands with the price up, and the words it met are in their places", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  const rest = await rests(page);
  await page.mouse.click(rest.x, rest.y);
  await expect.poll(async () => (await coinAt(page)).y).toBeLessThan(rest.y - rest.r);
  // Once more, in the air.
  const air = await coinAt(page);
  await page.mouse.click(air.x, air.y);
  await rests(page);
  const turned = await page.locator("[data-coin-body]").evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { towards: m.m33, upright: m.m11 };
  });
  expect(turned.towards).toBeGreaterThan(0.99);
  expect(turned.upright).toBeGreaterThan(0.97);
  expect(await page.locator("html").getAttribute("data-hero")).toBeNull();
  const words = page.locator(".hero-title .word");
  expect(await words.count()).toBeGreaterThan(2);
  await expect
    .poll(() =>
      words.evaluateAll((all) => all.filter((el) => (el as HTMLElement).style.transform).length),
    )
    .toBe(0);
  await expect(page.locator("h1")).toHaveText(
    /No\u00a0card\. No\u00a0phone\.\s*Just a\u00a0smile\./,
  );
});

test("a pull that is too short says no, and what to do", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await rests(page);
  const box = await page.locator("[data-handle]").boundingBox();
  if (!box) throw new Error("no handle");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await expect(page.locator('[data-hint] [data-say="harder"]')).not.toHaveClass(/on/);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 13, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('[data-hint] [data-say="harder"]')).toHaveClass(/on/);
  expect(await page.locator("html").getAttribute("data-hero")).toBeNull();
});

test("the keyboard tosses the coin, pays with a smile and brings the night back", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "a phone has no keyboard");
  await page.goto("/");
  await ready(page);
  const rest = await rests(page);
  const coin = page.locator(COIN);
  await expect(coin).toHaveAccessibleName("Toss the coin");
  await coin.focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await coinAt(page)).y).toBeLessThan(rest.y - rest.r);
  await rests(page);
  await page.locator("[data-handle]").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await expect(coin).toBeFocused();
  await expect(coin).toHaveAccessibleName(/night/);
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).not.toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await expect(page.locator("[data-handle]")).toBeFocused({ timeout: 8000 });
});
