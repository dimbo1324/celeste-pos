/**
 * Talking to the YouTube player through its message channel: the protocol of YouTube's IFrame
 * API, without loading YouTube's script. Used to start every video with its captions off.
 */
import { parseJson } from "./json";

/** Asks the player to start sending its events to the page. */
export const LISTENING = JSON.stringify({ event: "listening", id: 1, channel: "widget" });

/** A command for the player, as its message channel expects it. */
export function command(func: string, args: readonly unknown[] = []): string {
  return JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" });
}

/** Unloading the captions module hides captions, whatever the viewer's YouTube settings say. */
export const CAPTIONS_OFF = [
  command("unloadModule", ["captions"]),
  command("unloadModule", ["cc"]),
];

export interface PlayerMessage {
  event: string;
  /** -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued. */
  state?: number;
  videoId?: string;
}

/** What a message from the player says, or null when it is not one. */
export function playerMessage(raw: unknown): PlayerMessage | null {
  if (typeof raw !== "string") return null;
  const data = parseJson<unknown>(raw, null);
  if (typeof data !== "object" || data === null) return null;
  const { event, info } = data as { event?: unknown; info?: unknown };
  if (typeof event !== "string") return null;
  const message: PlayerMessage = { event };
  if (typeof info === "number") message.state = info;
  if (typeof info === "object" && info !== null) {
    const { playerState, videoData } = info as { playerState?: unknown; videoData?: unknown };
    if (typeof playerState === "number") message.state = playerState;
    const id = (videoData as { video_id?: unknown } | null | undefined)?.video_id;
    if (typeof id === "string" && id) message.videoId = id;
  }
  return message;
}
