/**
 * Where to reach Dmitrii. Public channels only: never a phone number.
 *
 * Chat in Telegram and WhatsApp is a stub until the owner fills it: switch `mode` to "live" and
 * give the handle (Telegram username without "@", WhatsApp number in international digits). A live
 * channel without a valid handle falls back to the stub, so a half-finished setup never shows a
 * broken link.
 */

export const EMAILS = ["dimaprihodko180@gmail.com", "dmitriiprikhodko9@gmail.com"] as const;
export const PRIMARY_EMAIL = EMAILS[0];

/**
 * PLACEHOLDER for the renaming of the channels: the YouTube address below is the one that works
 * today. Change both lines here and nothing else; the video block takes its link from this file.
 */
export const LINKS = {
  telegramChannel: { href: "https://t.me/celeste_pos", handle: "@celeste_pos" },
  youtube: { href: "https://www.youtube.com/@celeste-pay", handle: "@celeste-pay" },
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
  mode: "stub",
  username: "",
};

export const WHATSAPP_CHAT: { readonly mode: ChannelMode; readonly phone: string } = {
  mode: "stub",
  phone: "",
};

/** Topics of a message; the cards "Who I'd like to meet" open the form with one chosen. */
export const TOPICS = ["invest", "integrate", "work", "other"] as const;
export type Topic = (typeof TOPICS)[number];
