import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANGS, MODELS, STEPS, TYPE_ERROR } from "../../src/data/langs";
import { DICTIONARIES } from "../../src/i18n/dictionaries";
import { ENABLED_LOCALES } from "../../src/i18n/locales";
import { columns, tokens, wrap } from "../../src/lib/code";
import { settle, slideAt, stopOf } from "../../src/lib/slides";

const KINDS = (line: string) =>
  tokens(line)
    .filter(([, text]) => text.trim())
    .map(([kind, text]) => `${kind}:${text}`);

describe("the colours of a line of code", () => {
  it("gives the line back when its parts are joined", () => {
    for (const { wide, slim } of LANGS)
      for (const line of [...wide, ...slim])
        expect(
          tokens(line)
            .map(([, text]) => text)
            .join(""),
        ).toBe(line);
    expect(tokens("")).toEqual([]);
  });

  it("knows a word of the language, a type, a call, a text and a sign", () => {
    expect(KINDS("func Pay(face Face) error {")).toEqual([
      "word:func",
      "call:Pay",
      "sign:(",
      "plain:face",
      "type:Face",
      "sign:)",
      "plain:error",
      "sign:{",
    ]);
    expect(KINDS("@Composable")).toEqual(["call:@Composable"]);
    expect(KINDS('raise ValueError("not ours")')).toEqual([
      "word:raise",
      "call:ValueError",
      "sign:(",
      'text:"not ours"',
      "sign:)",
    ]);
  });

  it("knows the words of all four languages", () => {
    for (const word of ["defer", "when", "readonly", "def"])
      expect(tokens(`${word} x`)[0]).toEqual(["word", word]);
  });

  it("does not stumble over a text that is not closed", () => {
    expect(KINDS('const a = "b')).toEqual(["word:const", "plain:a", "sign:=", 'text:"', "plain:b"]);
  });
});

describe("a comment in the editor", () => {
  it("counts a Chinese sign for two columns and no stars of the bold", () => {
    expect(columns("abc")).toBe(3);
    expect(columns("**ab** c")).toBe(4);
    expect(columns("支付")).toBe(4);
    expect(columns("Go 语言。")).toBe(9);
  });

  it("gives the vowels over and under the letters of Hindi no column", () => {
    expect(columns("मुस्कान")).toBe(5);
    expect(columns("// हाँ")).toBe(5);
  });

  it("breaks between words, never wider than it may be", () => {
    const text = "All three checks run at once, and none of them waits for another.";
    const lines = wrap(text, 24, "en-US");
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) expect(columns(line)).toBeLessThanOrEqual(24);
    expect(lines.join(" ")).toBe(text);
    expect(wrap("Short.", 24, "en-US")).toEqual(["Short."]);
  });

  it("keeps a word that is longer than the line whole", () => {
    expect(wrap("a Datenschutzgrundverordnung b", 10, "de")).toEqual([
      "a",
      "Datenschutzgrundverordnung",
      "b",
    ]);
  });

  it("begins no line with a closing sign in Chinese and Japanese", () => {
    const zh = "三项检查同时进行，谁也不用等谁，全部通过才会扣款。";
    const ja = "三つの確認は同時に進みます。ひとつでも通らなければ、支払いは行われません。";
    for (const [text, language] of [
      [zh, "zh-Hans"],
      [ja, "ja"],
    ] as const)
      for (let width = 12; width < 40; width++) {
        const lines = wrap(text, width, language);
        expect(lines.join("")).toBe(text);
        for (const line of lines) expect(line).not.toMatch(/^[，。、！？）」]/);
      }
  });
});

