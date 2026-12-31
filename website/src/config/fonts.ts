/**
 * Font families for Astro's font API. All files are served from the site itself (SIL OFL fonts),
 * never from a third-party server.
 *
 * Geologica (text) and JetBrains Mono (code) live in `src/assets/fonts`. Chinese, Japanese, Arabic
 * and Hindi need families that come as npm packages together with their language: when a language
 * with `fonts: ["noto-sans-sc"]` is enabled, run `npm install @fontsource-variable/noto-sans-sc`
 * and the family is registered here by itself, loaded only on that language.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fontProviders } from "astro/config";
import { ENABLED_LOCALES } from "../i18n/locales.ts";
import { EXTRA_FONT_VARIABLE, type ExtraFont, GEOLOGICA_SUBSETS } from "./font-vars.ts";

const LATIN =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const LATIN_EXT =
  "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";
const CYRILLIC = "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116";
const CYRILLIC_EXT = "U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F";

type Subset = [name: string, range: string];

const RANGES = {
  latin: LATIN,
  "latin-ext": LATIN_EXT,
  cyrillic: CYRILLIC,
  "cyrillic-ext": CYRILLIC_EXT,
};

function nonEmpty<T>(items: T[], what: string): [T, ...T[]] {
  const [first, ...rest] = items;
  if (first === undefined) throw new Error(`No font files found for ${what}`);
  return [first, ...rest];
}

function localFamily(
  name: string,
  cssVariable: string,
  dir: string,
  file: string,
  subsets: Subset[],
  fallbacks: string[],
) {
  return {
    provider: fontProviders.local(),
    name,
    cssVariable,
    fallbacks,
    weights: ["100 900"] as [string],
    styles: ["normal"] as ["normal"],
    options: {
      variants: nonEmpty(
        subsets.map(([subset, range]) => ({
          src: [`./src/assets/fonts/${dir}/${file.replace("{subset}", subset)}`] as [string],
          weight: "100 900",
          style: "normal" as const,
          display: "swap" as const,
          unicodeRange: [range] as [string],
        })),
        name,
      ),
    },
  };
}

/** The files of a CJK package: numbered slices of the whole script. */
const CJK_SLICES = /-\d+-wght-normal\.woff2$/;

/**
 * npm packages of the families a language may ask for in `LocaleDef.fonts`. `files` picks the
 * slices that are needed: all of a CJK family, only the own script of Noto Sans Arabic and Noto Sans
 * Devanagari (their Latin letters stay Geologica's).
 */
const PACKAGES: Record<
  ExtraFont,
  { pkg: string; name: string; cssVariable: string; files: RegExp }
> = {
  "noto-sans-sc": {
    pkg: "@fontsource-variable/noto-sans-sc",
    name: "Noto Sans SC",
    cssVariable: EXTRA_FONT_VARIABLE["noto-sans-sc"],
    files: CJK_SLICES,
  },
  "noto-sans-jp": {
    pkg: "@fontsource-variable/noto-sans-jp",
    name: "Noto Sans JP",
    cssVariable: EXTRA_FONT_VARIABLE["noto-sans-jp"],
    files: CJK_SLICES,
  },
  "noto-sans-arabic": {
    pkg: "@fontsource-variable/noto-sans-arabic",
    name: "Noto Sans Arabic",
    cssVariable: EXTRA_FONT_VARIABLE["noto-sans-arabic"],
    files: /-arabic-wght-normal\.woff2$/,
  },
  "noto-sans-devanagari": {
    pkg: "@fontsource-variable/noto-sans-devanagari",
    name: "Noto Sans Devanagari",
    cssVariable: EXTRA_FONT_VARIABLE["noto-sans-devanagari"],
    files: /-devanagari-wght-normal\.woff2$/,
  },
};

/** A Fontsource variable package as a local family: every unicode-range slice of its `index.css`. */
function packageFamily(key: ExtraFont, forLocale: string) {
  const { pkg, name, cssVariable, files } = PACKAGES[key];
  const require = createRequire(import.meta.url);
  let root: string;
  try {
    root = dirname(require.resolve(`${pkg}/package.json`));
  } catch {
    throw new Error(
      `The language "${forLocale}" is enabled and needs the font ${name}. Install it: npm install ${pkg}`,
    );
  }
  const css = readFileSync(join(root, "index.css"), "utf8");
  const variants = [...css.matchAll(/url\(\.\/files\/([^)]+)\)[^}]*?unicode-range:\s*([^;]+);/gs)]
    .filter((m) => files.test(m[1] ?? ""))
    .map((m) => ({
      src: [`${pkg}/files/${m[1]}`] as [string],
      weight: "100 900",
      style: "normal" as const,
      display: "swap" as const,
      unicodeRange: [String(m[2]).trim()] as [string],
    }));
  return {
    provider: fontProviders.local(),
    name,
    cssVariable,
    // No fallbacks: pages put Geologica after this family, for the Latin letters.
    fallbacks: [] as string[],
    weights: ["100 900"] as [string],
    styles: ["normal"] as ["normal"],
    options: { variants: nonEmpty(variants, pkg) },
  };
}

export function fontFamilies() {
  const extra = new Map<ExtraFont, string>();
  for (const locale of ENABLED_LOCALES)
    for (const font of locale.fonts) extra.set(font, locale.code);
  return [
    localFamily(
      "Geologica",
      "--font-geologica",
      "geologica",
      "geologica-{subset}-wght-normal.woff2",
      GEOLOGICA_SUBSETS.map((subset) => [subset, RANGES[subset]] as Subset),
      ["sans-serif"],
    ),
    localFamily(
      "JetBrains Mono",
      "--font-jetbrains-mono",
      "jetbrains-mono",
      "jetbrains-mono-{subset}-wght-normal.woff2",
      [
        ["latin", LATIN],
        ["latin-ext", LATIN_EXT],
        ["cyrillic", CYRILLIC],
      ],
      ["monospace"],
    ),
    ...[...extra].map(([key, locale]) => packageFamily(key, locale)),
  ];
}
