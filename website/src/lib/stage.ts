/**
 * Where a point of an editor is on the screen. The editors of the languages stand in a room that CSS
 * draws (perspective, rotateX, rotateY, rotateZ); what flies between them is drawn on a canvas and has to
 * begin and end exactly where they are.
 */
import { lerp } from "../scripts/motion.ts";

export type Vec = readonly [x: number, y: number, z: number];

/** Where an editor stands, how it is turned in degrees and how large it is. */
export interface Pose {
  readonly at: Vec;
  readonly turn: Vec;
  readonly size: number;
}

/** The camera: `far` is the CSS perspective, `eye` its origin from the middle, `k` the scale of the frame. */
export interface View {
  readonly far: number;
  readonly eye: readonly [x: number, y: number];
  readonly k: number;
  /** The middle of the screen, px. */
  readonly middle: readonly [x: number, y: number];
}

const RAD = Math.PI / 180;

/** A point turned as `rotateX() rotateY() rotateZ()` turns it. */
export function turned([x, y, z]: Vec, [rx, ry, rz]: Vec): Vec {
  const [cx, sx] = [Math.cos(rx * RAD), Math.sin(rx * RAD)];
  const [cy, sy] = [Math.cos(ry * RAD), Math.sin(ry * RAD)];
  const [cz, sz] = [Math.cos(rz * RAD), Math.sin(rz * RAD)];
  const [x1, y1] = [x * cz - y * sz, x * sz + y * cz];
  const [x2, z2] = [x1 * cy + z * sy, z * cy - x1 * sy];
  return [x2, y1 * cx - z2 * sx, y1 * sx + z2 * cx];
}

/** The point `local` of an editor, from its middle, on the screen, and how large things are there. */
export function spot({ at, turn, size }: Pose, view: View, local: Vec): Vec {
  const [x, y, z] = turned([local[0] * size, local[1] * size, local[2] * size], turn);
  const { far, eye, k, middle } = view;
  // Behind the camera there is nothing: such a point stays just in front of it.
  const near = far / Math.max(far * 0.04, far - z - at[2]);
  const flat = (one: number, from: number) => (from + (one - from) * near) * k;
  return [
    middle[0] + flat(x + at[0], eye[0]),
    middle[1] + flat(y + at[1], eye[1]),
    near * k * size,
  ];
}

/** Between two poses. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const mix = (from: Vec, to: Vec): Vec => [
    lerp(from[0], to[0], t),
    lerp(from[1], to[1], t),
    lerp(from[2], to[2], t),
  ];
  return { at: mix(a.at, b.at), turn: mix(a.turn, b.turn), size: lerp(a.size, b.size, t) };
}

/** The pose in which the point `local` of the editor stands at `to`, turned like this. */
export function carried(local: Vec, to: Vec, turn: Vec, size: number): Pose {
  const [x, y, z] = turned([local[0] * size, local[1] * size, local[2] * size], turn);
  return { at: [to[0] - x, to[1] - y, to[2] - z], turn, size };
}
