import { ENABLED_LOCALES, type Locale, type LocaleCode, getLocale } from "./locales.ts";

/** The pages of the site. Slugs stay English in every language. */
export const PAGES = [
  { key: "home", slug: "" },
  { key: "how", slug: "how-it-works" },
  { key: "security", slug: "security" },
  { key: "inside", slug: "inside" },
  { key: "contact", slug: "contact" },
  { key: "pay", slug: "pay" },
  { key: "privacy", slug: "privacy" },
] as const;

export type PageKey = (typeof PAGES)[number]["key"];

/** Pages in the main menu, in order. */
export const NAV_PAGES = [
  "home",
  "how",
  "security",
  "inside",
] as const satisfies readonly PageKey[];

export function slugOf(page: PageKey): string {
  const found = PAGES.find((p) => p.key === page);
  if (!found) throw new Error(`Unknown page "${page}"`);
  return found.slug;
}

/** Site-relative path with a trailing slash: `/`, `/how-it-works/`, `/ru/security/`. */
export function pathFor(locale: Locale | LocaleCode, page: PageKey): string {
  const { prefix } = typeof locale === "string" ? getLocale(locale) : locale;
  const parts = [prefix, slugOf(page)].filter(Boolean);
  return parts.length ? `/${parts.join("/")}/` : "/";
}

/** The `[...path]` route parameter for a locale and page; `undefined` is the site root. */
export function routeParam(locale: Locale, page: PageKey): string | undefined {
  return [locale.prefix, slugOf(page)].filter(Boolean).join("/") || undefined;
}

/** The same page in every enabled language, for the language menu and hreflang. */
export function alternates(page: PageKey): { locale: Locale; path: string }[] {
  return ENABLED_LOCALES.map((locale) => ({ locale, path: pathFor(locale, page) }));
}
