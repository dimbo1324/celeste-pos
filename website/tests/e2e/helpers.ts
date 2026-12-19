import type { Page } from "@playwright/test";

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

export const PAGES = ["", "how-it-works/", "security/", "inside/", "contact/"] as const;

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
