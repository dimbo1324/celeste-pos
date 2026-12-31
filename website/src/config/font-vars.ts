/** CSS variables of the extra font families a language may ask for in `LocaleDef.fonts`. */
export const EXTRA_FONT_VARIABLE = {
  "noto-sans-sc": "--font-noto-sans-sc",
  "noto-sans-jp": "--font-noto-sans-jp",
  "noto-sans-arabic": "--font-noto-sans-arabic",
  "noto-sans-devanagari": "--font-noto-sans-devanagari",
} as const;

export type ExtraFont = keyof typeof EXTRA_FONT_VARIABLE;

/** Subsets of Geologica, in the order its variants are declared (and listed by Astro's `fontData`). */
export const GEOLOGICA_SUBSETS = ["latin", "latin-ext", "cyrillic", "cyrillic-ext"] as const;
