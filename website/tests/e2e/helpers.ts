import { test as base, type Page, type Request } from "@playwright/test";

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
] as const;

export const PAGES = ["", "how-it-works/", "security/", "inside/", "contact/", "privacy/"] as const;

/** Collects errors the page throws or logs while a test runs. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

/** Waits until the page's scripts have run (the theme toggle gets its label from them). */
export async function ready(page: Page): Promise<void> {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
}
