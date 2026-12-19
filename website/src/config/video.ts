import { LINKS } from "../data/contact";

/**
 * The "Latest video" player.
 *
 * - "youtube": the channel's newest upload through its uploads playlist, no server and no key:
 *   YouTube itself always puts the latest video first, so a new upload is on the site at once,
 *   without a new build. The player loads only after a press on the coin. On since the first
 *   upload (2026-12-19).
 * - "clip": a fragment of the Celeste POS film served by the site itself, for a channel without
 *   uploads.
 */
export type VideoMode = "clip" | "youtube";

export const VIDEO = {
  mode: "youtube" as VideoMode,
  channelUrl: LINKS.youtube.href,
  channelId: "UCcF9AimsgH37SmzZlklqDEA",
  /** The uploads playlist is the channel id with UC replaced by UU. */
  embedUrl: "https://www.youtube-nocookie.com/embed/videoseries?list=UUcF9AimsgH37SmzZlklqDEA",
  clip: "/media/celeste-fragment.mp4",
} as const;
