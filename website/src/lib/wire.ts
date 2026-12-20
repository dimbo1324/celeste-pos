/**
 * The line under "Look. Smile. Paid." on a phone: one wire that is flat at 0, a smile at 1 and a tick
 * at 2, and bends from one into the next in between. A little beyond either end it bends on, so it
 * can swing like a real one.
 */
import { lerp } from "../scripts/motion";

type Point = readonly [number, number];

const PIECES = 60;
/** Shares of the box: where the flat line lies, where a smile begins and how deep it is. */
const FLAT = 0.5;
const SMILE = { top: 0.28, deep: 0.46 };
/** The corners of the tick and the share of the wire that leads up to each. */
const TICK: readonly (readonly [at: number, x: number, y: number])[] = [
  [0, 0, 0.66],
  [0.5, 0.5, 0.66],
  [2 / 3, 0.625, 0.94],
  [1, 0.9, 0.08],
];

function tick(u: number): Point {
  const i = Math.max(
    1,
    TICK.findIndex(([at]) => u <= at),
  );
  const [a, b] = [TICK[i - 1], TICK[i]] as [(typeof TICK)[number], (typeof TICK)[number]];
  const k = (u - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

/** The wire at `m` in a `w` × `h` box, as an SVG path. */
export function wire(m: number, w: number, h: number): string {
  const bent = Math.min(m, 1);
  const ticked = Math.max(m - 1, 0);
  let d = "";
  for (let i = 0; i <= PIECES; i++) {
    const u = i / PIECES;
    const y = lerp(FLAT, SMILE.top + SMILE.deep * 4 * u * (1 - u), bent);
    const [tx, ty] = tick(u);
    const at: Point = [lerp(u, tx, ticked), lerp(y, ty, ticked)];
    d += `${i ? "L" : "M"}${(at[0] * w).toFixed(1)} ${(at[1] * h).toFixed(1)}`;
  }
  return d;
}

/** Which of the three it is nearest to. */
export const nearest = (m: number): number => Math.min(2, Math.max(0, Math.round(m)));
