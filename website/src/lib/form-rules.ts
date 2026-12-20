/**
 * The rules of the contact form, free of the page: what a field accepts, the letter the visitor's
 * message becomes, and the mail link that carries it. `src/scripts/form.ts` wires them to the DOM.
 */
import { phoneDigits, plausibleDigits } from "./phone";

/** Letters of any alphabet with hyphens, apostrophes, dots, spaces and the joiners some scripts need. */
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}\s'’‘ʼ.·‐‑\u200c\u200d-]*$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** A plus is welcome but not required: a browser fills in the number as its owner once saved it. */
const PHONE = /^\+?[\d\s().-]+$/;

/** The longest name a field takes, in characters. */
export const NAME_MAX = 100;
/** The longest email address the standard allows. */
export const EMAIL_MAX = 254;
/** A message shorter than this says nothing yet. */
export const MESSAGE_MIN = 10;
/** Windows hands a mail link over only up to about 2,000 characters; Cyrillic takes six per letter. */
export const MAX_MAILTO = 1900;

export type FieldKind = "name" | "text" | "email" | "phone" | "message" | "consent";

/** True when a value is fine for its kind of field; an empty optional field is fine too. */
export function validField(kind: string | undefined, raw: string, required: boolean): boolean {
  const value = raw.trim();
  if (!value) return !required;
  switch (kind) {
    case "name":
      return value.length <= NAME_MAX && NAME.test(value);
    case "email":
      return value.length <= EMAIL_MAX && EMAIL.test(value);
    case "phone":
      return PHONE.test(value) && plausibleDigits(phoneDigits(value));
    case "message":
      return value.length >= MESSAGE_MIN;
    default:
      return true;
  }
}

export interface Sender {
  message: string;
  given: string;
  middle: string;
  family: string;
  org: string;
  email: string;
  phone: string;
}

/**
 * The visitor's message as a letter: what they wrote, an empty line, then who they are, the name
 * in the order their language puts it. Lines with nothing in them are left out.
 */
export function composeLetter(s: Sender, familyFirst: boolean): string {
  const name = (familyFirst ? [s.family, s.given, s.middle] : [s.given, s.middle, s.family])
    .filter(Boolean)
    .join(" ");
  return [s.message, "", name, s.org, s.email, s.phone]
    .filter((line, i) => i < 2 || line)
    .join("\n");
}

/** The subject of the letter: the chosen topic in the language's template, or just "Celeste POS". */
export function mailSubject(template: string, topicLabel: string): string {
  return topicLabel ? template.replace("{topic}", topicLabel) : "Celeste POS";
}

/** A mail link with the subject and the body; line breaks as mail wants them. */
export function mailtoHref(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
}

/**
 * The link the mail buttons point at. A letter too long for a link is copied instead, and the
 * link carries only a note that asks to paste it.
 */
export function mailLink(
  to: string,
  subject: string,
  letter: string,
  paste: string,
): { href: string; tooLong: boolean } {
  const full = mailtoHref(to, subject, letter);
  const tooLong = full.length > MAX_MAILTO;
  return { href: tooLong ? mailtoHref(to, subject, paste) : full, tooLong };
}

/** The thanks after sending, with the visitor's own name and address in it. */
export function fillThanks(
  template: string,
  values: { given: string; family: string; email: string },
): string {
  return template
    .replace("{given}", values.given)
    .replace("{family}", values.family)
    .replace("{email}", values.email);
}
