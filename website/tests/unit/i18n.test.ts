import { describe, expect, it } from "vitest";
import { dropDay, escapeHtml, longest, useI18n } from "../../src/i18n";

describe("formatting for each language", () => {
  it("formats numbers the language's way", () => {
    expect(useI18n("en-US").num(115000)).toBe("115,000");
    expect(useI18n("de").num(0.3)).toBe("0,3");
    expect(useI18n("ru").num(115000).replace(/\s/g, " ")).toBe("115 000");
  });

  it("keeps Western digits in Arabic", () => {
    const ar = useI18n("ar");
    expect(ar.intl).toBe("ar-u-nu-latn");
    expect(ar.num(128)).toBe("128");
    expect(ar.date("2026-12-03")).toMatch(/3.*2026/);
  });

  it("writes money short, and as one left-to-right piece in a right-to-left page", () => {
    expect(useI18n("en-US").money(5)).toBe("$5");
    const ar = useI18n("ar").money(5);
    expect(ar.startsWith("\u2066")).toBe(true);
    expect(ar.endsWith("\u2069")).toBe(true);
    expect(ar).not.toContain("\u200f");
  });

  it("formats months, dates and the month after 'since'", () => {
    const en = useI18n("en-US");
    expect(en.month("2026-12-18")).toBe("December\u00a02026");
    expect(en.date("2026-12-03")).toBe("December 3,\u00a02026");
    expect(en.sinceMonth("2026-12-01")).toBe("December\u00a02026");
    const ru = useI18n("ru");
    expect(ru.sinceMonth("2026-12-01")).toMatch(/^декабря 2026\u00a0г\.$/);
    expect(useI18n("zh-Hans").sinceMonth("2026-12-01")).toBe("2026年12月");
  });

  it("writes a day with its month and no year", () => {
    expect(useI18n("en-US").day("2026-12-03")).toBe("December 3");
    expect(useI18n("ru").day("2026-12-03")).toBe("3 декабря");
    expect(useI18n("ja").day("2026-12-03")).toBe("12月3日");
    expect(useI18n("ar").day("2026-12-03")).toMatch(/^3\s/);
  });

  it("fills values and leaves unknown ones alone", () => {
    const en = useI18n("en-US");
    expect(en.fill("{n} of {all}", { n: 1, all: 8 })).toBe("1 of 8");
    expect(en.fill("{lines} lines", { lines: 115000 })).toBe("115,000 lines");
    expect(en.fill("{missing}")).toBe("{missing}");
  });

  it("makes safe HTML with bold, values and line breaks", () => {
    const en = useI18n("en-US");
    expect(en.rich("**Fast** <b> {x}\nnext", { x: "<i>" })).toBe(
      "<b>Fast</b> &lt;b&gt; &lt;i&gt;<br>next",
    );
    expect(en.rich("{gone}")).toBe("{gone}");
    expect(escapeHtml(`a & "b"`)).toBe("a &amp; &quot;b&quot;");
  });
});

describe("the longest unbreakable run", () => {
  it("counts letters of the longest word, joined words as one", () => {
    expect(longest("Any doubt means no.")).toBe(5);
    expect(longest(["No\u00a0card. No\u00a0phone.", "Just a\u00a0smile."])).toBe(9);
    expect(longest("")).toBe(1);
  });

  it("lets Chinese and Japanese break between characters", () => {
    expect(longest("试试骗过它。")).toBe(3.2);
    expect(longest("用 Kotlin 编写。")).toBe(6);
    expect(longest("Celesteなら")).toBe(7);
  });
});

describe("a date without its day", () => {
  const part = (type: Intl.DateTimeFormatPartTypes, value: string) => ({ type, value });

  it("drops the day and the mark after it", () => {
    expect(
      dropDay([
        part("day", "1"),
        part("literal", ". "),
        part("month", "Dezember"),
        part("literal", " "),
        part("year", "2026"),
      ]),
    ).toBe("Dezember 2026");
  });

  it("drops a day at the end, and keeps a date that has none", () => {
    expect(dropDay([part("month", "December"), part("literal", " "), part("day", "1")])).toBe(
      "December",
    );
    expect(dropDay([part("month", "December"), part("literal", " "), part("year", "2026")])).toBe(
      "December 2026",
    );
  });
});
