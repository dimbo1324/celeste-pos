/**
 * Deep links to Telegram and WhatsApp. Ported from the WhatsApp channel of the previous
 * site (src/lib/whatsapp.ts at 38b7d85): a channel never pretends a link exists.
 */
import type { ChannelMode } from "../data/contact";
import { phoneDigits, plausibleDigits } from "./phone";

const MAX_MESSAGE_LENGTH = 1000;
const TELEGRAM_USERNAME = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;

export type ChannelState =
  | { readonly kind: "link"; readonly href: string }
  | { readonly kind: "stub" }
  | { readonly kind: "off" };

function boundedText(message: string | undefined): string {
  return (message ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
}

/** `https://wa.me/<digits>?text=…`, or null for a number that cannot be real. */
export function whatsappLink(phone: string, message?: string): string | null {
  const digits = phoneDigits(phone);
  if (!plausibleDigits(digits)) return null;
  const text = boundedText(message);
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** `https://t.me/<username>?text=…`, or null for an impossible username. */
export function telegramLink(username: string, message?: string): string | null {
  const name = username.trim().replace(/^@/, "");
  if (!TELEGRAM_USERNAME.test(name)) return null;
  const text = boundedText(message);
  const base = `https://t.me/${name}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * A live channel with a valid handle is a link; a live channel without one falls back to
 * the stub, so a half-finished setup never produces a broken link.
 */
export function resolveChannel(mode: ChannelMode, link: string | null): ChannelState {
  if (mode === "off") return { kind: "off" };
  if (mode === "live" && link) return { kind: "link", href: link };
  return { kind: "stub" };
}
