/** The smiley of the form: what it says, its fright, its place on a page without room. */
import { type Page, expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

const mate = (page: Page) => page.locator("[data-sheet] [data-mate]");
const say = (page: Page) => page.locator("[data-sheet] [data-mate-say]");
const cross = (page: Page) => page.locator("[data-sheet] [data-sheet-close]");

/** Opens the form over the home page, as a visitor does. */
async function open(page: Page, prefix = ""): Promise<void> {
  await page.goto(`/${prefix}`);
  await ready(page);
  await page.evaluate(() =>
    document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click(),
  );
  await expect(page.locator("[data-sheet]")).toBeVisible();
}

/** The pointer has been in the form: from now on leaving means leaving. */
async function settle(page: Page): Promise<void> {
  await page.mouse.move(700, 400);
  await page.mouse.move(720, 420);
}

/** How far it is from a point of the screen, edge to point, and how well it looks at it. */
const beside = (page: Page, where: string, x: number, y: number) =>
  page.locator(`${where} [data-mate]`).evaluate(
    (el, [x, y]) => {
      const r = el.getBoundingClientRect();
      const eyes = new DOMMatrix(
        getComputedStyle(el.querySelector("[data-mate-look]") ?? el).transform,
      );
      const to = Math.atan2(y - r.top - r.height / 2, x - r.left - r.width / 2);
      const look = Math.atan2(eyes.f / 3.1, eyes.e / 2.5);
      return {
        gap: Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom),
        astray: Math.abs(Math.atan2(Math.sin(to - look), Math.cos(to - look))),
      };
    },
    [x, y] as const,
  );

/** The browser's own word that the pointer is gone, as it comes at a place on the screen. */
const lose = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([clientX, clientY]) =>
      document.documentElement.dispatchEvent(
        new PointerEvent("pointerleave", { pointerType: "mouse", clientX, clientY }),
      ),
    [x, y] as const,
  );

for (const lang of LANGS)
  test(`says hello and asks to fill the form in, in ${lang.code}`, async ({ page }) => {
    await open(page, lang.prefix);
    await expect(say(page)).toHaveClass(/here/);
    const lines = JSON.parse((await say(page).getAttribute("data-lines")) ?? "{}") as Record<
      string,
      string
    >;
    await expect(page.locator("[data-sheet] [data-mate-words]")).toHaveText(lines.hello ?? "?");
    expect(Object.keys(lines)).toHaveLength(29);
    // The words fit their bubble, and the ink is drawn around them.
    const fits = await say(page).evaluate((el) => ({
      over: el.scrollWidth - el.clientWidth,
      ink: [...el.querySelectorAll("[data-ink]")].every((p) => p.getAttribute("d")?.length),
    }));
    expect(fits).toEqual({ over: 0, ink: true });
  });

test("has a word for a field that is filled, and doubts a wrong one", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "a phone asks in turn: steps.spec.ts");
  await open(page);
  // Its words last a few seconds: they are written down, so a slow computer misses none.
  await page.evaluate(() => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    const words = document.querySelector("[data-sheet] [data-mate-words]");
    const bubble = document.querySelector<HTMLElement>("[data-sheet] [data-mate-say]");
    if (words)
      new MutationObserver(() =>
        said.push(`${bubble?.dataset.voice}: ${words.textContent}`),
      ).observe(words, { childList: true });
  });
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
  await page.fill("[data-sheet] input[name=given]", "Anna");
  await page.locator("[data-sheet] input[name=given]").blur();
  await expect.poll(said).toContainEqual(expect.stringContaining("Nice to meet you!"));
  await page.fill("[data-sheet] input[name=email]", "nonsense");
  await page.locator("[data-sheet] input[name=email]").blur();
  await expect.poll(said).toContain("thought: Hmm, is that right?");
});

