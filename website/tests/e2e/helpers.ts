import { test as base, expect, type Locator, type Page, type Request } from "@playwright/test";

/** The form's service. Its free plan takes 50 messages a month: no test may ever reach it. */
export const FORMSPREE = /^https:\/\/formspree\.io\//;
const TELEGRAM = /^https:\/\/t\.me\//;

/**
 * Playwright's `test`, with the outside world held back in every page and tab of the context:
 * the form's service answers "accepted" here and records what it got, and Telegram is a blank page.
 * A test that needs another answer routes the page itself; page routes win over these.
 */
export const test = base.extend<{ sentToFormspree: Request[] }>({
  sentToFormspree: async ({}, use) => {
    await use([]);
  },
  context: async ({ context }, use) => {
    await context.route(TELEGRAM, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<title>Telegram</title>" }),
    );
    await use(context);
  },
  page: async ({ page, sentToFormspree }, use) => {
    await page.context().route(FORMSPREE, (route) => {
      sentToFormspree.push(route.request());
      return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    });
    await use(page);
  },
});

/** Every language's prefix, and every page's slug. */
export const LANGS = [
  { code: "en-US", prefix: "", dir: "ltr" },
  { code: "es-419", prefix: "es/", dir: "ltr" },
  { code: "pt-BR", prefix: "pt/", dir: "ltr" },
  { code: "fr", prefix: "fr/", dir: "ltr" },
  { code: "de", prefix: "de/", dir: "ltr" },
  { code: "ru", prefix: "ru/", dir: "ltr" },
  { code: "zh-Hans", prefix: "zh/", dir: "ltr" },
  { code: "ja", prefix: "ja/", dir: "ltr" },
  { code: "ar", prefix: "ar/", dir: "rtl" },
  { code: "hi", prefix: "hi/", dir: "ltr" },
] as const;

export const PAGES = [
  "",
  "how-it-works/",
  "security/",
  "inside/",
  "contact/",
  "pay/",
  "privacy/",
] as const;

/** Collects errors the page throws or logs while a test runs. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

/**
 * A visitor who saves traffic: the page of the terminal then loads nothing in advance. Without it every
 * look at that page would cost 18 MB, and the camera's engine writes its notes as errors.
 */
export const savesTraffic = (page: Page) =>
  page.addInitScript(() =>
    Object.defineProperty(navigator, "connection", { value: { saveData: true } }),
  );

/** What a visitor writes in the form. */
export interface Letter {
  given: string;
  family: string;
  email: string;
  message: string;
  topic?: string;
}

export const LETTER: Letter = {
  given: "Anna",
  family: "Silva",
  email: "anna@example.com",
  message: "I would like to talk about investing in Celeste POS.",
};

/**
 * Fills the form the way a visitor does, consent included. A computer shows all of it at once; a
 * phone asks one thing at a time and is led on by the coin (a topic leads on by itself).
 */
export async function writeLetter(page: Page, letter: Letter = LETTER): Promise<void> {
  const coin = page.locator("[data-cf-next]");
  const phone = await coin.isVisible();
  const onward = async (to: string) => {
    if (!phone) return;
    await coin.click();
    await expect(page.locator(to)).toBeVisible();
  };
  const topic = page.locator(`label:has(input[name="topic"][value="${letter.topic}"])`);
  if (letter.topic) await topic.click();
  else await onward('input[name="given"]');
  await page.fill('input[name="given"]', letter.given);
  await page.fill('input[name="family"]', letter.family);
  await onward('input[name="email"]');
  await page.fill('input[name="email"]', letter.email);
  await onward('textarea[name="message"]');
  await page.fill('textarea[name="message"]', letter.message);
  await page.locator('[data-field][data-kind="consent"] label').click();
}

/** Waits until the page stands still. */
export async function atRest(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const before = scrollY;
        await new Promise((r) => setTimeout(r, 150));
        return scrollY === before;
      }),
    )
    .toBe(true);
}

/**
 * Presses a button of the drawn terminal that asks for a press. Such a button never rests, and while
 * Playwright waits for it to do so it scrolls the page by itself: so only the page is waited for.
 */
export async function answer(page: Page, button: Locator): Promise<void> {
  await expect(button).toBeEnabled({ timeout: 9000 });
  await expect(button).toBeVisible();
  await atRest(page);
  const finger = await page.evaluate(() => matchMedia("(hover: none)").matches);
  await (finger ? button.tap({ force: true }) : button.click({ force: true }));
}

/** Waits until the page's scripts have run (the theme toggle gets its label from them). */
export async function ready(page: Page): Promise<void> {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
}
