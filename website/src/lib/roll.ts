/**
 * The coin on the line of the first screen when the phone is tilted: it rolls to the lower side, and
 * in the smile of the day it swings around the lowest point (src/scripts/hero.ts).
 */
import { clamp } from "../scripts/motion";

const PULL = 2400; // px/s² on a slope of one to one
const DRAG = 1.5; // how soon it loses its speed
const BOUNCE = 0.38; // of its speed left after the edge of the screen
const TIRED = 30; // px/s under which it does not come back from the edge any more
const CREEP = 8; // px/s that are no movement
/** The slope it takes to set a resting coin going: about four degrees, a hand is never level. */
export const STICK = 0.07;

export interface Ball {
  readonly x: number;
  /** Its speed, px/s. */
  readonly v: number;
}

/**
 * The ball `dt` seconds later. `slope` is how steep the line is under it, its own bend and the tilt of the
 * phone together; above zero it runs down to the right.
 */
export function roll(
  ball: Ball,
  slope: number,
  dt: number,
  [min, max]: readonly [number, number],
  stick = STICK,
): Ball {
  if (Math.abs(ball.v) < CREEP && Math.abs(slope) < stick) return { x: ball.x, v: 0 };
  const v = (ball.v + PULL * slope * dt) * Math.exp(-DRAG * dt);
  const x = ball.x + v * dt;
  if (x >= min && x <= max) return { x, v };
  const back = -v * BOUNCE;
  return { x: clamp(x, min, max), v: Math.abs(back) < TIRED ? 0 : back };
}

/** A tilt in degrees as the slope of a line on the screen. Beyond 50° it is as steep as it gets. */
export const slopeOf = (degrees: number): number =>
  Math.tan((clamp(degrees, -50, 50) * Math.PI) / 180);
