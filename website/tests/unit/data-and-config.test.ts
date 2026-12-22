import { statSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../src/i18n/dict/en-US";
import { FORM } from "../../src/config/form";
import { VIDEO } from "../../src/config/video";
import { CV_URL, EMAILS, LINKS, PRIMARY_EMAIL, TOPICS } from "../../src/data/contact";
import * as facts from "../../src/data/facts";
import { GALLERY, placesWithPhotos } from "../../src/data/gallery";
import { JOURNAL, WORK } from "../../src/data/journal";
import { barcode } from "../../src/lib/barcode";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

describe("facts", () => {
  it("each keep a source and the date of the count", () => {
    const all = Object.entries(facts).filter(
      ([, v]) => typeof v === "object" && v !== null && "value" in v,
    ) as [string, facts.Fact<unknown>][];
    expect(all.length).toBeGreaterThan(5);
    for (const [name, fact] of all) {
      expect(fact.source, name).not.toBe("");
      expect(fact.date, name).toMatch(ISO);
    }
    expect(facts.STATUS_DATE).toMatch(ISO);
  });

  it("say nothing about how long snapshots are kept", () => {
    expect(Object.keys(facts).some((k) => /SNAPSHOT/i.test(k))).toBe(false);
  });
});

describe("the journal", () => {
  it("has a dated entry for every text, the oldest first, as a receipt prints it", () => {
    expect(JOURNAL).toHaveLength(en.journal.entries.length);
    for (const day of JOURNAL) {
      // The talks before the first commit have a month and no day.
      expect(day.date).toMatch(day === JOURNAL[0] ? /^\d{4}-\d{2}$/ : ISO);
      expect(day.source).not.toBe("");
      expect(day.lines).toBeGreaterThanOrEqual(0);
    }
    const dates = JOURNAL.map((d) => d.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it("ends with the lines that the languages have together", () => {
    const whole = Object.values(facts.LINES.value).reduce((sum, lines) => sum + lines, 0);
    expect(JOURNAL.at(-1)?.lines).toBe(Math.round(whole / 1000) * 1000);
    expect(JOURNAL.at(-1)?.date).toBe(facts.LINES.date);
  });

  it("has a bar for every day from the first commit to the last count", () => {
    const [first, last] = [JOURNAL[1], JOURNAL.at(-1)].map((d) => Date.parse(d?.date ?? ""));
    expect(WORK).toHaveLength(((last as number) - (first as number)) / 86_400_000 + 1);
    expect(WORK[0]).toBeGreaterThan(0);
    expect(WORK.at(-1)).toBeGreaterThan(0);

    const { bars, width } = barcode(WORK);
    expect(bars).toHaveLength(WORK.filter((n) => n > 0).length);
    bars.forEach((bar, i) => {
      const before = bars[i - 1];
      if (before) expect(bar.x).toBeGreaterThan(before.x + before.width + 2);
      expect(bar.width).toBeGreaterThanOrEqual(1);
    });
    const end = bars.at(-1);
    expect((end?.x ?? 0) + (end?.width ?? 0)).toBeCloseTo(width, 1);
  });
});

describe("a barcode", () => {
  it("draws a busier day wider and leaves the place of an idle one empty", () => {
    const { bars, width } = barcode([1, 0, 100], 2);
    expect(bars).toEqual([
      { x: 0, width: 1 },
      { x: 5, width: 8 },
    ]);
    expect(width).toBe(13);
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
