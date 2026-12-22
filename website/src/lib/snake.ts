/**
 * A snake that really slithers: a body that follows its head along a guide line, with a wave that
 * runs from the head to the tail. Pure geometry, so the finished frame is drawn at build time and
 * the script draws the moving one with the same code.
 */
import { clamp, lerp } from "../scripts/motion.ts";

export type Point = readonly [x: number, y: number];

interface Spot {
  readonly x: number;
  readonly y: number;
  /** The way the line goes here, radians. */
  readonly angle: number;
}

export interface Guide {
  readonly length: number;
  /** The point at a distance from the start; before the start and past the end it goes straight on. */
  at(distance: number): Spot;
}

/** A smooth line through the points (Catmull-Rom), measured. */
export function guide(points: readonly Point[], step = 14): Guide {
  const at = (i: number) => points[clamp(i, 0, points.length - 1)] as Point;
  const line: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const parts = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < parts; j++) {
      const t = j / parts;
      const mid = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t ** 2 +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      line.push([mid(0), mid(1)]);
    }
  }
  line.push(at(points.length - 1));
  const far = [0];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1] as Point, line[i] as Point];
    far.push((far[i - 1] as number) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return {
    length: far.at(-1) as number,
    at(distance) {
      let lo = 0;
      let hi = line.length - 2;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if ((far[mid] as number) <= distance) lo = mid;
        else hi = mid - 1;
      }
      const [a, b] = [line[lo] as Point, line[lo + 1] as Point];
      const [from, to] = [far[lo] as number, far[lo + 1] as number];
      const t = (distance - from) / (to - from || 1);
      return {
        x: lerp(a[0], b[0], t),
        y: lerp(a[1], b[1], t),
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
    },
  };
}

export interface Shape {
  /** From the nose to the end of the tail. */
  readonly length: number;
  /** The widest part of the body. */
  readonly width: number;
  /** How far the wave takes the body from its line. */
  readonly wave: number;
}

export interface Snake {
  /** The outline of the body. */
  readonly body: string;
  /** The line along the back, for its pattern. */
  readonly back: string;
  readonly x: number;
  readonly y: number;
  /** Where the head looks, degrees. */
  readonly angle: number;
}

const PARTS = 44;
/** Half waves along the body. */
const BENDS = 5;

/** The `phase` at which every part of the body goes through the same points as the head before it. */
export const trail = (head: number, shape: Shape): number =>
  (Math.PI * BENDS * head) / shape.length;

const n = (value: number) => value.toFixed(1);

/** A smooth line through points: quadratic curves between the middles of its parts. */
function through(points: readonly Point[]): string {
  let d = "";
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b] = [points[i] as Point, points[i + 1] as Point];
    d += `Q${n(a[0])} ${n(a[1])} ${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  }
  const last = points.at(-1) as Point;
  return `${d}L${n(last[0])} ${n(last[1])}`;
}

/** The snake with its head at `head` along the guide; `phase` moves the wave, in radians. */
export function snake(line: Guide, head: number, phase: number, shape: Shape): Snake {
  const spine: Spot[] = [];
  for (let i = 0; i <= PARTS; i++) {
    const s = i / PARTS;
    const at = line.at(head - s * shape.length);
    // The head stays calm, the wave opens towards the middle and dies in the tail.
    const swing = shape.wave * Math.sin(Math.PI * s) ** 0.8;
    const off = swing * Math.sin(s * Math.PI * BENDS - phase);
    spine.push({
      x: at.x - Math.sin(at.angle) * off,
      y: at.y + Math.cos(at.angle) * off,
      angle: at.angle,
    });
  }
  const spot = (i: number) => spine[clamp(i, 0, PARTS)] as Spot;
  const left: Point[] = [];
  const right: Point[] = [];
  spine.forEach((p, i) => {
    const s = i / PARTS;
    const [before, after] = [spot(i - 1), spot(i + 1)];
    const angle = Math.atan2(before.y - after.y, before.x - after.x);
    // A thin neck, a full body, a long thin tail.
    const half =
      (shape.width / 2) * lerp(0.74, 1, clamp(s / 0.16)) * Math.min(1, ((1 - s) / 0.62) ** 0.72);
    const [dx, dy] = [-Math.sin(angle) * half, Math.cos(angle) * half];
    left.push([p.x + dx, p.y + dy]);
    right.push([p.x - dx, p.y - dy]);
  });
  const [nose, neck] = [spot(0), spot(2)];
  const start = left[0] as Point;
  return {
    body: `M${n(start[0])} ${n(start[1])}${through(left)}${through(right.reverse())}Z`,
    back: `M${n(nose.x)} ${n(nose.y)}${through(spine.slice(0, -6).map((p): Point => [p.x, p.y]))}`,
    x: nose.x,
    y: nose.y,
    angle: (Math.atan2(nose.y - neck.y, nose.x - neck.x) * 180) / Math.PI,
  };
}
