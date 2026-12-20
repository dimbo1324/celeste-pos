import type { ExtraFont } from "../config/font-vars.ts";

/**
 * Every language the site can speak, in menu order.
 *
 * To turn a language on: fill its dictionary in `src/i18n/dict/<code>.ts` and set `enabled: true`.
 * Routes, the language menu, hreflang links and the sitemap are built from this list; components
 * never change. A language whose script needs its own font names a font package in `fonts`
 * (see `src/config/fonts.ts`); install that package when you switch the language on. A language
 * written from right to left says so in `dir`: the page then mirrors (see `[dir="rtl"]` rules).
 */

export type NameOrder = "given-first" | "family-first";

export interface LocaleDef {
  /** BCP 47 tag: `lang`, `hreflang` and `Intl` use it as is. */
  readonly code: string;
  readonly enabled: boolean;
  /** The URL prefix: "" for the default language at `/`, otherwise `/<prefix>/`. */
  readonly prefix: string;
  /** The name in the language menu, in the language itself. Never a flag. */
  readonly label: string;
  /** The short form on the menu button. */
  readonly short: string;
  /** Open Graph locale. */
  readonly og: string;
  /** Order of the name fields in the form. */
  readonly nameOrder: NameOrder;
  /** Scale of the main headline against English, for languages with longer or wider words. */
  readonly heroScale: number;
  /** Size of the main headline on a phone, as a share of the column: at any width it takes three rows,
   * and with a hair more its last word would fall to a fourth. */
  readonly heroPhone: number;
  /** Subsets of Geologica worth preloading for this language. */
  readonly preload: readonly ("latin" | "latin-ext" | "cyrillic")[];
  /** Extra font families from `src/config/fonts.ts`, loaded on this language only. */
  readonly fonts: readonly ExtraFont[];
  /** Direction of the script: `dir` of the page. */
  readonly dir: "ltr" | "rtl";
  /** The tag numbers and dates are formatted with, when it is not `code`. */
  readonly intl?: string;
}

export const LOCALES = [
  {
    code: "en-US",
    enabled: true,
    prefix: "",
    label: "English (US)",
    short: "EN",
    og: "en_US",
    nameOrder: "given-first",
    heroScale: 1,
    heroPhone: 0.156,
    preload: ["latin"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "es-419",
    enabled: true,
    prefix: "es",
    label: "Español (Latinoamérica)",
    short: "ES",
    og: "es_LA",
    nameOrder: "given-first",
    heroScale: 0.9,
    heroPhone: 0.125,
    preload: ["latin"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "pt-BR",
    enabled: true,
    prefix: "pt",
    label: "Português (Brasil)",
    short: "PT",
    og: "pt_BR",
    nameOrder: "given-first",
    heroScale: 0.93,
    heroPhone: 0.146,
    preload: ["latin"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "fr",
    enabled: true,
    prefix: "fr",
    label: "Français",
    short: "FR",
    og: "fr_FR",
    nameOrder: "given-first",
    heroScale: 0.95,
    heroPhone: 0.128,
    preload: ["latin"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "de",
    enabled: true,
    prefix: "de",
    label: "Deutsch",
    short: "DE",
    og: "de_DE",
    nameOrder: "given-first",
    heroScale: 0.9,
    heroPhone: 0.131,
    preload: ["latin"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "ru",
    enabled: true,
    prefix: "ru",
    label: "Русский",
    short: "RU",
    og: "ru_RU",
    nameOrder: "given-first",
    heroScale: 0.84,
    heroPhone: 0.129,
    preload: ["latin", "cyrillic"],
    fonts: [],
    dir: "ltr",
  },
  {
    code: "zh-Hans",
    enabled: true,
    prefix: "zh",
    label: "简体中文",
    short: "中文",
    og: "zh_CN",
    nameOrder: "family-first",
    heroScale: 0.97,
    heroPhone: 0.139,
    preload: ["latin"],
    fonts: ["noto-sans-sc"],
    dir: "ltr",
  },
  {
    code: "ja",
    enabled: true,
    prefix: "ja",
    label: "日本語",
    short: "日本語",
    og: "ja_JP",
    nameOrder: "family-first",
    heroScale: 0.76,
    heroPhone: 0.13,
    preload: ["latin"],
    fonts: ["noto-sans-jp"],
    dir: "ltr",
  },
  {
    code: "ar",
    enabled: true,
    prefix: "ar",
    label: "العربية",
    short: "عربي",
    og: "ar_AR",
    nameOrder: "given-first",
    heroScale: 0.92,
    heroPhone: 0.132,
    preload: ["latin"],
    fonts: ["noto-sans-arabic"],
    dir: "rtl",
    // Western digits, as most Arabic sites about technology write them, in every browser.
    intl: "ar-u-nu-latn",
  },
] as const satisfies readonly LocaleDef[];

export type Locale = (typeof LOCALES)[number];
export type LocaleCode = Locale["code"];
export type EnabledLocaleCode = Extract<Locale, { enabled: true }>["code"];

export const DEFAULT_LOCALE: LocaleCode = "en-US";

export const ENABLED_LOCALES: readonly Locale[] = LOCALES.filter((l) => l.enabled);

export function getLocale(code: LocaleCode): Locale {
  const locale = LOCALES.find((l) => l.code === code);
  if (!locale) throw new Error(`Unknown locale "${code}"`);
  return locale;
}

/** The menu name without the region in brackets: "English (US)" becomes "English". */
export function chipLabel(locale: Locale): string {
  return locale.label.replace(/\s*\(.*\)\s*$/, "");
}
