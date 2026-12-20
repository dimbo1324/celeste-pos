/** The end of a payment with one's own smile: a receipt to share, and the way to the author. */
import { type Page, expect } from "@playwright/test";
import { LANGS, ready, test } from "./helpers";

type Told = { told: { name: string; type: string; size: number; url: string; text: string }[] };

const mode = (page: Page) => page.locator("dialog[data-tmode]");

/** A visitor without a camera: the button smiles for them. `shares` is whether the phone can share. */
async function pay(page: Page, path: string, shares = true) {
  await page.addInitScript((can) => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("", "NotAllowedError"));
    const told: Told["told"] = [];
    (window as unknown as Told).told = told;
    const put = (name: string, value: unknown) =>
      Object.defineProperty(navigator, name, { value, configurable: true });
    put("canShare", () => can);
    put("share", async ({ files, url, text }: { files: File[]; url: string; text: string }) => {
      for (const f of files) told.push({ name: f.name, type: f.type, size: f.size, url, text });
    });
  }, shares);
  await page.goto(path);
  await ready(page);
  await page.locator("[data-open-terminal]").first().dispatchEvent("click");
  await expect(mode(page)).toBeVisible({ timeout: 8000 });
  await page.locator("dialog [data-charge]").tap();
  await page.locator("[data-tmode-smile]").tap({ timeout: 20_000 });
  await expect(mode(page).locator("[data-terminal]")).toHaveAttribute("data-state", "paid", {
    timeout: 8000,
  });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "one look at it is enough");
  await page.setViewportSize({ width: 320, height: 560 });
  // Nothing here needs the 18 MB of the camera's model.
  await page.route(/\.(task|wasm)$/, (route) => route.abort());
});

for (const { code, prefix } of LANGS)
  test(`the receipt and its three buttons fit the smallest phone, in ${code}`, async ({ page }) => {
    await pay(page, `/${prefix}`);
    for (const part of ["[data-card]", "[data-card-share]", "[data-open-form]", "[data-again]"]) {
      const el = page.locator(`dialog .own ${part}`);
      await expect(el).toBeInViewport({ ratio: 1 });
      if (part === "[data-card]") continue;
      expect(await el.evaluate((b) => b.scrollWidth - b.clientWidth)).toBeLessThanOrEqual(0);
    }
  });

test("the receipt is shared as a picture, with the address of the terminal", async ({ page }) => {
  await pay(page, "/ru/");
  const share = page.locator("[data-card-share]");
  await expect(share).toHaveText("Поделиться");
  const told = () => page.evaluate(() => (window as unknown as Told).told);
  await expect(async () => {
    await share.tap();
    expect(await told()).not.toHaveLength(0);
  }).toPass();
  const [first] = await told();
  expect(first?.name).toBe("celeste-pos-smile.png");
  expect(first?.type).toBe("image/png");
  expect(first?.size).toBeGreaterThan(50_000);
  expect(first?.url).toMatch(/^http.*\/ru\/pay\/$/);
  // In the middle of the paper lies the line, blue, and there is paper around it.
  const colours = await page.locator("[data-card]").evaluate((el: HTMLCanvasElement) => {
    const pen = el.getContext("2d");
    const column = Array.from({ length: 60 }, (_, i) => [
      ...(pen?.getImageData(el.width / 2, 440 + i * 5, 1, 1).data ?? []),
    ]);
    return column.map(([r, g, b]) => [r, g, b].join());
  });
  expect(colours).toContain("46,139,255");
  expect(colours).toContain("255,255,255");
});

test("where nothing can be shared the picture is saved", async ({ page }) => {
  await pay(page, "/", false);
  const save = page.locator("[data-card-share]");
  await expect(save).toHaveText("Save the picture");
  const [file] = await Promise.all([page.waitForEvent("download"), save.tap()]);
  expect(file.suggestedFilename()).toBe("celeste-pos-smile.png");
});

test("who wants to write gets the form, and the camera mode is closed", async ({ page }) => {
  await pay(page, "/");
  await page.locator("dialog .own [data-open-form]").tap();
  await expect(mode(page)).toBeHidden();
  await expect(page.locator("[data-sheet]")).toBeVisible();
});

test("the terminal says how much of the camera has come", async ({ page }) => {
  await page.unroute(/\.(task|wasm)$/);
  let go = () => {};
  const held = new Promise<void>((done) => (go = done));
  await page.route(/\.task$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/ru/");
  await ready(page);
  await page.locator("[data-open-terminal]").first().dispatchEvent("click");
  await expect(mode(page)).toBeVisible({ timeout: 8000 });
  await page.locator("dialog [data-charge]").tap();
  const hint = page.locator("dialog [data-hint-line]");
  // The engine is here, the model is not: about four fifths of it all.
  await expect(hint).toHaveText(/камера просыпается · (7|8)\d\s*%/, { timeout: 20_000 });
  await expect(page.locator("dialog [data-terminal]")).toHaveClass(/loading/);
  go();
  await expect(page.locator("dialog [data-terminal]")).not.toHaveClass(/loading/, {
    timeout: 20_000,
  });
});
