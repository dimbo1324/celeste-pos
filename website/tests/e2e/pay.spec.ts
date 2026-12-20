/**
 * The terminal on an address of its own (src/views/Pay.astro): at once on the screen, with a code for
 * another phone, a place among the applications, and a copy that opens without a network.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { type Page, expect } from "@playwright/test";
import { qr, qrPath } from "../../src/lib/qr";
import { LANGS, ready, savesTraffic, test } from "./helpers";

const state = (page: Page) => page.locator(".tmode [data-terminal]");
const way = (page: Page) => page.locator("[data-way]");

/** A phone without a camera: the button smiles for the visitor. */
const noCamera = (page: Page) =>
  page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("", "NotAllowedError"));
  });

async function open(page: Page, path: string) {
  await savesTraffic(page);
  await page.goto(path);
  await ready(page);
}

/** The browser offers to install the page; `asked` counts how often the offer was used. */
const offer = (page: Page) =>
  page.evaluate(() => {
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => {
        const w = window as unknown as { asked?: number };
        w.asked = (w.asked ?? 0) + 1;
        return { outcome: "dismissed" };
      },
    });
    dispatchEvent(event);
    return event.defaultPrevented;
  });

for (const { code, prefix } of LANGS)
  test(`the terminal is the whole page, and its cross leads home, in ${code}`, async ({
    page,
  }, info) => {
    const phone = info.project.name === "phone";
    if (phone) await page.setViewportSize({ width: 320, height: 560 });
    await open(page, `/${prefix}pay/`);
    await expect(page.locator("body > header, [data-sline], [data-sheet]")).toHaveCount(0);
    for (const part of ["[data-amount]", '[data-key="1"]', '[data-key="erase"]', "[data-charge]"])
      await expect(page.locator(`.tmode ${part}`)).toBeInViewport({ ratio: 1 });
    // On a computer the code stands beside the terminal; a phone has a button for it.
    await expect(page.locator(".beside [data-way-code]")).toBeVisible({ visible: !phone });
    await expect(page.locator("[data-way-open]")).toBeVisible({ visible: phone });
    const manifest = page.locator('link[rel="manifest"]');
    await expect(manifest).toHaveAttribute("href", `/${prefix}site.webmanifest`);
    await page.locator("[data-tmode-close]").click();
    await page.waitForURL((url) => url.pathname === `/${prefix}`);
  });

test.describe("the code for another phone", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "behind a button only on a phone");
    await page.setViewportSize({ width: 320, height: 560 });
  });

  for (const { code, prefix } of LANGS)
    test(`leads to the same terminal and fits the smallest phone, in ${code}`, async ({
      page,
      baseURL,
    }) => {
      await open(page, `/${prefix}pay/`);
      expect(await offer(page)).toBe(true);
      await page.locator("[data-way-open]").tap();
      await expect(way(page)).toBeVisible();
      const address = `${baseURL}/${prefix}pay/`;
      await expect(way(page).locator("[data-way-code] path")).toHaveAttribute(
        "d",
        qrPath(qr(address)),
      );
      await expect(page.locator("[data-way-address]")).toHaveText(
        address.replace(/^http:\/\/|\/$/g, ""),
      );
      for (const part of ["[data-way-code]", "[data-way-address]", "[data-install]"])
        await expect(way(page).locator(part)).toBeInViewport({ ratio: 1 });
      const [inside, outside] = await way(page).evaluate((el) => [
        el.scrollHeight,
        el.clientHeight,
      ]);
      expect(inside).toBeLessThanOrEqual(outside ?? 0);
    });

  test("opens over the window of the home page too, and closes alone", async ({ page }) => {
    await open(page, "/ru/");
    await page.locator("[data-open-terminal]").last().dispatchEvent("click");
    const mode = page.locator("dialog[data-tmode]");
    await expect(mode).toBeVisible({ timeout: 8000 });
    await page.locator("[data-way-open]").tap();
    await expect(way(page)).toBeVisible();
    await expect(page.locator("[data-install]")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(way(page)).toBeHidden();
    await expect(mode).toBeVisible();
    await page.locator("[data-way-open]").tap();
    await way(page).locator('[popovertargetaction="hide"]').tap();
    await expect(way(page)).toBeHidden();
    await expect(mode).toBeVisible();
  });

  test("has a button to keep the terminal only while the browser offers that", async ({ page }) => {
    await open(page, "/ru/pay/");
    await page.locator("[data-way-open]").tap();
    const button = page.locator("[data-install]");
    await expect(button).toBeHidden();
    await offer(page);
    await expect(button).toHaveText("Поставить на экран телефона");
    await button.tap();
    await expect(button).toBeHidden();
    expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1);
    await offer(page);
    await expect(button).toBeVisible();
    await page.evaluate(() => dispatchEvent(new Event("appinstalled")));
    await expect(button).toBeHidden();
  });
});

