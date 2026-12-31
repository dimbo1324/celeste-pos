import { describe, expect, it } from "vitest";
import en from "../../src/i18n/dict/en-US";
import {
  DICTIONARIES,
  assertComplete,
  getDictionary,
  missingKeys,
} from "../../src/i18n/dictionaries";
import { ENABLED_LOCALES, LOCALES, getLocale } from "../../src/i18n/locales";

type Tree = string | readonly Tree[] | { readonly [key: string]: Tree };

/** Every string of a dictionary with its path. */
function strings(tree: Tree, path = ""): [string, string][] {
  if (typeof tree === "string") return [[path, tree]];
  if (Array.isArray(tree)) return tree.flatMap((t, i) => strings(t, `${path}[${i}]`));
  return Object.entries(tree).flatMap(([k, v]) => strings(v as Tree, path ? `${path}.${k}` : k));
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Places where a language leaves a value out on purpose: a given name alone is too familiar. */
const DROPPED: Record<string, string[]> = {
  "zh-Hans": ["form.sent.title"],
  ja: ["form.sent.title"],
};

describe("dictionaries", () => {
  it("are complete for every enabled language", () => {
    expect(() => assertComplete()).not.toThrow();
    expect(() => assertComplete()).not.toThrow();
    expect(ENABLED_LOCALES).toHaveLength(10);
    for (const locale of ENABLED_LOCALES) expect(getDictionary(locale.code)).toBeTruthy();
  });

  it("name every missing string, and an empty one too", () => {
    expect(missingKeys({ a: "x", b: ["y", "z"] }, { a: "x", b: ["y"] })).toEqual(["b[1]"]);
    expect(missingKeys({ a: "x" }, { a: "  " })).toEqual(["a"]);
    expect(missingKeys({ a: { b: "x" } }, { a: "flat" })).toEqual(["a"]);
    expect(missingKeys({ a: ["x"] }, { a: "flat" })).toEqual(["a"]);
    expect(missingKeys(1, 2)).toEqual([]);
    expect(() => assertComplete([getLocale("de")], { de: { nav: { home: "Start" } } })).toThrow(
      /de misses \d+ string/,
    );
    expect(() => assertComplete([getLocale("de")], { de: DICTIONARIES.de })).not.toThrow();
  });

  it("spell Hindi one way: its own full stop, Western digits, a letter and its dot as two signs", () => {
    for (const [path, text] of strings(DICTIONARIES.hi as unknown as Tree)) {
      expect(text, path).not.toMatch(/[\u0900-\u097f][”)]*\.(?:\s|$)/);
      expect(text, path).not.toMatch(/[\u0966-\u096f]/);
      expect(text, path).toBe(text.normalize("NFC"));
    }
  });

  const reference = new Map(strings(en as unknown as Tree));

  for (const locale of LOCALES) {
    const dict = DICTIONARIES[locale.code] as unknown as Tree;
    const all = strings(dict);

    describe(locale.code, () => {
      it("has exactly the keys of English", () => {
        expect(all.map(([p]) => p).sort()).toEqual([...reference.keys()].sort());
      });

      it("keeps the values, the bold and the line breaks of English", () => {
        for (const [path, text] of all) {
          const source = reference.get(path) ?? "";
          if (!DROPPED[locale.code]?.includes(path))
            expect(placeholders(text), `${path}`).toEqual(placeholders(source));
          expect((text.match(/\*\*/g) ?? []).length, path).toBe(
            (source.match(/\*\*/g) ?? []).length,
          );
          expect((text.match(/\n/g) ?? []).length, path).toBe((source.match(/\n/g) ?? []).length);
        }
      });

      it("names Rust only in the journal, as history: the product is written in Go now", () => {
        for (const [path, text] of all)
          if (!path.startsWith("journal.entries")) expect(text, path).not.toMatch(/\bRust\b/i);
      });

      it("has no figure that would have to be counted anew every few weeks", () => {
        for (const [path, text] of all)
          if (/^(langs|inside|facts|footer)\./.test(path))
            expect(text.replace(/\{\w+\}/g, ""), path).not.toMatch(/\d{2}/);
      });

      it("has short words for the bar at the bottom of a phone", () => {
        for (const [path, text] of all)
          if (path.startsWith("dock.")) expect([...text].length, path).toBeLessThanOrEqual(10);
      });

      it("reads as a person wrote it: no em dashes, no machine typography", () => {
        for (const [path, text] of all) {
          expect(text, path).not.toMatch(/\u2014/);
          expect(text, path).not.toMatch(/\s\u2013\s/);
          expect(text, path).not.toMatch(/--|\.\.\./);
          expect(text, path).not.toMatch(/"/);
          expect(text, path).toBe(text.trim());
        }
      });
    });
  }
});
