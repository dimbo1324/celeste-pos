/**
 * The form on a phone: one question at a time, the smiley on the edge of the keyboard, the sheet that
 * a finger pulls down (src/scripts/steps.ts, pull.ts).
 */
import { type CDPSession, type Page, expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

const sheet = (page: Page) => page.locator("[data-sheet]");
const within = (page: Page, sel: string) => page.locator(`[data-sheet] ${sel}`);
const step = (page: Page) => within(page, ".cf").getAttribute("data-step");
const coin = (page: Page) => within(page, "[data-cf-next]");

async function open(page: Page, prefix = ""): Promise<void> {
  await page.goto(`/${prefix}`);
  await ready(page);
  await page.evaluate(() =>
    document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click(),
  );
  await expect(sheet(page)).toBeVisible();
  await expect.poll(() => sheet(page).evaluate((el) => el.getAnimations().length)).toBe(0);
}

/** A keyboard comes up: the page keeps its size, only the part that is seen gets smaller. */
const keyboard = (page: Page, height: number) =>
  page.evaluate((h) => {
    const eye = visualViewport;
    if (!eye) return;
    Object.defineProperty(eye, "height", { configurable: true, get: () => innerHeight - h });
    eye.dispatchEvent(new Event("resize"));
  }, height);

test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "the phone layout"));

test("asks one thing at a time and waits for an answer", async ({ page, sentToFormspree }) => {
  await open(page);
  expect(await step(page)).toBe("1");
  await expect(within(page, "input[name=given]")).toBeHidden();
  // A topic leads on by itself, with the keyboard at the first field.
  await within(page, 'label:has(input[value="work"])').tap();
  await expect(within(page, "input[name=given]")).toBeFocused();
  await expect(within(page, "legend")).toBeHidden();
  // Nothing written: it says what is missing and stays.
  await coin(page).tap();
  await expect(within(page, '[data-field="given"] .error')).toBeVisible();
  await expect(within(page, "[data-mate-words]")).toHaveText(/Almost/);
  expect(await step(page)).toBe("2");
  // The "next" key of the keyboard goes from field to field, then to the next question.
  await page.keyboard.type("Anna");
  await page.keyboard.press("Enter");
  await expect(within(page, "input[name=family]")).toBeFocused();
  await page.keyboard.type("Silva");
  await expect(within(page, ".cf")).toHaveAttribute("data-answered", "");
  await page.keyboard.press("Enter");
  await expect(within(page, "input[name=email]")).toBeFocused();
  await page.keyboard.type("anna@example.com");
  await coin(page).tap();
  await expect(within(page, "textarea")).toBeFocused();
  await expect(coin(page)).toBeHidden();
  await page.keyboard.type("A letter from a phone, question by question.");
  await within(page, '[data-kind="consent"] .check').tap();
  await within(page, "[data-cf-send]").tap();
  await expect(within(page, '[data-cf-panel="sent"]')).toBeVisible();
  expect(sentToFormspree).toHaveLength(1);
  expect(sentToFormspree[0]?.postDataJSON()).toMatchObject({ topic: "work", given: "Anna" });
});

test("keeps what is optional behind a button, and everything over a reload", async ({ page }) => {
  await open(page);
  await coin(page).tap();
  await page.keyboard.type("Anna");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Silva");
  await expect(within(page, "input[name=middle]")).toBeHidden();
  await coin(page).tap();
  await expect(within(page, "input[name=phone]")).toBeHidden();
  await within(page, '[data-cf-extra="phone"]').tap();
  await expect(within(page, "input[name=phone]")).toBeFocused();
  await expect(within(page, '[data-cf-extra="phone"]')).toBeHidden();
  await page.keyboard.type("8 916 123-45-67");
  await page.reload();
  await ready(page);
  await expect(sheet(page)).toBeVisible();
  expect(await step(page)).toBe("3");
  await expect(within(page, "input[name=phone]")).toHaveValue("8 916 123-45-67");
  await within(page, "[data-cf-prev]").tap();
  await expect(within(page, "input[name=given]")).toHaveValue("Anna");
});

test("the back of the phone goes one question back, and only from the first one out", async ({
  page,
}) => {
  await open(page);
  await coin(page).tap();
  expect(await step(page)).toBe("2");
  const back = () =>
    sheet(page).evaluate((el) => el.dispatchEvent(new Event("cancel", { cancelable: true })));
  await back();
  expect(await step(page)).toBe("1");
  await expect(sheet(page)).toBeVisible();
  await back();
  await expect(sheet(page)).toBeHidden({ timeout: 4000 });
});

test("the smiley sits on the edge of the keyboard and covers no field", async ({ page }) => {
  for (const [width, height, keys] of [
    [412, 785, 320],
    [390, 664, 290],
    [360, 640, 270],
  ] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    await coin(page).tap();
    await keyboard(page, keys);
    for (const name of ["given", "family"]) {
      await within(page, `input[name=${name}]`).tap();
      await page.waitForTimeout(700);
      const at = await page.evaluate(() => {
        const box = (s: string) =>
          document.querySelector(`[data-sheet] ${s}`)?.getBoundingClientRect() ?? new DOMRect();
        const field = document.activeElement?.closest(".field")?.getBoundingClientRect();
        return {
          edge: innerHeight - (visualViewport ? visualViewport.height : 0),
          dock: innerHeight - box("[data-cf-dock]").bottom,
          face: box("[data-mate]").top,
          field: field?.bottom ?? 0,
          top: field?.top ?? 0,
        };
      });
      const where = `${name} at ${width}×${height}`;
      expect(Math.abs(at.dock - at.edge), where).toBeLessThan(2);
      expect(at.field, where).toBeLessThanOrEqual(at.face + 12);
      expect(at.top, where).toBeGreaterThan(0);
    }
  }
});

