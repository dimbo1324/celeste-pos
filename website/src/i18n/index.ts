import { getDictionary } from "./dictionaries.ts";
import { type Locale, type LocaleCode, getLocale } from "./locales.ts";
import type { Dictionary } from "./types.ts";

export type Values = Record<string, string | number>;

/** Join the last two words with a no-break space: "2026 г." never splits. */
const keepTail = (s: string) => s.replace(/ (?=\S+$)/, "\u00a0");

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface I18n {
  locale: Locale;
  code: LocaleCode;
  /** The tag for Intl: `code`, or the locale's own (Arabic keeps Western digits). */
  intl: string;
  t: Dictionary;
  /** A number in the language's own format: 115,000 or 115 000. */
  num: (n: number, options?: Intl.NumberFormatOptions) => string;
  /** A whole amount of money: $5 or 5 $. */
  money: (amount: number, currency?: string) => string;
  /** Month and year from an ISO date: December 2026, декабрь 2026 г. */
  month: (iso: string) => string;
  /** A full date: December 3, 2026, 3 декабря 2026 г. */
  date: (iso: string) => string;
  /** The day and its month: December 3, 3 декабря. */
  day: (iso: string) => string;
  /** Month and year in the form that follows "since": December 2026, (с) декабря 2026 г. */
  sinceMonth: (iso: string) => string;
  /** A plain string with `{name}` values filled in. Numbers are formatted for the language. */
  fill: (template: string, values?: Values) => string;
  /** Safe HTML: escapes the text, then `**bold**`, `{name}` and `\n` line breaks. */
  rich: (template: string, values?: Values) => string;
}

/** A formatted date without its day and the mark that follows the day ("1 de", "1.", "1日"). */
export function dropDay(parts: readonly Intl.DateTimeFormatPart[]): string {
  const at = parts.findIndex((p) => p.type === "day");
  const kept =
    at < 0
      ? parts
      : parts.filter((_, i) => i !== at && !(i === at + 1 && parts[i]?.type === "literal"));
  return kept
    .map((p) => p.value)
    .join("")
    .trim();
}

export function useI18n(code: LocaleCode): I18n {
  const locale = getLocale(code);
  const t = getDictionary(code);
  const intl = ("intl" in locale ? locale.intl : undefined) ?? code;
  const num = (n: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(intl, options).format(n);
  const value = (v: string | number) => (typeof v === "number" ? num(v) : v);
  const fill = (template: string, values: Values = {}) =>
    template.replace(/\{(\w+)\}/g, (all, key: string) =>
      key in values ? value(values[key] as string | number) : all,
    );
  const rich = (template: string, values: Values = {}) =>
    escapeHtml(template)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\{(\w+)\}/g, (all, key: string) =>
        key in values ? escapeHtml(value(values[key] as string | number)) : all,
      )
      .replace(/\n/g, "<br>");
  return {
    locale,
    code,
    intl,
    t,
    num,
    money: (amount, currency = "USD") => {
      const text = new Intl.NumberFormat(intl, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
        maximumFractionDigits: 0,
      }).format(amount);
      // In a right-to-left page "5 US$" would come apart around its sign: keep it one LTR piece.
      return locale.dir === "rtl" ? `\u2066${text.replace(/\u200f/g, "")}\u2069` : text;
    },
    month: (iso) =>
      keepTail(
        new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" }).format(
          new Date(iso),
        ),
      ),
    date: (iso) =>
      keepTail(
        new Intl.DateTimeFormat(intl, {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(iso)),
      ),
    day: (iso) =>
      new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", timeZone: "UTC" }).format(
        new Date(iso),
      ),
    sinceMonth: (iso) => {
      // Format with the day, then drop the day: Intl then gives the month in the right case.
      const parts = new Intl.DateTimeFormat(intl, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).formatToParts(new Date(iso));
      return keepTail(dropDay(parts));
    },
    fill,
    rich,
  };
}

/** Chinese and Japanese characters and their punctuation: a line may break between any two. */
const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/u;
/**
 * How many Latin letters wide the narrowest piece of CJK text that cannot break is: a character
 * and the punctuation that may not start a line, each about 1.6 Latin letters wide.
 */
const CJK_PIECE = 3.2;

/**
 * The longest run of a text that cannot break (words joined by no-break spaces count as one), in
 * Latin letters. Big headings use it to stay within their column in any language: see `.fit` in
 * global.css. Chinese and Japanese break between characters, so only their Latin words are long.
 */
export function longest(text: string | readonly string[]): number {
  const all = typeof text === "string" ? [text] : text;
  let most = 1;
  for (const word of all.flatMap((t) => t.split(/[ \n]+/))) {
    let run = 0;
    for (const char of word) {
      if (CJK.test(char)) {
        most = Math.max(most, run, CJK_PIECE);
        run = 0;
      } else run += 1;
    }
    most = Math.max(most, run);
  }
  return most;
}

export { escapeHtml };
