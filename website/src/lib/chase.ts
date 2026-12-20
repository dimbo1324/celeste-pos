/**
 * Where a speaker and its bubble stand beside a pointer that is about to leave: close to it but never
 * on it, both of them whole inside the window. Of all such places it takes the one that is nearest to
 * where it is now, so it stops between the pointer and the place it ran from, and walks round the
 * pointer when that side gets narrow.
 */
import type { Box, Side, Size, Spot } from "./room";

export interface Beside {
  /** The middle of the speaker. */
  who: Spot;
  /** The middle of its bubble. */
  bubble: Spot;
  /** Where the bubble is, seen from the speaker. */
  side: Side;
}

const ROUND = 16; // directions that are tried around the pointer
const KEEP = 24; // px around the pointer that nobody covers
const SWITCH = 70; // px of way that keep the bubble on the side it is on
/** A bubble over the head reads best, one under the chin worst. */
const TASTE: Readonly<Record<Side, number>> = { above: 0, left: 14, right: 14, below: 40 };
const SIDES = ["above", "left", "right", "below"] as const;

/** `v` inside `a`..`b`; the middle when there is no room between them. */
const within = (v: number, a: number, b: number) =>
  a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));

/** How deep a box around `c` reaches over the free ring of the pointer; 0 when it does not. */
function over(c: Spot, size: Size, pointer: Spot): number {
  const x = size.w / 2 + KEEP - Math.abs(c.x - pointer.x);
  const y = size.h / 2 + KEEP - Math.abs(c.y - pointer.y);
  return Math.max(0, Math.min(x, y));
}

/**
 * `reach` is how far from the pointer the speaker stops, `from` where its middle is now, `was` the
 * side its bubble is on.
 */
export function besidePointer(
  view: Box,
  who: Size,
  bubble: Size,
  between: number,
  pointer: Spot,
  reach: number,
  from: Spot,
  was: Side | null,
): Beside {
  let best: Beside = { who: from, bubble: from, side: "above" };
  let least = Infinity;
  for (let i = 0; i < ROUND; i++) {
    const a = (i / ROUND) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    // The speaker is round enough: an ellipse as wide and as high as it is.
    const r = reach + 1 / Math.hypot(cos / (who.w / 2), sin / (who.h / 2));
    const c = {
      x: within(pointer.x + cos * r, view.l + who.w / 2, view.r - who.w / 2),
      y: within(pointer.y + sin * r, view.t + who.h / 2, view.b - who.h / 2),
    };
    const way = Math.hypot(c.x - from.x, c.y - from.y) + over(c, who, pointer) * 40;
    for (const side of SIDES) {
      const upright = side === "above" || side === "below";
      const sign = side === "above" || side === "left" ? -1 : 1;
      const off = upright ? who.h / 2 + between + bubble.h / 2 : who.w / 2 + between + bubble.w / 2;
      const ideal = { x: c.x + (upright ? 0 : sign * off), y: c.y + (upright ? sign * off : 0) };
      const b = {
        x: within(ideal.x, view.l + bubble.w / 2, view.r - bubble.w / 2),
        y: within(ideal.y, view.t + bubble.h / 2, view.b - bubble.h / 2),
      };
      // Along the side it may slide a little, towards the speaker not at all.
      const slid = upright ? Math.abs(b.x - ideal.x) : Math.abs(b.y - ideal.y);
      const pushed = upright ? Math.abs(b.y - ideal.y) : Math.abs(b.x - ideal.x);
      const free = (upright ? who.w : who.h) * 0.4;
      const price =
        way +
        TASTE[side] +
        (was && was !== side ? SWITCH : 0) +
        Math.max(0, slid - free) * 8 +
        pushed * 30 +
        over(b, bubble, pointer) * 40;
      if (price < least) {
        least = price;
        best = { who: c, bubble: b, side };
      }
    }
  }
  return best;
}