describe("the samples of the languages", () => {
  it("come in the order of the film", () => {
    expect(LANGS.map((lang) => lang.id)).toEqual(["go", "kotlin", "typescript", "python"]);
  });

  it("fit their editors, and hold one place for the comment of the dictionary", () => {
    for (const { id, wide, slim } of LANGS)
      for (const [code, most] of [
        [wide, 64],
        [slim, 38],
      ] as const) {
        for (const line of code) expect(line.length, `${id}: ${line}`).toBeLessThanOrEqual(most);
        expect(
          code.filter((line) => line.trim() === "{inner}"),
          id,
        ).toHaveLength(1);
      }
  });

  it("say the same on a phone and on a computer: every state, every check, the same mistake", () => {
    const of = (id: string) => LANGS.find((lang) => lang.id === id);
    const states = (code: readonly string[] = []) =>
      code.flatMap((line) => line.match(/^\s+is (\w+)/)?.[1] ?? []);
    expect(states(of("kotlin")?.slim)).toEqual(states(of("kotlin")?.wide));
    expect(states(of("kotlin")?.wide)).toHaveLength(6);
    for (const code of [of("go")?.wide, of("go")?.slim])
      expect(code?.filter((line) => /\.Go\(/.test(line))).toHaveLength(3);
    // The context of a group is dead once it has waited: the bank must be asked with that of the payment.
    for (const code of [of("go")?.wide.join("\n"), of("go")?.slim.join("\n")]) {
      expect(code).toContain(", gctx := errgroup.WithContext(ctx)");
      expect(code).toMatch(/Wait\(\)[\s\S]+Charge\(ctx, p\)/);
    }
    // The scene of TypeScript finds the step with the mistake by these words (langs/Shot.astro).
    for (const code of [of("typescript")?.wide, of("typescript")?.slim])
      expect(code?.filter((line) => line.includes('"smile", answer: "yes"'))).toHaveLength(1);
    expect(of("typescript")?.wide.join()).toContain(STEPS.map((step) => `"${step}"`).join(" | "));
    expect(TYPE_ERROR).toContain('"maybe"');
    expect(of("python")?.run?.prints).toHaveLength(MODELS.length);
  });

  it("hang their emblems in four different corners", () => {
    expect(new Set(LANGS.map(({ corner }) => `${corner.y} ${corner.x}`)).size).toBe(4);
    for (const file of ["gopher", "gopher-head", "kodee", "kotlin", "typescript", "python"])
      expect(existsSync(`src/assets/langs/${file}.svg`), file).toBe(true);
  });

  it("have their comments in every language of the site, each on a line of the wide editor", () => {
    for (const { code } of ENABLED_LOCALES)
      for (const { id, comment, wide } of LANGS) {
        const own = DICTIONARIES[code].langs[id];
        expect(own.does, `${code} ${id}`).toHaveLength(3);
        const inset = wide.find((line) => line.includes("{inner}"))?.indexOf("{") ?? 0;
        for (const note of own.notes)
          expect(columns(note) + comment.length + 1, `${code} ${id}: ${note}`).toBeLessThanOrEqual(
            64,
          );
        expect(
          columns(own.inner) + inset + comment.length + 1,
          `${code} ${id}: ${own.inner}`,
        ).toBeLessThanOrEqual(64);
      }
  });
});

describe("a scroll that moves the shots sideways", () => {
  it("begins with the first shot, ends with the last and never goes back", () => {
    for (const count of [2, 3, 4]) {
      expect(slideAt(0, count)).toBe(0);
      expect(slideAt(1, count)).toBe(count - 1);
      expect(slideAt(-3, count)).toBe(0);
      expect(slideAt(9, count)).toBe(count - 1);
      let last = 0;
      for (let u = 0; u <= 1; u += 0.002) {
        const place = slideAt(u, count);
        expect(place).toBeGreaterThanOrEqual(last);
        last = place;
      }
    }
  });

  it("stands at every shot for a while: there it can be read", () => {
    for (let i = 0; i < 4; i++) {
      const u = stopOf(i, 4);
      expect(slideAt(u, 4)).toBeCloseTo(i, 9);
      expect(slideAt(u + 0.03, 4)).toBeCloseTo(i, 9);
    }
    for (let i = 1; i < 4; i++) expect(stopOf(i, 4)).toBeGreaterThan(stopOf(i - 1, 4));
    expect(stopOf(-1, 4)).toBe(stopOf(0, 4));
  });

  it("finishes a change the way the person was going, and leaves a standing shot alone", () => {
    expect(settle(1.3, true)).toBe(2);
    expect(settle(1.8, false)).toBe(1);
    for (const still of [0, 1.0005, 1.9995, 3]) expect(settle(still, true)).toBeNull();
  });
});
