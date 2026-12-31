import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { type Page, expect } from "@playwright/test";
import { LANGS, PAGES, ready, savesTraffic, test, writeLetter } from "./helpers";

/** What Cloudflare Pages takes by drag and drop on the free plan (checked 2026-12-19). */
const MAX_FILES = 1000;
const MAX_BYTES = 25 * 1024 * 1024;

const DIST = "dist";
const files = () =>
  readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).replaceAll("\\", "/").slice(DIST.length));

test.describe("the folder that goes to the host", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "it looks at files, not at a screen");
  });

  test("fits the host and carries nothing but the site", () => {
    const all = files();
    expect(all.length).toBeLessThanOrEqual(MAX_FILES);
    for (const f of all) expect(statSync(DIST + f).size, f).toBeLessThanOrEqual(MAX_BYTES);
    expect(all.filter((f) => /\.(map|ts|astro|md|env|pem|key)$|\/\.|Thumbs\.db/i.test(f))).toEqual(
      [],
    );
    for (const f of ["/_headers", "/404.html", "/robots.txt", "/sw.js", "/favicon.ico"])
      expect(all).toContain(f);
    for (const lang of LANGS) expect(all).toContain(`/${lang.prefix}site.webmanifest`);
    for (const lang of LANGS)
      for (const page of PAGES) expect(all).toContain(`/${lang.prefix}${page}index.html`);
  });

  test("has no link or file address that leads nowhere", () => {
    const lost = new Set<string>();
    for (const page of files().filter((f) => f.endsWith(".html"))) {
      const html = readFileSync(DIST + page, "utf8");
      const found = [
        ...[...html.matchAll(/\s(?:href|src|poster)="([^"]*)"/g)].map((m) => m[1] ?? ""),
        ...[...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) =>
          (m[1] ?? "").split(",").map((s) => s.trim().split(/\s+/)[0] ?? ""),
        ),
      ];
      for (const address of found) {
        if (!address.startsWith("/")) continue;
        const path = decodeURIComponent(address.split(/[?#]/)[0] ?? "");
        // A page is a folder and its address ends with a slash: the host would redirect otherwise.
        const file = path.endsWith("/") ? `${path}index.html` : path;
        if (!existsSync(DIST + file) || !statSync(DIST + file).isFile())
          lost.add(`${page} -> ${address}`);
      }
    }
    expect([...lost]).toEqual([]);
  });

  test("shows no phone number, no WhatsApp and no address of a computer", () => {
    for (const f of files().filter((f) => /\.(html|js|css|txt|xml|webmanifest)$/.test(f))) {
      const text = readFileSync(DIST + f, "utf8");
      expect(
        text.match(/href="tel:|wa\.me\/|whatsapp:|127\.0\.0\.1|[A-Z]:[\\/]Users/i),
        f,
      ).toBeNull();
    }
  });

  test("is either wholly closed to search engines or wholly open", () => {
    const pages = files().filter((f) => f.endsWith("/index.html"));
    const robots = readFileSync(`${DIST}/robots.txt`, "utf8");
    const open = /^Allow: \/$/m.test(robots);
    const site = /^Sitemap: (https:\/\/[^/\s]+)\/sitemap\.xml$/m.exec(robots)?.[1];
    expect(existsSync(`${DIST}/sitemap.xml`)).toBe(open);
    expect(Boolean(site)).toBe(open);
    for (const page of pages) {
      const html = readFileSync(DIST + page, "utf8");
      const address = page.slice(0, -"index.html".length);
      expect(/<meta name="robots" content="noindex/.test(html), page).toBe(!open);
      const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
      expect(canonical, page).toBe(open ? `${site}${address}` : undefined);
      // Every language and the default one.
      expect(html.match(/<link rel="alternate" hreflang=/g) ?? [], page).toHaveLength(
        open ? LANGS.length + 1 : 0,
      );
      const image = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
      if (open) expect(existsSync(DIST + (image ?? "").slice(site?.length)), page).toBe(true);
      else expect(image, page).toBeUndefined();
    }
  });
});

/** Collects what the Content Security Policy would have blocked, from the first line of a page. */
async function watchPolicy(page: Page): Promise<string[]> {
  const blocked: string[] = [];
  await page.exposeFunction("notePolicy", (what: string) => blocked.push(what));
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { notePolicy: (s: string) => void }).notePolicy(
        `${e.effectiveDirective}: ${e.blockedURI} at ${location.pathname}`,
      ),
    ),
  );
  return blocked;
}

test.describe("under the headers of the host", () => {
  test("the test server sends them", async ({ page }) => {
    const headers = (await page.goto("/"))?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(
      headers["content-security-policy-report-only"] ?? headers["content-security-policy"],
    ).toContain("default-src 'self'");
    expect((await page.request.get("/_headers")).status()).toBe(404);
  });

  for (const slug of [...PAGES, "ar/", "ja/", "hi/", "no-such-page/"])
    test(`the policy has nothing to block on /${slug}`, async ({ page }) => {
      const blocked = await watchPolicy(page);
      if (slug === "pay/") await savesTraffic(page);
      await page.goto(`/${slug}`);
      await ready(page);
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(400);
      expect(blocked).toEqual([]);
    });

  test("the policy has nothing to block in the form, and it is awake", async ({
    page,
    sentToFormspree,
  }) => {
    const blocked = await watchPolicy(page);
    await page.goto("/contact/");
    await ready(page);
    await writeLetter(page);
    await page.locator("[data-cf-send]").click();
    await expect(page.locator('[data-cf-panel="sent"]')).toBeVisible();
    expect(sentToFormspree).toHaveLength(1);
    expect(blocked).toEqual([]);
    // An address the policy does not know is named.
    await page.route("https://elsewhere.example/**", (route) => route.fulfill({ status: 204 }));
    await page.evaluate(() =>
      fetch("https://elsewhere.example/x", { mode: "no-cors" }).catch(() => {}),
    );
    await expect.poll(() => blocked[0]).toContain("connect-src: https://elsewhere.example");
  });

  test("the terminal mode gets its model, its engine and the camera", async ({ page }) => {
    const blocked = await watchPolicy(page);
    const loaded: string[] = [];
    page.on("response", (r) => {
      if (/\.(wasm|task)$/.test(new URL(r.url()).pathname)) loaded.push(`${r.status()} ${r.url()}`);
    });
    await page.goto("/how-it-works/");
    await ready(page);
    await page.locator("[data-open-terminal]").first().click();
    const mode = page.locator("dialog[data-tmode]");
    await expect(mode).toBeVisible();
    // 18 MB, and a busy computer.
    await expect.poll(() => loaded.length, { timeout: 40_000 }).toBeGreaterThanOrEqual(2);
    for (const answer of loaded) expect(answer).toMatch(/^200 http:\/\/127\.0\.0\.1/);
    await expect
      .poll(() =>
        page.evaluate(() =>
          navigator.mediaDevices.getUserMedia({ video: true }).then(
            (s) => (s.getTracks().forEach((t) => t.stop()), "camera"),
            (e: Error) => e.name,
          ),
        ),
      )
      .toBe("camera");
    await mode.locator("[data-tmode-close]").click();
    await expect(mode).toBeHidden();
    expect(blocked).toEqual([]);
  });
});
