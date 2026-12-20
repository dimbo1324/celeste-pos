/**
 * The ink of a comic: the outline of a speech bubble, a thought and a shout, as SVG paths drawn around
 * a box of text. The box starts at 0,0; everything reaches a little outside it. The same seed gives
 * the same hand; two seeds shown in turn make the line live.
 */
import type { Side } from "./room";

export type Voice = "speech" | "thought" | "shout";

export interface Ink {
  /** The closed outline with its tail. */
  outline: string;
  /** What stands apart from it: the little clouds of a thought, the sparks beside a word. */
  apart: string;
}

type Point = readonly [number, number];

/** How far the ink of each voice reaches outside the box, in px. */
export const REACH: Readonly<Record<Voice, number>> = { speech: 13, thought: 14, shout: 27 };

/** A small generator of the same random numbers for the same seed (mulberry32). */
export function hand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);
const at = ([x, y]: Point) => `${f(x)} ${f(y)}`;

/** The way from the bubble to the one who speaks. */
const WAY: Readonly<Record<Side, Point>> = {
  above: [0, 1],
  below: [0, -1],
  left: [1, 0],
  right: [-1, 0],
};

/**
 * A soft box around the text (a superellipse), walked clockwise from the place of the tail: the
 * middle of its side, or `along` px from there.
 */
