/**
 * Where to reach Dmitrii. Public channels only: never a phone number.
 *
 * A chat in Telegram, beside the form: `mode` "live" with the username without "@" (on since
 * 2026-12-19), "stub" for a "coming soon" button, "off" for none. A live chat without a valid
 * username falls back to the stub, so a half-finished setup never shows a broken link.
 * There is no WhatsApp on purpose: it would lead to the owner's phone number (owner, 2026-12-19).
 */

export const EMAILS = ["dmitriiprikhodko9@gmail.com", "dimaprihodko180@gmail.com"] as const;
export const PRIMARY_EMAIL = EMAILS[0];

/** The channel addresses, in one place: the video block takes its link from here too. */
export const LINKS = {
  telegramChannel: { href: "https://t.me/celeste_pos", handle: "@celeste_pos" },
  youtube: { href: "https://www.youtube.com/@celeste-pos", handle: "@celeste-pos" },
  /** The public repository: the site, the films and the brand. The product's code is private. */
  github: { href: "https://github.com/dimbo1324/celeste-pos", handle: "dimbo1324/celeste-pos" },
  linkedin: {
    href: "https://www.linkedin.com/in/dimbo1324/",
    handle: "dimbo1324",
    name: "Dmitrii Prikhodko",
  },
} as const;

/**
 * The CV behind "Read my CV": a file in `public/` or an address. While it is null the button is
 * not on the page. Check the file first: a CV often holds a phone number, and the site never does.
 */
export const CV_URL: string | null = null;

export type ChannelMode = "stub" | "live" | "off";

export const TELEGRAM_CHAT: { readonly mode: ChannelMode; readonly username: string } = {
  mode: "live",
  username: "dimbo1324",
};

/** Topics of a message; the cards "Who I'd like to meet" open the form with one chosen. */
export const TOPICS = ["invest", "integrate", "work", "other"] as const;
export type Topic = (typeof TOPICS)[number];