test("on its side a phone still shows the keys, and then the oval of the camera", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "phone", "only a phone lies on its side");
  await page.setViewportSize({ width: 740, height: 360 });
  await noCamera(page);
  await page.route(/\.(task|wasm)$/, (route) => route.abort());
  await open(page, "/ru/pay/");
  for (const part of [
    '[data-key="1"]',
    '[data-key="erase"]',
    "[data-charge]",
    "[data-tmode-close]",
  ])
    await expect(page.locator(`.tmode ${part}`)).toBeInViewport({ ratio: 1 });
  await page.locator(".tmode [data-charge]").tap();
  await expect(page.locator("[data-tmode-smile]")).toBeInViewport({ ratio: 1, timeout: 20_000 });
  const oval = await page.locator(".tmode .oval").boundingBox();
  expect(oval?.height).toBeGreaterThan(60);
});

test("a payment on the page ends with a receipt, and the form is one step away", async ({
  page,
}) => {
  await noCamera(page);
  await page.route(/\.(task|wasm)$/, (route) => route.abort());
  await open(page, "/ru/pay/");
  await page.locator(".tmode [data-charge]").click();
  await page.locator("[data-tmode-smile]").click({ timeout: 20_000 });
  await expect(state(page)).toHaveAttribute("data-state", "paid", { timeout: 8000 });
  // The pointer still lies where the button was: the next one under it keeps its colour.
  const share = page.locator("[data-card-share]");
  await share.hover();
  await expect(share).toHaveCSS("background-color", "rgb(255, 200, 61)");
  await page.locator(".own [data-open-form]").click();
  await page.waitForURL(/\/ru\/contact\/$/);
  // Back from there the terminal is ready for the next one.
  await page.goBack();
  await expect(state(page)).toHaveAttribute("data-state", "entry");
});

test("the buttons of the other pages are links to it: a plain press opens the window in place", async ({
  page,
  context,
}) => {
  await open(page, "/ru/how-it-works/");
  const link = page.locator("[data-open-terminal]");
  await expect(link).toHaveAttribute("href", "/ru/pay/");
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    link.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await tab.waitForURL(/\/ru\/pay\/$/);
  await tab.close();
  await expect(page.locator("dialog[data-tmode]")).toBeHidden();
  await link.click();
  await expect(page.locator("dialog[data-tmode]")).toBeVisible({ timeout: 8000 });
  expect(page.url()).toMatch(/\/ru\/how-it-works\/$/);
});

test.describe("without a network", () => {
  let server: ChildProcess | null = null;
  test.afterEach(() => void server?.kill());

  test("the page opens again and gets as far as the camera", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "18 MB: once is enough");
    test.setTimeout(120_000);
    // A server of its own, to be switched off in the middle.
    const port = 4490 + info.parallelIndex;
    const host = `http://127.0.0.1:${port}`;
    server = spawn(process.execPath, ["tests/serve.mjs", String(port)], { stdio: "ignore" });
    await expect
      .poll(
        () =>
          fetch(host).then(
            (r) => r.status,
            () => 0,
          ),
        { timeout: 15_000 },
      )
      .toBe(200);

    // The rest of the site has no worker.
    await page.goto(`${host}/ru/`);
    await ready(page);
    const workers = () =>
      page.evaluate(async () =>
        (await navigator.serviceWorker.getRegistrations()).map((r) => new URL(r.scope).pathname),
      );
    expect(await workers()).toEqual([]);

    await page.goto(`${host}/ru/pay/`);
    const copy = () =>
      page.evaluate(async () => {
        const all = await caches.open("terminal /ru/pay/").then((c) => c.keys());
        return all.map((r) => new URL(r.url).pathname).join("\n");
      });
    await expect.poll(copy, { timeout: 60_000 }).toMatch(/^\/ru\/pay\/$/m);
    expect(await copy()).toMatch(/face_landmarker/);
    expect(await copy()).toMatch(/\.wasm$/m);
    expect(await workers()).toEqual(["/ru/pay/"]);

    server.kill();
    await expect
      .poll(() =>
        fetch(host).then(
          (r) => r.status,
          () => 0,
        ),
      )
      .toBe(0);
    await page.reload();
    await ready(page);
    await expect(page).toHaveTitle(/Celeste POS/);
    await page.locator('.tmode [data-key="7"]').tap();
    await expect(page.locator(".tmode [data-amount]")).toHaveText(/0,07/);
    await page.locator(".tmode [data-charge]").tap();
    // The made-up camera shows no face: the engine is awake and says so.
    await expect(page.locator(".tmode [data-hint-line]")).toHaveText("Пока не вижу лица", {
      timeout: 40_000,
    });
  });
});