for (const lang of LANGS)
  test(`its words fit their bubble and the screen of every phone, in ${lang.code}`, async ({
    page,
  }) => {
    await open(page, lang.prefix);
    await coin(page).tap();
    for (const width of [412, 360, 320]) {
      await page.setViewportSize({ width, height: 700 });
      // The longest word in a row: "look at the marked fields".
      await coin(page).tap();
      await expect(within(page, "[data-mate-say]")).toHaveClass(/here/);
      await page.waitForTimeout(700);
      const fits = await within(page, "[data-mate-say]").evaluate((el) => {
        const r = (el.querySelector(".paper") ?? el).getBoundingClientRect();
        const next = document
          .querySelector("[data-sheet] [data-cf-next]")
          ?.getBoundingClientRect() as DOMRect;
        return {
          spills: el.scrollWidth - el.clientWidth,
          left: r.left,
          right: innerWidth - r.right,
          onCoin: Math.min(r.right, next.right) - Math.max(r.left, next.left),
          font: parseFloat(getComputedStyle(el).fontSize),
        };
      });
      const where = `at ${width}px`;
      expect(fits.spills, where).toBeLessThanOrEqual(1);
      expect(Math.min(fits.left, fits.right), where).toBeGreaterThanOrEqual(-1);
      expect(fits.onCoin, where).toBeLessThanOrEqual(6);
      expect(fits.font, where).toBeGreaterThanOrEqual(10.5);
    }
  });

/** A finger on the screen, as the browser sees it. */
async function finger(page: Page): Promise<{
  down: (x: number, y: number) => Promise<void>;
  move: (x: number, y: number) => Promise<void>;
  up: () => Promise<void>;
}> {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  return {
    down: async (x, y) => void (await send("touchStart", x, y)),
    move: async (x, y) => void (await send("touchMove", x, y)),
    up: async () => void (await send("touchEnd")),
  };
}

test("a finger pulls the sheet down: the smiley holds it, and gives way to a strong pull", async ({
  page,
}) => {
  await open(page);
  const touch = await finger(page);
  const drag = async (from: number, to: number) => {
    for (let y = from; y <= to; y += 12) {
      await touch.move(250, y);
      await page.waitForTimeout(12);
    }
  };
  const top = () => sheet(page).evaluate((el) => el.getBoundingClientRect().top);
  const mate = within(page, "[data-mate]");

  // A short pull: it holds on to the edge, begs, and the sheet is back when the finger lets go.
  await touch.down(250, 260);
  await drag(264, 430);
  await expect(mate).toHaveClass(/scared/);
  await expect(within(page, "[data-mate-say]")).toHaveAttribute("data-voice", "shout");
  const edge = await top();
  expect(edge).toBeGreaterThan(80);
  const hold = await mate.evaluate((el) => el.getBoundingClientRect().bottom);
  expect(Math.abs(hold - edge)).toBeLessThan(12);
  await page.waitForTimeout(120);
  await touch.up();
  await expect.poll(top).toBe(0);
  await expect(mate).not.toHaveClass(/scared/);
  await expect(within(page, "[data-mate-words]")).toHaveText(/Thanks for staying/);

  // A long one: it is gone, and opened again it has forgotten all about it.
  await touch.down(250, 260);
  await drag(264, 640);
  await touch.up();
  await expect(sheet(page)).toBeHidden({ timeout: 3000 });
  await page.evaluate(() =>
    document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click(),
  );
  await expect(mate).toHaveClass(/here/);
  await expect(mate).not.toHaveClass(/scared/);
  expect(await top()).toBeLessThan(800);
});

test("bars of the browser that move while the sheet does are no keyboard", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const barsMove = () =>
    page.evaluate(() => void visualViewport?.dispatchEvent(new Event("resize")));
  const dock = () =>
    within(page, "[data-cf-dock]").evaluate((el) => getComputedStyle(el).bottom || "0px");
  // While it comes up.
  await page.evaluate(() => {
    document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click();
    visualViewport?.dispatchEvent(new Event("resize"));
  });
  await expect.poll(() => sheet(page).evaluate((el) => el.getAnimations().length)).toBe(0);
  expect(await dock()).toBe("0px");
  await expect(coin(page)).toBeInViewport({ ratio: 1 });
  // While a finger holds it.
  const touch = await finger(page);
  await touch.down(250, 200);
  for (let y = 212; y <= 420; y += 12) await touch.move(250, y);
  await barsMove();
  expect(await dock()).toBe("0px");
  await page.waitForTimeout(120);
  await touch.up();
  await expect.poll(() => sheet(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await expect(coin(page)).toBeInViewport({ ratio: 1 });
});

test("a finger that scrolls the form does not pull it away", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await open(page);
  const scroller = within(page, "[data-edge-scroll]");
  await scroller.evaluate((el) => (el.scrollTop = 160));
  const touch = await finger(page);
  await touch.down(200, 300);
  for (let y = 306; y < 400; y += 12) await touch.move(200, y);
  await touch.up();
  await expect(sheet(page)).toBeVisible();
  expect(await sheet(page).evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await expect(within(page, "[data-mate]")).not.toHaveClass(/scared/);
});

test("with less motion the sheet simply closes, and the questions change at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await coin(page).tap();
  await expect(within(page, "input[name=given]")).toBeFocused();
  await within(page, "[data-sheet-close]").tap();
  await expect(sheet(page)).toBeHidden({ timeout: 600 });
});
