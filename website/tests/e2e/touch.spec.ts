/** What a phone gives the hand and the eye besides the page: a tap, a tilt, the colour of its bar. */
import { type Page, expect } from "@playwright/test";
import { answer, ready, test } from "./helpers";

type Felt = { felt: number[][] };

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "only a phone has them");
  await page.setViewportSize({ width: 360, height: 650 });
  await page.addInitScript(() => {
    const felt: number[][] = [];
    (window as unknown as Felt).felt = felt;
    Object.defineProperty(navigator, "vibrate", { value: (p: number[]) => felt.push(p) > 0 });
  });
});

const goTo = async (page: Page, path: string) => {
  await page.goto(path);
  await ready(page);
};
const felt = (page: Page) => page.evaluate(() => (window as unknown as Felt).felt);
const YES = [24];
const NO = [16, 70, 16];
const TICK = [10];

test("the line of the first screen is felt: two taps for no, one for yes", async ({ page }) => {
  await goTo(page, "/");
  const box = await page.locator("[data-handle]").boundingBox();
  if (!box) throw new Error("no handle");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 12, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => felt(page)).toEqual([NO]);
  await page.waitForTimeout(1500);
  await page.locator("[data-handle]").tap();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  expect(await felt(page)).toEqual([NO, YES]);
});

test("each gate is felt, and what it says; the page alone never taps", async ({ page }) => {
  await goTo(page, "/security/");
  await page.waitForTimeout(3000);
  expect(await felt(page)).toEqual([]);
  await page.locator('label:has([data-try="2"])').tap();
  await expect.poll(() => felt(page), { timeout: 8000 }).toEqual([TICK, TICK, NO]);
  await page.locator('label:has([data-try="0"])').tap();
  await expect
    .poll(() => felt(page), { timeout: 9000 })
    .toEqual([TICK, TICK, NO, TICK, TICK, TICK, TICK, YES]);
});

test("the keys and the answer of the terminal are felt, and nothing with less motion", async ({
  page,
}) => {
  for (const motion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion: motion });
    await goTo(page, "/how-it-works/");
    const demo = page.locator("[data-demo]");
    await demo.locator('[data-key="7"]').tap();
    await demo.locator("[data-charge]").tap();
    await answer(page, page.locator('[data-demo-dock] [data-demo-smile="yes"]'));
    await expect(demo).toHaveAttribute("data-state", "paid", { timeout: 8000 });
    expect(await felt(page), motion).toEqual(motion === "reduce" ? [] : [TICK, YES]);
  }
});

test("a tilted phone rolls the coin to the lower side, by night and by day", async ({ page }) => {
  test.slow();
  await goTo(page, "/");
  const coin = () =>
    page.locator("section[data-hero] [data-coin]").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return Math.round(r.left + r.width / 2);
    });
  // It falls anywhere on the line, and first it comes to rest.
  let last = -1;
  await expect
    .poll(
      async () => {
        const before = last;
        last = await coin();
        return Math.abs(last - before);
      },
      { intervals: [400], timeout: 12_000 },
    )
    .toBe(0);
  const tilt = (gamma: number) =>
    page.evaluate(async (g) => {
      for (let i = 0; i < 90; i++) {
        dispatchEvent(new DeviceOrientationEvent("deviceorientation", { beta: 45, gamma: g }));
        await new Promise((done) => setTimeout(done, 16));
      }
    }, gamma);
  const start = await coin();
  await tilt(2);
  expect(await coin()).toBe(start);
  await tilt(-25);
  await expect.poll(coin).toBeLessThan(80);
  await tilt(25);
  await expect.poll(coin).toBeGreaterThan(280);
  // Whoever pulls the line then does not see it jump back first: it is thrown from where it lies.
  await page.evaluate(() => {
    const seen = window as unknown as { jump: number };
    const el = document.querySelector("section[data-hero] [data-coin]") as Element;
    let last = el.getBoundingClientRect().left;
    seen.jump = 0;
    const look = () => {
      const now = el.getBoundingClientRect().left;
      seen.jump = Math.max(seen.jump, Math.abs(now - last));
      last = now;
      requestAnimationFrame(look);
    };
    look();
  });
  await page.locator("[data-handle]").tap();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await tilt(0);
  const home = async () => Math.abs((await coin()) - 180);
  await expect.poll(home, { timeout: 15_000 }).toBeLessThan(10);
  expect(await page.evaluate(() => (window as unknown as { jump: number }).jump)).toBeLessThan(60);
  await tilt(20);
  await expect.poll(coin).toBeGreaterThan(215);
  await tilt(0);
  await expect.poll(home, { timeout: 15_000 }).toBeLessThan(10);
});

