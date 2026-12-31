import ar from "./dict/ar.ts";
import de from "./dict/de.ts";
import en from "./dict/en-US.ts";
import es from "./dict/es-419.ts";
import fr from "./dict/fr.ts";
import hi from "./dict/hi.ts";
import ja from "./dict/ja.ts";
import pt from "./dict/pt-BR.ts";
import ru from "./dict/ru.ts";
import zh from "./dict/zh-Hans.ts";
import {
  ENABLED_LOCALES,
  type EnabledLocaleCode,
  type Locale,
  type LocaleCode,
} from "./locales.ts";
import type { Dictionary, PartialDictionary } from "./types.ts";

/**
 * Every dictionary by language. TypeScript holds an enabled language to the full English shape:
 * switch one on with gaps and `npm run check` points at the missing keys. `assertComplete` below
 * does the same during `npm run build` and lists every missing string.
 */
type Registry = {
  readonly [K in LocaleCode]: K extends EnabledLocaleCode ? Dictionary : PartialDictionary;
};

export const DICTIONARIES = {
  "en-US": en,
  ru,
  "es-419": es,
  "pt-BR": pt,
  fr,
  de,
  "zh-Hans": zh,
  ja,
  ar,
  hi,
} satisfies Registry;

/** Paths of strings the reference has and `dict` lacks; arrays must keep the same length. */
export function missingKeys(reference: unknown, dict: unknown, path = ""): string[] {
  if (typeof reference === "string") {
    return typeof dict === "string" && dict.trim() !== "" ? [] : [path];
  }
  if (Array.isArray(reference)) {
    if (!Array.isArray(dict)) return [path];
    return reference.flatMap((item, i) => missingKeys(item, dict[i], `${path}[${i}]`));
  }
  if (reference && typeof reference === "object") {
    if (!dict || typeof dict !== "object") return [path];
    return Object.entries(reference).flatMap(([key, value]) =>
      missingKeys(value, (dict as Record<string, unknown>)[key], path ? `${path}.${key}` : key),
    );
  }
  return [];
}

let checked = false;

/**
 * Fails the build when an enabled language misses any string of the English dictionary. The
 * languages and dictionaries can be given, for a test; by default they are the site's own, and
 * then the check runs once.
 */
export function assertComplete(
  locales: readonly Locale[] = ENABLED_LOCALES,
  dictionaries: Readonly<Record<string, unknown>> = DICTIONARIES,
): void {
  const own = locales === ENABLED_LOCALES && dictionaries === DICTIONARIES;
  if (own && checked) return;
  const problems = locales
    .map((locale) => {
      const missing = missingKeys(en, dictionaries[locale.code]);
      return missing.length
        ? `  ${locale.code} misses ${missing.length} string(s):\n${missing.map((m) => `    - ${m}`).join("\n")}`
        : "";
    })
    .filter(Boolean);
  if (problems.length) {
    throw new Error(
      `Incomplete dictionaries in src/i18n/dict for enabled languages:\n${problems.join("\n")}\n` +
        "Fill the strings or switch the language off in src/i18n/locales.ts.",
    );
  }
  if (own) checked = true;
}

export function getDictionary(code: LocaleCode): Dictionary {
  assertComplete();
  return DICTIONARIES[code] as Dictionary;
}
