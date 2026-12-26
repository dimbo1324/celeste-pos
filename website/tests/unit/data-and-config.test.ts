import { statSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../src/i18n/dict/en-US";
import { FORM } from "../../src/config/form";
import { VIDEO } from "../../src/config/video";
import { CV_URL, EMAILS, LINKS, PRIMARY_EMAIL, TOPICS } from "../../src/data/contact";
import * as facts from "../../src/data/facts";
import { GALLERY, placesWithPhotos } from "../../src/data/gallery";
import { HIDDEN_WORD, JOURNAL } from "../../src/data/journal";
import { SIGNS, barcode } from "../../src/lib/barcode";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

describe("facts", () => {
  it("each keep a source and the date of the check", () => {
    const all = Object.entries(facts) as [string, facts.Fact<unknown>][];
    expect(all.length).toBeGreaterThan(0);
    for (const [name, fact] of all) {
      expect(fact.source, name).not.toBe("");
      expect(fact.date, name).toMatch(ISO);
    }
  });

  it("say nothing about how long snapshots are kept", () => {
    expect(Object.keys(facts).some((k) => /SNAPSHOT/i.test(k))).toBe(false);
  });

  it("hold no figure that grows with the project: the site has to stay true for months", () => {
    expect(
      Object.keys(facts).filter((k) => /LINES|TESTS|SERVICES|MODELS|COUNT|SINCE/.test(k)),
    ).toEqual([]);
  });
});

describe("the journal", () => {
  it("has a dated entry for every text, the oldest first, as a receipt prints it", () => {
    expect(JOURNAL).toHaveLength(en.journal.entries.length);
    for (const day of JOURNAL) {
      // The talks before the first commit have a month and no day.
      expect(day.date).toMatch(day === JOURNAL[0] ? /^\d{4}-\d{2}$/ : ISO);
      expect(day.source).not.toBe("");
    }
    const dates = JOURNAL.map((d) => d.date);
    expect([...dates].sort()).toEqual(dates);
  });
});

describe("the barcode", () => {
  /** Reads a code back as a scanner does: the widths of its bars and spaces, sign by sign. */
  const read = ({ bars, width }: ReturnType<typeof barcode>) => {
    const widths = bars.flatMap(({ x, width: bar }, i) => {
      const next = bars[i + 1]?.x ?? width;
      return [bar, next - x - bar];
    });
    const signs: number[] = [];
    // The stop sign has a bar more than the others; it ends the code.
    for (let i = 0; i < widths.length - 8; i += 6)
      signs.push(SIGNS.indexOf(widths.slice(i, i + 6).join("")));
    return signs;
  };

  it("has the signs of the standard: each its own, eleven wide, with even bars", () => {
    expect(SIGNS).toHaveLength(107);
    expect(new Set(SIGNS).size).toBe(107);
    const wide = (sign: string, from = 0, step = 1) =>
      [...sign].reduce((sum, n, i) => sum + (i % step === from ? Number(n) : 0), 0);
    for (const sign of SIGNS.slice(0, -1)) {
      expect(wide(sign), sign).toBe(11);
      expect(wide(sign, 0, 2) % 2, sign).toBe(0);
    }
    expect(wide(SIGNS.at(-1) ?? "")).toBe(13);
  });

  it("says one word, begins and ends as it has to, and its check is right", () => {
    const signs = read(barcode(HIDDEN_WORD));
    const [start, ...rest] = signs;
    const check = rest.pop();
    expect(start).toBe(104);
    expect(rest.map((sign) => String.fromCharCode(sign + 32)).join("")).toBe(HIDDEN_WORD);
    const sum = rest.reduce((all, sign, i) => all + sign * (i + 1), 104);
    expect(check).toBe(sum % 103);
  });

  it("leaves a sign out that the standard does not know", () => {
    expect(barcode("\u0416").bars.length).toBeLessThan(barcode("A").bars.length);
  });
});

describe("the gallery", () => {
  it("has a photo and words for every place", () => {
    expect(GALLERY.length).toBeGreaterThan(0);
    expect(GALLERY.length).toBeLessThanOrEqual(en.gallery.items.length);
    for (const place of GALLERY) {
      expect(place.photo).toBeTruthy();
      expect(en.gallery.items[place.words]).toBeTruthy();
      expect(place.ratio).toBeGreaterThan(0);
      expect(Math.abs(place.tilt)).toBeLessThan(5);
    }
  });

  it("has its living pictures in public/media, small enough for a phone", () => {
    const alive = GALLERY.filter((place) => place.clip);
    expect(alive).toHaveLength(1);
    for (const { clip = "" } of alive) {
      expect(clip).toMatch(/^\/media\/[\w-]+\.mp4$/);
      expect(statSync(`public${clip}`).size).toBeLessThan(900 * 1024);
    }
  });
});

describe("photos of the gallery", () => {
  it("leave out a place whose file is missing, and keep its words in step", () => {
    const places = [
      { file: "01", ratio: 1, tilt: 0 },
      { file: "02", ratio: 1, tilt: 0 },
      { file: "03", ratio: 1, tilt: 0 },
    ];
    const found = {
      "../assets/gallery/01.jpg": { default: "a" },
      "../x/03.webp": { default: "c" },
    };
    expect(placesWithPhotos(places, found).map((p) => [p.file, p.words, p.photo])).toEqual([
      ["01", 0, "a"],
      ["03", 2, "c"],
    ]);
  });
});

describe("contacts", () => {
  it("are real addresses and never a phone number", () => {
    for (const email of EMAILS) expect(email).toMatch(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/);
    expect(PRIMARY_EMAIL).toBe(EMAILS[0]);
    for (const link of Object.values(LINKS)) expect(link.href).toMatch(/^https:\/\//);
    const text = JSON.stringify({ EMAILS, LINKS, CV_URL });
    expect(text).not.toMatch(/\+?\d[\d\s-]{7,}\d/);
  });

  it("offer the same topics the form names", () => {
    expect([...TOPICS].sort()).toEqual(Object.keys(en.form.topics).sort());
  });
});

describe("switches", () => {
  it("keep the form honest until it has an endpoint", () => {
    expect(["stub", "live"]).toContain(FORM.mode);
    if (FORM.mode === "live") expect(FORM.endpoint).toMatch(/^https:\/\//);
    expect(FORM.timeoutMs).toBeGreaterThan(1000);
  });

  it("derive the uploads playlist from the channel", () => {
    expect(VIDEO.embedUrl).toContain(VIDEO.channelId.replace(/^UC/, "UU"));
    expect(VIDEO.clip).toMatch(/^\/media\//);
  });
});

describe("the domain switch", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("keeps the site closed and unlinked without a domain", async () => {
    const site = await import("../../src/config/site");
    expect(site.SITE_URL).toBeNull();
    expect(site.INDEXABLE).toBe(false);
    expect(site.absoluteUrl("/")).toBeNull();
    const robots = await import("../../src/pages/robots.txt");
    const body = await (robots.GET({} as never) as Response).text();
    expect(body).toContain("Disallow: /");
    const sitemap = await import("../../src/pages/[sitemap].xml");
    expect(await sitemap.getStaticPaths({} as never)).toEqual([]);
  });

  it("opens the site, the sitemap and hreflang once there is one", async () => {
    vi.stubEnv("PUBLIC_SITE_URL", "https://celeste.example/some/path");
    vi.resetModules();
    const site = await import("../../src/config/site");
    expect(site.SITE_URL).toBe("https://celeste.example");
    expect(site.absoluteUrl("/ar/")).toBe("https://celeste.example/ar/");
    const robots = await import("../../src/pages/robots.txt");
    const body = await (robots.GET({} as never) as Response).text();
    expect(body).toContain("Sitemap: https://celeste.example/sitemap.xml");
    const sitemap = await import("../../src/pages/[sitemap].xml");
    expect(await sitemap.getStaticPaths({} as never)).toHaveLength(1);
    const xml = await (sitemap.GET({} as never) as Response).text();
    expect(xml).toContain("<loc>https://celeste.example/</loc>");
    expect(xml).toContain('hreflang="ar" href="https://celeste.example/ar/how-it-works/"');
    expect(xml).toContain("<loc>https://celeste.example/ru/privacy/</loc>");
    expect(xml).toContain("<loc>https://celeste.example/pay/</loc>");
    // Seven pages in nine languages.
    expect(xml.match(/<url>/g)).toHaveLength(63);
  });
});
