import { describe, expect, it } from "vitest";
import { resolveChannel, telegramLink, whatsappLink } from "../../src/lib/channels";
import {
  MAX_E164_DIGITS,
  MIN_E164_DIGITS,
  phoneDigits,
  plausibleDigits,
} from "../../src/lib/phone";

describe("phone numbers", () => {
  it("keeps only the digits", () => {
    expect(phoneDigits("+598 (99) 123-45.67")).toBe("59899123456" + "7");
  });

  it("accepts as many digits as a real number has", () => {
    expect(plausibleDigits("1".repeat(MIN_E164_DIGITS))).toBe(true);
    expect(plausibleDigits("1".repeat(MAX_E164_DIGITS))).toBe(true);
    expect(plausibleDigits("1".repeat(MIN_E164_DIGITS - 1))).toBe(false);
    expect(plausibleDigits("1".repeat(MAX_E164_DIGITS + 1))).toBe(false);
  });
});

describe("chat links", () => {
  it("builds a WhatsApp link only for a plausible number", () => {
    expect(whatsappLink("+598 99 123 456")).toBe("https://wa.me/59899123456");
    expect(whatsappLink("+598 99 123 456", " Hola ")).toBe("https://wa.me/59899123456?text=Hola");
    expect(whatsappLink("12345")).toBeNull();
  });

  it("builds a Telegram link only for a possible username", () => {
    expect(telegramLink("@celeste_pos")).toBe("https://t.me/celeste_pos");
    expect(telegramLink("celeste_pos", "hi there")).toBe(
      "https://t.me/celeste_pos?text=hi%20there",
    );
    expect(telegramLink("ab")).toBeNull();
    expect(telegramLink("1abcde")).toBeNull();
  });

  it("caps the message", () => {
    const link = whatsappLink("+59899123456", "x".repeat(5000)) ?? "";
    expect(decodeURIComponent(link.split("text=")[1] ?? "")).toHaveLength(1000);
  });

  it("never pretends a link exists", () => {
    expect(resolveChannel("off", "https://t.me/x")).toEqual({ kind: "off" });
    expect(resolveChannel("live", "https://t.me/x")).toEqual({
      kind: "link",
      href: "https://t.me/x",
    });
    expect(resolveChannel("live", null)).toEqual({ kind: "stub" });
    expect(resolveChannel("stub", "https://t.me/x")).toEqual({ kind: "stub" });
  });
});