test("a shaken phone makes the coin jump", async ({ page }) => {
  await goTo(page, "/");
  await page.waitForTimeout(3500);
  const top = () =>
    page.locator("section[data-hero] [data-coin]").evaluate((el) => el.getBoundingClientRect().top);
  const rest = await top();
  await page.evaluate(() => {
    const event = new DeviceMotionEvent("devicemotion", { acceleration: { x: 9, y: 24, z: 4 } });
    dispatchEvent(event);
  });
  await expect.poll(top).toBeLessThan(rest - 40);
});

test("a finger that swipes up over the coin scrolls the page, one that rests on it takes it", async ({
  page,
}) => {
  await goTo(page, "/");
  await page.waitForTimeout(3500);
  const at = () =>
    page.locator("section[data-hero] [data-coin]").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const lift = async (rest: number) => {
    const { x, y } = await at();
    await touch("touchStart", x, y);
    await page.waitForTimeout(rest);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", x, y - i * 20);
      await page.waitForTimeout(12);
    }
    return { x, y };
  };
  const held = await lift(260);
  await expect.poll(async () => (await at()).y).toBeLessThan(held.y - 90);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touch("touchEnd");
  await page.waitForTimeout(3500);
  await lift(0);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(60);
});

test("the bar of the browser takes the colour of the page under it", async ({ page }) => {
  await goTo(page, "/");
  const bar = () => page.locator('meta[name="theme-color"]').getAttribute("content");
  await expect.poll(bar).toBe("#070b2b");
  await page.locator("[data-handle]").tap();
  await expect(page.locator("html")).toHaveAttribute("data-hero", "day", { timeout: 8000 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(bar).toBe("#78c1ff");
  for (const [id, colour] of [
    ["steps", "#ffffff"],
    ["doubt", "#0b1038"],
    ["langs", "#030305"],
    ["video", "#e3f3ff"],
    ["foot", "#0b1038"],
  ] as const) {
    // Asked again after every look: what loads above may still move the part a little.
    const there = async () => {
      await page.locator(`#${id}`).evaluate((el) => {
        scrollTo({ top: el.getBoundingClientRect().top + scrollY + 2, behavior: "instant" });
      });
      return bar();
    };
    await expect.poll(there, id).toBe(colour);
  }
  await page.locator("a.card").first().dispatchEvent("click");
  await expect.poll(bar).toBe("#ffffff");
});

test("a chat is offered with the first question, above the topics", async ({ page }) => {
  for (const [width, height] of [
    [360, 650],
    [320, 560],
  ] as const) {
    await page.setViewportSize({ width, height });
    await goTo(page, "/ru/");
    await page.locator("a.card").last().dispatchEvent("click");
    const chat = page.locator("[data-sheet] .cf-chat a.chat");
    await expect(chat).toBeInViewport({ ratio: 1 });
    await expect(chat).toHaveAttribute("href", "https://t.me/dimbo1324");
    await expect(page.locator("[data-sheet] .side-chat")).toBeHidden();
    await page.locator("[data-sheet] [data-cf-next]").tap();
    await expect(chat).toBeHidden();
    // The next visit starts with the first question again.
    await page.evaluate(() => sessionStorage.clear());
  }
});
