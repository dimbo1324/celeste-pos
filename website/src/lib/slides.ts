/**
 * Shots that a vertical scroll moves sideways: each one stands for a while, then the next comes in.
 * `u` is how far the pinned block has been scrolled, 0..1.
 */
import { clamp, easeInOut } from "../scripts/motion.ts";

/** Parts of the scroll: how long the first, a middle and the last shot stand, and a change. */
const FIRST = 0.74;
const STAND = 0.5;
const LAST = 0.62;
const MOVE = 0.6;

const whole = (count: number) => FIRST + LAST + STAND * (count - 2) + MOVE * (count - 1);
/** Where the change from shot `i` to the next one starts, in the same parts. */
const leaves = (i: number) => FIRST + i * (STAND + MOVE);

/** The place on the row of shots: 0 is the first, 1.5 is half way from the second to the third. */
export function slideAt(u: number, count: number): number {
  const at = clamp(u) * whole(count);
  let place = 0;
  for (let i = 0; i < count - 1; i++) place += easeInOut(clamp((at - leaves(i)) / MOVE));
  return place;
}

/** The scroll at which shot `i` stands: near the start of its stand. */
export function stopOf(i: number, count: number): number {
  if (i <= 0) return (FIRST * 0.7) / whole(count);
  const from = leaves(i - 1) + MOVE;
  return (from + (i === count - 1 ? LAST : STAND) * 0.35) / whole(count);
}

/**
 * The shot to finish at when the scroll stops half way, or null when one already stands. It always
 * goes on the way the person was going: to be thrown back after a short swipe feels like a fault.
 */
export function settle(place: number, forward: boolean): number | null {
  const part = place - Math.floor(place);
  if (part < 0.002 || part > 0.998) return null;
  return Math.floor(place) + (forward ? 1 : 0);
}
