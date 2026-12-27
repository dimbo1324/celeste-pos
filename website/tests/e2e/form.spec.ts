/** The form on the contact page. How a phone asks its questions: steps.spec.ts. */
import { type Page, expect } from "@playwright/test";
import { qr, qrPath } from "../../src/lib/qr";
import { LANGS, LETTER, ready, test, writeLetter } from "./helpers";

test.describe("the contact form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact/");
    await ready(page);
  });

  test("names what is wrong and sends nothing", async ({ page, sentToFormspree }, info) => {
    test.skip(info.project.name !== "desktop", "a phone asks before it lets anybody send");
    await page.locator("[data-cf-send]").click();
    await expect(page.locator("[data-cf-summary]")).toBeVisible();
    await expect(page.locator('[data-field="given"] .error')).toBeVisible();
    await expect(page.locator('input[name="given"]')).toBeFocused();
    expect(sentToFormspree).toHaveLength(0);
  });

  test("sends the letter to the form service and says it is sent", async ({
    page,
    sentToFormspree,
  }) => {
    await writeLetter(page, { ...LETTER, topic: "invest" });
    await page.locator("[data-cf-send]").click();
    await expect(page.locator('[data-cf-panel="sent"]')).toBeVisible();
    await expect(page.locator("[data-cf-sent-title]")).toContainText("Anna");
    await expect(page.locator("[data-cf-sent-text]")).toContainText("anna@example.com");
    // One letter, in JSON, with what the visitor wrote.
    expect(sentToFormspree).toHaveLength(1);
    const request = sentToFormspree[0];
    expect(request?.method()).toBe("POST");
    expect(request?.url()).toBe("https://formspree.io/f/mqpbdrzw");
    expect(request?.headers().accept).toBe("application/json");
    const body = request?.postDataJSON() as Record<string, unknown>;
    expect(body).toMatchObject({
      topic: "invest",
      given: "Anna",
      family: "Silva",
      email: "anna@example.com",
      message: LETTER.message,
      consent: true,
    });
  });

  for (const [trouble, answer] of [
    ["the service refuses", { status: 500, body: '{"error":"boom"}' }],
    ["the connection drops", null],
  ] as const)
    test(`says the letter did not go when ${trouble}, and keeps every word`, async ({ page }) => {
      let tries = 0;
      await page.route("https://formspree.io/**", (route) => {
        tries++;
        if (tries > 1)
          return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
        return answer
          ? route.fulfill({ ...answer, contentType: "application/json" })
          : route.abort("connectionfailed");
      });
      await writeLetter(page);
      await page.locator("[data-cf-send]").click();
      const failed = page.locator('[data-cf-panel="failed"]');
      await expect(failed).toBeVisible();
      await expect(page.locator('[data-cf-panel="sent"]')).toBeHidden();
      // Nothing typed is lost: the fields still hold it, and the mail link carries it.
      await expect(page.locator('textarea[name="message"]')).toHaveValue(LETTER.message);
      await expect(page.locator('input[name="given"]')).toHaveValue("Anna");
      const mail = (await failed.locator("[data-cf-mail]").first().getAttribute("href")) ?? "";
      expect(mail).toMatch(/^mailto:/);
      expect(decodeURIComponent(mail)).toContain("Anna Silva");
      // Once the service answers again, the same letter goes.
      await failed.locator("[data-cf-retry]").click();
      await expect(page.locator('[data-cf-panel="sent"]')).toBeVisible();
      expect(tries).toBe(2);
    });
});

