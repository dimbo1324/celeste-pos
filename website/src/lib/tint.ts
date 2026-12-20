/**
 * The colour of the browser's own bar (`theme-color`): that of the page right under it. A part of the page
 * has one background colour or a gradient from its top to its end; both are read from what the
 * browser has computed, so there is no second list of colours (src/scripts/bar.ts).
 */
import { clamp, lerp } from "../scripts/motion";

export type Rgb = readonly [number, number, number];

/** In a gradient the bar changes in so many steps, not with every px of the scroll. */
const STEPS = 12;

const parse = (text: string): Rgb | null => {
  const all =
    text
      .match(/^rgba?\(([^)]+)\)$/)?.[1]
      ?.split(/[\s,/]+/)
      .map(Number) ?? [];
  const [r = NaN, g = NaN, b = NaN, alpha = 1] = all;
  return alpha === 0 || [r, g, b].some(Number.isNaN) ? null : [r, g, b];
};

/** The first and the last colour of a background, or null when it has none. */
export function ends(image: string, colour: string): readonly [Rgb, Rgb] | null {
  const found = (image.match(/rgba?\([^)]+\)/g) ?? []).map(parse).filter((c) => c !== null);
  const only = parse(colour);
  const first = found[0] ?? only;
  const last = found.at(-1) ?? only;
  return first && last ? [first, last] : null;
}

/** The colour `k` (0..1) of the way from the first to the last, as `#rrggbb`. */
export function tint([a, b]: readonly [Rgb, Rgb], k: number): string {
  const at = Math.round(clamp(k) * STEPS) / STEPS;
  const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${a.map((v, i) => hex(lerp(v, b[i] as number, at))).join("")}`;
}
