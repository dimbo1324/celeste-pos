/**
 * Four cables that lie side by side, then twist into one rope and bend into a smile. The finished rope
 * is drawn at build time, the script twists it with the same code (src/scripts/inside.ts).
 */
import { lerp, smoothSpan } from "../scripts/motion.ts";

export interface BraidShape {
  /** From end to end, and how deep the smile is, px. */
  readonly width: number;
  readonly deep: number;
  /** The radius of one cable, and how far apart they lie before they are twisted. */
  readonly radius: number;
  readonly gap: number;
  /** How often the rope turns on its way. */
  readonly turns: number;
}

export interface BraidState {
  /** 0 four cables side by side, 1 one rope. */
  readonly twist: number;
  /** How far the rope is turned, radians. */
  readonly turn: number;
  /** How far it is out of its place at 0..1 of its length, px. */
  readonly wave?: (s: number) => number;
}

/** The four cables, and as many depths: at every place of the rope one lies behind the next. */
export const CABLES = 4;

const PARTS = 168;
const n = (value: number) => value.toFixed(1);

/**
 * The middle of cable `i` at `s`, 0..1 of the rope. `z` tells which one is in front, above zero, where
 * they cross; that holds for the open ends as well, where they only begin to lie one over another.
 */
export function along(i: number, s: number, shape: BraidShape, state: BraidState) {
  const { width, deep, radius, gap, turns } = shape;
  const { twist, turn, wave } = state;
  const side = 2 * s - 1;
  const [x, y] = [side * (width / 2), deep * twist * (0.5 - side ** 2) + (wave?.(s) ?? 0)];
  const steep = (-4 * deep * twist * side) / width;
  const long = Math.hypot(1, steep);
  // The ends stay open: there the cables come from their own places.
  const tight = twist * (1 - smoothSpan(0.72, 1, Math.abs(side)));
  const a = (i * Math.PI) / 2 + turn + turns * 2 * Math.PI * s;
  const off = lerp((i - (CABLES - 1) / 2) * gap, Math.SQRT2 * radius * Math.cos(a), tight);
  return { x: x - (off * steep) / long, y: y + off / long, z: Math.sin(a) };
}

/** How far in front, 0 to 3: two cables change places only where they touch and do not cover each other. */
export const layerOf = (z: number) =>
  z > Math.SQRT1_2 ? 3 : z > 0 ? 2 : z > -Math.SQRT1_2 ? 1 : 0;

/** The paths of every layer, the farthest first, one for each cable in it. */
export function braid(shape: BraidShape, state: BraidState): string[][] {
  const layers = Array.from({ length: CABLES }, () => Array.from({ length: CABLES }, () => ""));
  for (let i = 0; i < CABLES; i++) {
    let last = -1;
    let before = "";
    for (let k = 0; k <= PARTS; k++) {
      const { x, y, z } = along(i, k / PARTS, shape, state);
      const point = `${n(x)} ${n(y)}`;
      const layer = layerOf(z);
      const paths = layers[layer] as string[];
      // A new part begins where the last one ended, and reaches a little under its neighbour.
      if (layer === last) paths[i] += `L${point}`;
      else {
        if (last >= 0) (layers[last] as string[])[i] += `L${point}`;
        paths[i] += `M${before || point}L${point}`;
      }
      [last, before] = [layer, point];
    }
  }
  return layers;
}