test.describe("the Telegram chat beside the form", () => {
  test("opens t.me/dimbo1324 in a new tab", async ({ page, context }) => {
    await page.goto("/contact/");
    await ready(page);
    const chat = page.locator(".chat-row a.chat:visible");
    await expect(chat).toHaveCount(1);
    await expect(chat).toHaveAttribute("href", "https://t.me/dimbo1324");
    await expect(chat).toHaveAttribute("target", "_blank");
    await expect(chat).toHaveAttribute("rel", /noopener/);
    const [tab] = await Promise.all([context.waitForEvent("page"), chat.click()]);
    await tab.waitForLoadState("domcontentloaded");
    expect(tab.url()).toBe("https://t.me/dimbo1324");
  });

  test("is the only address in Telegram, in the footer and in the QR code too", async ({
    page,
  }) => {
    for (const path of ["/", "/contact/", "/ru/contact/"]) {
      await page.goto(path);
      await ready(page);
      const links = page.locator('a[href*="t.me/"]');
      const all = await links.evaluateAll((list) => list.map((a) => a.getAttribute("href")));
      expect(new Set(all)).toEqual(new Set(["https://t.me/dimbo1324"]));
      const footer = page.locator('.contacts a[href="https://t.me/dimbo1324"]');
      await expect(footer.first()).toHaveText("@dimbo1324");
    }
    await expect(page.locator(".cf-side .qr path").first()).toHaveAttribute(
      "d",
      qrPath(qr("https://t.me/dimbo1324")),
    );
  });

  for (const lang of LANGS)
    test(`stands straight with the first question on narrow phones, in ${lang.code}`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "desktop", "one run sets each width itself");
      for (const theme of ["light", "dark"]) {
        await page.addInitScript((t) => localStorage.setItem("celeste-theme", t), theme);
        await page.goto(`/${lang.prefix}contact/`);
        await ready(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 800 });
          const off = await page.evaluate(() => {
            const box = (s: string) =>
              document.querySelector(s)?.getBoundingClientRect() as DOMRect;
            const [chat, label] = [box(".cf-chat a.chat"), box(".cf-chat .chats > p")];
            const column = box(".cf-chat");
            const rtl = document.documentElement.dir === "rtl";
            const start = (r: DOMRect) => (rtl ? column.right - r.right : r.left - column.left);
            const middle = (r: DOMRect) => r.top + r.height / 2;
            return {
              label: Math.abs(start(label)),
              // In one row with its words, or under them at the start of the column.
              chat: Math.min(Math.abs(middle(chat) - middle(label)), Math.abs(start(chat))),
              out: Math.max(column.left - chat.left, chat.right - column.right),
            };
          });
          const where = `${width}px ${theme}`;
          expect(off.label, where).toBeLessThanOrEqual(1);
          expect(off.chat, where).toBeLessThanOrEqual(1);
          expect(off.out, where).toBeLessThanOrEqual(0);
          await expect(page.locator(".chat-row a.chat:visible")).toHaveCount(1);
        }
      }
    });
});

/** Writes a letter, waits for the smiley to settle and checks its size and the air around it. */
async function checkSmiley(page: Page): Promise<void> {
  await page.fill('input[name="given"]', "Anna");
  const mate = page.locator("[data-mate]");
  await expect(mate).toHaveClass(/here/);
  await page.waitForTimeout(900);
  // It may still be gliding to a better spot (a 0.75 s move with an overshoot): measure it at rest.
  await expect.poll(() => mate.evaluate((el) => el.getAnimations().length)).toBe(0);
  const box = await mate.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width };
  });
  expect(box.w).toBeGreaterThanOrEqual(60);
  // The air between it and the nearest word or field. Words are measured by the lines they take,
  // not by their blocks: a short heading's block is as wide as the column, and the smiley may sit
  // beside the heading, never on it.
  const air = await page.evaluate((m) => {
    const form = "[data-contact-form]";
    const rects: DOMRect[] = [];
    for (const el of document.querySelectorAll(
      `${form} :is(input:not([type=radio],[type=checkbox]), textarea, .chip, .btn, .check .box)`,
    ))
      rects.push(el.getBoundingClientRect());
    const range = document.createRange();
    for (const el of document.querySelectorAll(
      `${form} :is(h1, h2, h3, p, legend, label, dt, dd, a)`,
    )) {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.textContent?.trim()) continue;
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
    }
    const gap = (r: DOMRect) =>
      Math.hypot(
        Math.max(r.left - m.r, m.l - r.right, 0),
        Math.max(r.top - m.b, m.t - r.bottom, 0),
      );
    return Math.min(...rects.filter((r) => r.width && r.height).map(gap));
  }, box);
  expect(air).toBeGreaterThanOrEqual(12);
}

test.describe("the smiley of the contact form", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "on a phone it has a seat of its own");
  });

  test("stays visible, big, and clear of words and fields", async ({ page }) => {
    await page.goto("/contact/");
    await ready(page);
    await checkSmiley(page);
  });

  test("finds room again when the fonts come late", async ({ page }) => {
    // Its first spot is chosen before the fonts arrive, on letters of other widths.
    await page.route(/\.woff2$/, async (route) => {
      await new Promise((done) => setTimeout(done, 1500));
      await route.continue();
    });
    await page.goto("/contact/");
    await ready(page);
    await checkSmiley(page);
  });
});
