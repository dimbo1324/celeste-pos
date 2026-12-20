import { describe, expect, it } from "vitest";
import {
  EMAIL_MAX,
  MAX_MAILTO,
  MESSAGE_MIN,
  NAME_MAX,
  composeLetter,
  fillThanks,
  mailLink,
  mailSubject,
  mailtoHref,
  validField,
} from "../../src/lib/form-rules";

describe("fields", () => {
  it("lets an empty optional field pass and stops an empty required one", () => {
    expect(validField("name", "  ", false)).toBe(true);
    expect(validField("name", "", true)).toBe(false);
  });

  it("takes names in any alphabet, with hyphens, apostrophes and spaces", () => {
    for (const name of ["Anna", "Jean-Luc", "O’Brien", "Дмитрий", "محمد", "李", "Zoë Saldaña"])
      expect(validField("name", name, true), name).toBe(true);
    for (const name of ["123", "-Anna", "a@b", "x".repeat(NAME_MAX + 1)])
      expect(validField("name", name, true), name).toBe(false);
  });

  it("takes an email address that can be answered", () => {
    expect(validField("email", "name@example.com", true)).toBe(true);
    expect(validField("email", "name@example", true)).toBe(false);
    expect(validField("email", "a b@example.com", true)).toBe(false);
    expect(validField("email", `${"a".repeat(EMAIL_MAX)}@example.com`, true)).toBe(false);
  });

  it("takes a phone with 8 to 15 digits, with a plus or without it", () => {
    expect(validField("phone", "+598 99 123 456", false)).toBe(true);
    expect(validField("phone", "8 (916) 123-45-67", false)).toBe(true);
    expect(validField("phone", "call me", false)).toBe(false);
    expect(validField("phone", "598+99123456", false)).toBe(false);
    expect(validField("phone", "+1 234", false)).toBe(false);
    expect(validField("phone", "+1234567890123456", false)).toBe(false);
  });

  it("wants a message of a sentence or so", () => {
    expect(validField("message", "x".repeat(MESSAGE_MIN), true)).toBe(true);
    expect(validField("message", "x".repeat(MESSAGE_MIN - 1), true)).toBe(false);
  });

  it("takes anything in a plain text field", () => {
    expect(validField("text", "ACME, Inc.", false)).toBe(true);
    expect(validField(undefined, "whatever", false)).toBe(true);
  });
});

describe("the letter", () => {
  const sender = {
    message: "Hello",
    given: "Anna",
    middle: "",
    family: "Silva",
    org: "",
    email: "anna@example.com",
    phone: "",
  };

  it("puts the message first and leaves empty lines out", () => {
    expect(composeLetter(sender, false)).toBe("Hello\n\nAnna Silva\nanna@example.com");
  });

  it("orders the name as the language does", () => {
    expect(composeLetter({ ...sender, middle: "M" }, true)).toBe(
      "Hello\n\nSilva Anna M\nanna@example.com",
    );
  });

  it("names the topic in the subject, or just Celeste POS", () => {
    expect(mailSubject("Celeste POS: {topic}", "Investing")).toBe("Celeste POS: Investing");
    expect(mailSubject("Celeste POS: {topic}", "")).toBe("Celeste POS");
  });

  it("builds a mail link with CRLF line breaks", () => {
    expect(mailtoHref("a@b.co", "S", "one\ntwo")).toBe("mailto:a@b.co?subject=S&body=one%0D%0Atwo");
  });

  it("copies a letter too long for a link and links a note instead", () => {
    const short = mailLink("a@b.co", "S", "short", "paste it");
    expect(short.tooLong).toBe(false);
    expect(short.href).toContain("short");
    const long = mailLink("a@b.co", "S", "ж".repeat(MAX_MAILTO), "paste it");
    expect(long.tooLong).toBe(true);
    expect(long.href).toContain(encodeURIComponent("paste it"));
  });

  it("fills the thanks with the visitor's own words", () => {
    expect(
      fillThanks("Thanks, {given} {family}: {email}", {
        given: "Anna",
        family: "Silva",
        email: "a@b.co",
      }),
    ).toBe("Thanks, Anna Silva: a@b.co");
  });
});
