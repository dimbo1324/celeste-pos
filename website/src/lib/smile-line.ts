/**
 * The visitor's own smile as a bare line, for the receipt of the terminal mode (src/scripts/receipt.ts).
 * Out of the points the face landmarker finds only those of the mouth are taken, and they end as eleven
 * points of one curve: nothing of a face is left in it. It is what the visitor saw: mirrored, level
 * with the eyes, so a crooked smile stays crooked, and a little deeper than life.
 */
import { clamp, lerp } from "../scripts/motion";

export type Point = readonly [x: number, y: number];
/** From corner to corner, x from -1 to 1; y in the same measure, down is more. */
export type SmileLine = readonly Point[];
type Mark = { readonly x: number; readonly y: number };

/** Points of the face mesh: the inner edge of both lips from corner to corner, the corners of the eyes. */
const UPPER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308] as const;
const LOWER = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308] as const;
const EYES = [33, 263] as const;
/** How near the line lies to the lower lip, the one that smiles. */
const LIP = 0.7;
/** How deep a drawn smile is, in halves of its width, and how much deeper than the real one. */
const DEEP = { least: 0.4, most: 0.84, more: 1.6, flat: 0.06 };
/** How far one corner may stand above the other. */
const CROOKED = 0.22;

/** The sign of the site, for whoever smiled without a camera. */
export const SIGN: SmileLine = UPPER.map((_, i) => {
  const x = (2 * i) / (UPPER.length - 1) - 1;
  return [x, 0.55 * (1 - x * x)];
});

/** The line of the mouth in a picture whose width is `aspect` times its height; null without one. */
export function mouthLine(points: readonly Mark[], aspect: number): SmileLine | null {
  const [left, right] = [points[EYES[0]], points[EYES[1]]];
  if (!left || !right) return null;
  const lean = Math.atan2(right.y - left.y, (right.x - left.x) * aspect);
  const line: Point[] = [];
  for (const [i, at] of UPPER.entries()) {
    const [top, low] = [points[at], points[LOWER[i] as number]];
    if (!top || !low) return null;
    const x = lerp(top.x, low.x, LIP) * aspect;
    const y = lerp(top.y, low.y, LIP);
    line.push([x * Math.cos(lean) + y * Math.sin(lean), y * Math.cos(lean) - x * Math.sin(lean)]);
  }
  const [first, last] = [line[0] as Point, line.at(-1) as Point];
  const half = (last[0] - first[0]) / 2;
  if (half <= 0) return null;
  const [middle, level] = [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
  return line.map(([x, y]): Point => [(middle - x) / half, (y - level) / half]).reverse();
}

/** The line to draw out of all that were seen while the smile held. */
export function drawnLine(seen: readonly SmileLine[]): SmileLine {
  const mean = SIGN.map((_, i): Point => {
    const at = seen.map((line) => line[i] as Point);
    const sum = (k: 0 | 1) => at.reduce((all, point) => all + point[k], 0) / at.length;
    return [sum(0), sum(1)];
  });
  const deep = Math.max(...mean.map(([, y]) => y));
  if (!seen.length || deep < DEEP.flat) return SIGN;
  const gain = clamp(deep * DEEP.more, DEEP.least, DEEP.most) / deep;
  return mean.map(([x, y]) => [x, Math.max(-CROOKED, y * gain)]);
}
