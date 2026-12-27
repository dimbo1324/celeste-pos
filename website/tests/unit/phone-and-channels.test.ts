import { describe, expect, it } from "vitest";
import { resolveChannel, telegramChat, telegramLink } from "../../src/lib/channels";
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
  it("builds a Telegram link only for a possible username", () => {
    expect(telegramLink("@some_name")).toBe("https://t.me/some_name");
    expect(telegramLink("some_name", "hi there")).toBe("https://t.me/some_name?text=hi%20there");
    expect(telegramLink("ab")).toBeNull();
    expect(telegramLink("1abcde")).toBeNull();
  });

  it("caps the message", () => {
    const link = telegramLink("some_name", "x".repeat(5000)) ?? "";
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

  it("offers one chat everywhere, the one of the author", () => {
    expect(telegramChat()).toEqual({ kind: "link", href: "https://t.me/dimbo1324" });
  });
});
