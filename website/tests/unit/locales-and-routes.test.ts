import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES, chipLabel, getLocale } from "../../src/i18n/locales";
import { NAV_PAGES, PAGES, alternates, pathFor, routeParam, slugOf } from "../../src/i18n/routes";
import { EXTRA_FONT_VARIABLE } from "../../src/config/font-vars";

describe("languages", () => {
  it("are the nine of the mockup's menu in its order, and Hindi after them", () => {
    expect(LOCALES.map((l) => l.code)).toEqual([
      "en-US",
      "es-419",
      "pt-BR",
      "fr",
      "de",
      "ru",
      "zh-Hans",
      "ja",
      "ar",
      "hi",
    ]);
  });

  it("have unique codes and prefixes; only the default has none", () => {
    expect(new Set(LOCALES.map((l) => l.code)).size).toBe(LOCALES.length);
    expect(new Set(LOCALES.map((l) => l.prefix)).size).toBe(LOCALES.length);
    expect(LOCALES.filter((l) => l.prefix === "").map((l) => l.code)).toEqual([DEFAULT_LOCALE]);
  });

  it("write right to left only in Arabic, with Western digits", () => {
    expect(LOCALES.filter((l) => l.dir === "rtl").map((l) => l.code)).toEqual(["ar"]);
    expect(getLocale("ar")).toMatchObject({ intl: "ar-u-nu-latn" });
  });

  it("ask only for fonts the site knows", () => {
    for (const l of LOCALES) for (const f of l.fonts) expect(EXTRA_FONT_VARIABLE[f]).toBeTruthy();
  });

  it("refuse an unknown code and shorten labels for the chip", () => {
    expect(() => getLocale("xx" as never)).toThrow(/Unknown locale/);
    expect(chipLabel(getLocale("en-US"))).toBe("English");
    expect(chipLabel(getLocale("de"))).toBe("Deutsch");
  });
});

describe("routes", () => {
  it("keep English slugs in every language", () => {
    expect(slugOf("how")).toBe("how-it-works");
    expect(() => slugOf("nope" as never)).toThrow(/Unknown page/);
  });

  it("build paths with a trailing slash", () => {
    expect(pathFor("en-US", "home")).toBe("/");
    expect(pathFor("ar", "security")).toBe("/ar/security/");
    expect(pathFor(getLocale("ru"), "how")).toBe("/ru/how-it-works/");
  });

  it("give the route parameter, empty for the root", () => {
    expect(routeParam(getLocale("en-US"), "home")).toBeUndefined();
    expect(routeParam(getLocale("ja"), "inside")).toBe("ja/inside");
  });

  it("list a page in every enabled language", () => {
    const alt = alternates("contact");
    expect(alt).toHaveLength(LOCALES.length);
    expect(alt.map((a) => a.path)).toContain("/zh/contact/");
    expect(NAV_PAGES.every((p) => PAGES.some((page) => page.key === p))).toBe(true);
  });
});