test.describe("with a pointer", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "a finger cannot hover");
  });

  test("takes fright at a hand on the cross, and sighs when it turns away", async ({ page }) => {
    await open(page);
    await settle(page);
    await cross(page).hover();
    await expect(mate(page)).toHaveClass(/scared/);
    await expect(say(page)).toHaveAttribute("data-voice", "shout");
    await page.waitForTimeout(700);
    // It begs, but it never stands on the cross: one press still closes the form.
    const free = await cross(page).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    expect(free).toBe(true);
    await page.mouse.move(700, 420);
    await expect(mate(page)).not.toHaveClass(/scared/);
    await expect(page.locator("[data-sheet] [data-mate-words]")).toHaveText(/Thanks for staying/);
    await cross(page).click();
    await expect(page.locator("[data-sheet]")).toBeHidden();
  });

  test("does not cry at a pointer that rested where the cross came up", async ({ page }) => {
    await page.goto("/");
    await ready(page);
    const size = page.viewportSize() ?? { width: 1440, height: 900 };
    await page.mouse.move(size.width - 36, 36);
    await page.evaluate(() =>
      document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click(),
    );
    await page.waitForTimeout(1100);
    await page.mouse.move(size.width - 34, 38);
    await page.waitForTimeout(300);
    await expect(mate(page)).not.toHaveClass(/scared/);
  });

  test("runs after a pointer that leaves the form, wherever on the page it goes", async ({
    page,
  }) => {
    await open(page);
    await settle(page);
    // Over the dimmed page, far from the form, in a corner: places where the form ends long before.
    for (const [x, y] of [
      [120, 300],
      [60, 700],
      [10, 12],
    ] as const) {
      await page.mouse.move(x, y, { steps: 5 });
      await expect(mate(page)).toHaveClass(/scared/);
      await expect
        .poll(async () => (await beside(page, "[data-sheet]", x, y)).gap, { timeout: 4000 })
        .toBeLessThan(60);
      const at = await beside(page, "[data-sheet]", x, y);
      expect(at.gap, "it never stands on the pointer").toBeGreaterThan(0);
      expect(at.astray, "it looks at the pointer").toBeLessThan(0.25);
      await expect(say(page)).toHaveClass(/here/);
    }
    // Whatever lies under it can be pressed all the same.
    expect(
      await mate(page).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }),
    ).toBe(false);
    await settle(page);
    await expect(mate(page)).not.toHaveClass(/scared/);
    await expect(page.locator("[data-sheet] [data-mate-layer]")).not.toHaveClass(/loose/);
  });

  test("a list of the browser's own is no wish to leave, the edge of the window is", async ({
    page,
  }) => {
    await open(page);
    await settle(page);
    const field = page.locator("[data-sheet] input[name=given]");
    await field.click();
    const box = await field.boundingBox();
    if (!box) throw new Error("no field");
    // Saved names open under the field: the page loses the pointer there.
    await lose(page, box.x + 70, box.y + box.height + 8);
    await page.waitForTimeout(400);
    await expect(mate(page)).not.toHaveClass(/scared/);
    await lose(page, 600, -4);
    await expect(mate(page)).toHaveClass(/scared/);
  });

  test("gives up when nobody comes back, and is glad when somebody does", async ({ page }) => {
    await open(page);
    await settle(page);
    await page.mouse.move(120, 500, { steps: 4 });
    await expect(mate(page)).toHaveClass(/scared/);
    await expect(mate(page)).toHaveClass(/crying/, { timeout: 12_000 });
    await expect(mate(page)).not.toHaveClass(/scared/);
    // A pointer that goes on wandering outside does not start it all again.
    await page.mouse.move(140, 520, { steps: 4 });
    await page.waitForTimeout(300);
    await expect(mate(page)).not.toHaveClass(/scared/);
    await settle(page);
    await expect(page.locator("[data-sheet] [data-mate-words]")).toHaveText(/Thanks for staying/);
  });

  test("is glad once when the browser fills several fields at a time", async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      for (const [name, value] of Object.entries({ given: "Anna", phone: "8 916 123-45-67" })) {
        const el = document.querySelector<HTMLInputElement>(`[data-sheet] input[name=${name}]`);
        if (!el) continue;
        el.value = value;
        el.dispatchEvent(new InputEvent("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await expect(page.locator("[data-sheet] [data-mate-words]")).toHaveText(/that was quick/);
    // A number without a plus is a number.
    await page.locator("[data-sheet] input[name=phone]").focus();
    await page.locator("[data-sheet] input[name=phone]").blur();
    await expect(page.locator('[data-sheet] [data-field="phone"]')).not.toHaveClass(/invalid/);
  });

  test("on the contact page it cries only once something is written", async ({ page }) => {
    await page.goto("/contact/");
    await ready(page);
    const here = page.locator("main [data-mate]");
    await page.mouse.move(700, 500);
    await page.mouse.move(20, 500, { steps: 4 });
    await page.waitForTimeout(300);
    await expect(here).not.toHaveClass(/scared/);
    await page.fill("main input[name=given]", "Anna");
    await page.mouse.move(700, 500);
    await page.mouse.move(20, 500, { steps: 4 });
    await expect(here).toHaveClass(/scared/);
    // And from then on it follows over the whole page.
    await page.mouse.move(400, 40, { steps: 6 });
    await expect.poll(async () => (await beside(page, "main", 400, 40)).gap).toBeLessThan(60);
  });

  test("a big zoom: it stands on the page, paints over it, steps aside and gives it back", async ({
    page,
  }) => {
    // 1440 × 900 at 185%. A bigger zoom brings the layout of a phone, where it has a seat.
    await page.setViewportSize({ width: 778, height: 400 });
    await open(page, "ru/");
    await expect(mate(page)).toHaveClass(/over/);
    await page.waitForTimeout(900);
    const scrap = page.locator("[data-sheet] [data-mate-patch]");
    const first = await scrap.getAttribute("d");
    expect(first).toMatch(/^M.*Z$/);
    // The ground it paints with is a real colour of the page.
    expect(await mate(page).evaluate((el) => el.style.getPropertyValue("--ground"))).toMatch(
      /^(rgb|color|oklch|lab)/,
    );
    const from = await mate(page).boundingBox();
    if (!from) throw new Error("no smiley");
    await page.mouse.move(from.x + from.width + 60, from.y + from.height + 60);
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2, { steps: 3 });
    await expect
      .poll(async () => {
        const to = await mate(page).boundingBox();
        return Math.hypot((to?.x ?? from.x) - from.x, (to?.y ?? from.y) - from.y);
      })
      .toBeGreaterThan(20);
    // Torn anew for the new place.
    await expect.poll(() => scrap.getAttribute("d")).not.toBe(first);
  });

  test("never stands on the field in use, whatever the zoom", async ({ page }) => {
    for (const [width, height] of [
      [900, 560],
      [778, 420],
    ] as const) {
      await page.setViewportSize({ width, height });
      await open(page);
      for (const name of ["family", "email"]) {
        const field = page.locator(`[data-sheet] input[name=${name}]`);
        await field.click();
        await page.waitForTimeout(1100);
        const gap = await field.evaluate((el) => {
          const f = el.getBoundingClientRect();
          const m = document.querySelector("[data-sheet] [data-mate]")?.getBoundingClientRect();
          if (!m) return -1;
          return Math.max(m.left - f.right, f.left - m.right, m.top - f.bottom, f.top - m.bottom);
        });
        expect(gap, `${name} at ${width}px`).toBeGreaterThanOrEqual(-2);
      }
    }
  });
});

test.describe("with a finger", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "phone", "the tap of a phone");
  });

  test("cries out on the tap, and the form closes by itself", async ({ page }) => {
    await open(page);
    await expect(say(page)).toHaveClass(/here/);
    await cross(page).tap();
    await expect(mate(page)).toHaveClass(/scared/);
    await expect(page.locator("[data-sheet]")).toBeHidden({ timeout: 3000 });
    // Opened again, it has forgotten its fright.
    await page.evaluate(() =>
      document.querySelector<HTMLAnchorElement>("a[data-open-form]")?.click(),
    );
    await expect(mate(page)).toHaveClass(/here/);
    await expect(mate(page)).not.toHaveClass(/scared/);
  });

  test("laughs when it is tickled, and the keyboard stays away at the start", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.activeElement?.matches("input, textarea"))).toBe(
      false,
    );
    await expect(mate(page)).toHaveClass(/here/);
    await page.waitForTimeout(900);
    await mate(page).tap();
    await expect(page.locator("[data-sheet] [data-mate-words]")).toHaveText("Ha, that tickles!");
  });
});