function around(w: number, h: number, side: Side, out: number, power: number, along = 0) {
  const a = w / 2 + out;
  const b = h / 2 + out;
  const [dx, dy] = WAY[side];
  const bow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
  // Where on the curve the tail is: the same curve, asked the other way round.
  const bent = (v: number) => Math.sign(v) * Math.abs(v) ** (power / 2);
  const start = dy
    ? Math.atan2(dy * Math.sqrt(1 - bent(along / a) ** 2), bent(along / a))
    : Math.atan2(bent(along / b), dx * Math.sqrt(1 - bent(along / b) ** 2));
  const points: Point[] = [];
  const N = 360;
  for (let i = 0; i <= N; i++) {
    const t = start + (i / N) * 2 * Math.PI;
    points.push([w / 2 + a * bow(Math.cos(t)), h / 2 + b * bow(Math.sin(t))]);
  }
  const lengths = [0];
  for (let i = 1; i <= N; i++) {
    const [p, q] = [points[i - 1] as Point, points[i] as Point];
    lengths.push((lengths[i - 1] as number) + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const length = lengths[N] as number;
  /** The point `s` px along the outline. */
  const walk = (s: number): Point => {
    const i = Math.max(
      1,
      lengths.findIndex((l) => l >= s),
    );
    const [p, q] = [points[i - 1] as Point, points[i] as Point];
    const [from, to] = [lengths[i - 1] as number, lengths[i] as number];
    const k = (s - from) / (to - from);
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  return { length, walk };
}

/** A smooth line through all the points (Catmull-Rom as Béziers). */
function through(points: readonly Point[]): string {
  let d = `M${at(points[0] as Point)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)] as Point;
    const p1 = points[i] as Point;
    const p2 = points[i + 1] as Point;
    const p3 = points[Math.min(points.length - 1, i + 2)] as Point;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${at(c1)} ${at(c2)} ${at(p2)}`;
  }
  return d;
}

/** A round dot as a path. */
const dot = ([x, y]: Point, r: number) =>
  `M${f(x - r)} ${f(y)} a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0 a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0Z`;

/** Three short strokes at the corner away from the speaker: the word has just been said. */
function sparks(w: number, h: number, side: Side): string {
  const left = side === "left";
  const low = side === "below";
  const x = left ? 4 : w - 4;
  const y = low ? h - 2 : 2;
  return [0.16, 0.5, 0.84]
    .map((k) => {
      const a = (Math.PI / 2) * k;
      const dx = Math.cos(a) * (left ? -1 : 1);
      const dy = Math.sin(a) * (low ? 1 : -1);
      const [from, to] = k === 0.5 ? [13, 23] : [14, 21];
      return `M${f(x + dx * from)} ${f(y + dy * from)} L${f(x + dx * to)} ${f(y + dy * to)}`;
    })
    .join(" ");
}

/**
 * Draws the bubble around a `w` × `h` box. `tail` is how far from the box its tip reaches towards the
 * speaker on that `side`; `along` moves the tail from the middle of the side, to a speaker who stands
 * nearer to one end of a long bubble.
 */
export function ink(
  voice: Voice,
  w: number,
  h: number,
  side: Side,
  tail: number,
  seed: number,
  along = 0,
): Ink {
  const next = hand(seed);
  const shake = (by: number) => (next() - 0.5) * 2 * by;
  const [dx, dy] = WAY[side];
  const root: Point = [
    w / 2 + (dx * w) / 2 + (dy ? along : 0),
    h / 2 + (dy * h) / 2 + (dx ? along : 0),
  ];
  const tip: Point = [root[0] + dx * tail, root[1] + dy * tail];

  if (voice === "shout") {
    const { length, walk } = around(w, h, side, 4, 3.2, along);
    const spikes = Math.max(11, Math.round(length / 44));
    const points: Point[] = [];
    for (let i = 0; i < spikes; i++) {
      const [x, y] = walk((i / spikes) * length);
      // The spike that points at the speaker is the longest.
      if (i === 0) points.push(tip);
      else {
        const away = Math.hypot(x - w / 2, y - h / 2);
        const reach = 13 + next() * 13;
        points.push([x + ((x - w / 2) / away) * reach, y + ((y - h / 2) / away) * reach]);
      }
      points.push(walk(((i + 0.5 + shake(0.08)) / spikes) * length));
    }
    return { outline: `M${points.map(at).join(" L")}Z`, apart: "" };
  }

  if (voice === "thought") {
    const { length, walk } = around(w, h, side, 5, 3, along);
    const puffs = Math.max(7, Math.round(length / 40));
    let d = `M${at(walk(0))}`;
    let before = walk(0);
    for (let i = 1; i <= puffs; i++) {
      const to = i === puffs ? walk(0) : walk(((i + shake(0.14)) / puffs) * length);
      const r = Math.hypot(to[0] - before[0], to[1] - before[1]) * 0.56;
      d += ` A${f(r)} ${f(r)} 0 0 1 ${at(to)}`;
      before = to;
    }
    const step = (k: number): Point => [root[0] + dx * tail * k, root[1] + dy * tail * k];
    return { outline: `${d}Z`, apart: `${dot(step(0.66), 4.6)} ${dot(step(1), 2.6)}` };
  }

  const { length, walk } = around(w, h, side, 5, 3.1, along);
  const gap = 11; // half of the foot of the tail
  const count = 20;
  const line = Array.from({ length: count }, (_, i): Point => {
    const [x, y] = walk(gap + (i / (count - 1)) * (length - 2 * gap));
    const still = i === 0 || i === count - 1;
    return still ? [x, y] : [x + shake(1.1), y + shake(1.1)];
  });
  const [first, last] = [line[0] as Point, line[count - 1] as Point];
  // The tail leans a little to one side, as a quick hand draws it.
  const lean: Point = [tip[0] + dy * 7, tip[1] + dx * 7];
  const out = (p: Point, k: number): Point => [p[0] + dx * tail * k, p[1] + dy * tail * k];
  return {
    outline: `${through(line)} Q${at(out(last, 0.3))} ${at(lean)} Q${at(out(first, 0.62))} ${at(first)}Z`,
    apart: sparks(w, h, side),
  };
}

/**
 * A scrap of paper torn by hand around a `w` × `h` box: no two are alike. It always covers the whole box
 * and reaches some 4 to 22 px outside it. The number of curves never changes, so one scrap can turn
 * into the next.
 */
export function scrap(w: number, h: number, random: () => number): string {
  const { length, walk } = around(w, h, "above", 5, 4.4);
  const count = 17;
  // Some are soft and wavy, some sharp and ragged.
  const soft = random() * 0.85;
  const wild = 8 + random() * 9;
  const points = Array.from({ length: count }, (_, i): Point => {
    const [x, y] = walk(((i + (random() - 0.5) * 0.5 + 0.5) / count) * length);
    const away = Math.hypot(x - w / 2, y - h / 2);
    const reach = 2 + (i % 2 ? random() * 4 : 5 + random() * wild);
    return [x + ((x - w / 2) / away) * reach, y + ((y - h / 2) / away) * reach];
  });
  const p = (i: number) => points[(i + count) % count] as Point;
  let d = `M${at(p(0))}`;
  for (let i = 0; i < count; i++) {
    const [a, b, c2, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const k = soft / 5;
    d += ` C${at([b[0] + (c2[0] - a[0]) * k, b[1] + (c2[1] - a[1]) * k])} ${at([c2[0] - (e[0] - b[0]) * k, c2[1] - (e[1] - b[1]) * k])} ${at(c2)}`;
  }
  return `${d}Z`;
}
