/**
 * The face of the smiley as numbers (components/mate/Face.astro draws it): a pose goes in, the paths of
 * the picture come out. The picture is 76 × 60 around 0,0 and y goes down. The head has no outline,
 * so a turn of it is told by its parts: what lies nearer to the eye of the visitor moves further.
 * Nothing here knows the page; src/scripts/face.ts brings it to life.
 */
import { clamp, lerp } from "../scripts/motion.ts";

export interface Pose {
  /** The line of the mouth: -1 in tears, 0 flat, 1 a smile. */
  smile: number;
  /** The mouth open, 0..1; `round` makes an "o" of it, `wide` is its width. */
  open: number;
  round: number;
  wide: number;
  /** One corner of the mouth higher than the other, -1..1. */
  smirk: number;
  /** The tongue out, 0..1. */
  tongue: number;
  /** The lids of the left and of the right eye: 0 shut, 1 open, a little more in surprise. */
  left: number;
  right: number;
  /** The cheeks push the lower lids up, 0..1: eyes that laugh. */
  squint: number;
  pupil: number;
  /** Where it looks and where the head is turned, -1..1 each way. */
  lookX: number;
  lookY: number;
  turnX: number;
  turnY: number;
  /** All of it: a tilt in degrees, a step in px, and how tall it is stretched. */
  tilt: number;
  x: number;
  y: number;
  tall: number;
  /** The brows, px up, and their inner ends: up in worry, down in a frown. */
  browLeft: number;
  browRight: number;
  worry: number;
  blush: number;
  /** The left and the right hand: place, turn in degrees, size. At half their size they are gone. */
  lx: number;
  ly: number;
  lr: number;
  lk: number;
  rx: number;
  ry: number;
  rr: number;
  rk: number;
}

/** Awake, calm, looking at the visitor, its hands out of sight. */
export const REST: Readonly<Pose> = {
  smile: 0,
  open: 0,
  round: 0,
  wide: 1,
  smirk: 0,
  tongue: 0,
  left: 1,
  right: 1,
  squint: 0,
  pupil: 1,
  lookX: 0,
  lookY: 0,
  turnX: 0,
  turnY: 0,
  tilt: 0,
  x: 0,
  y: 0,
  tall: 1,
  browLeft: 0,
  browRight: 0,
  worry: 0,
  blush: 0,
  lx: -31,
  ly: 22,
  lr: 0,
  lk: 0.5,
  rx: 31,
  ry: 22,
  rr: 0,
  rk: 0.5,
};

export const CHANNELS = Object.keys(REST) as (keyof Pose)[];

export interface Eye {
  /** The white of it, its upper lid, and the line it is when it is shut. */
  outline: string;
  lid: string;
  lash: string;
  /** 0 open .. 1 shut. */
  shut: number;
  /** How far the turn of the head moves it, and how far the pupil goes in it. */
  at: string;
  look: string;
  pupil: string;
}

export interface Drawing {
  eyes: readonly [left: Eye, right: Eye];
  brows: readonly [left: string, right: string];
  browsAt: string;
  mouth: {
    /** Both lips, closed; the upper one alone, to hang the teeth on. */
    outline: string;
    upper: string;
    at: string;
    hollow: number;
    /** The widths of its three strokes. */
    edge: number;
    lip: number;
    teeth: number;
    /** The tongue inside, and the one that is out. */
    tongue: { x: number; y: number; rx: number; ry: number };
    out: string;
    dimples: string;
    dimple: number;
  };
  cheeks: { at: string; blush: number };
  hands: readonly [left: Hand, right: Hand];
  /** The whole of it. */
  body: string;
}

export interface Hand {
  at: string;
  seen: number;
}

const f = (n: number) => n.toFixed(2);
const move = (x: number, y: number) => `translate(${f(x)}px, ${f(y)}px)`;

/** The middle of an eye, and half of its width and height. */
const EYE = { x: 12, y: -9, w: 6.6, h: 7.6 };
/** One curve that is as high as this times its control points: half of an ellipse. */
const BOW = 4 / 3;

function eye(side: -1 | 1, p: Pose): Eye {
  const lid = side < 0 ? p.left : p.right;
  const wide = lid > 1 ? 1 + (lid - 1) * 0.8 : 1;
  // The eye on the side it turns to is seen at an angle.
  const w = EYE.w * (1 - 0.17 * clamp(side * p.turnX)) * (1 + (wide - 1) * 0.5);
  const open = clamp(lid);
  // The upper lid comes down past the middle; the lower one stays, unless the cheeks push it up.
  const up = lerp(lerp(-3.3, EYE.h, open), 4.6, p.squint) * wide;
  const down = lerp(lerp(3.7, EYE.h, open), -3.9, p.squint) * wide;
  const [l, r] = [side * EYE.x - w, side * EYE.x + w];
  const y = EYE.y + p.squint * 1.8;
  const [a, b] = [y - up * BOW, y + down * BOW];
  const middle = y - ((up - down) / 2) * BOW;
  const bow = (to: number) => `C${f(l)} ${f(to)} ${f(r)} ${f(to)} ${f(r)} ${f(y)}`;
  const lids = `M${f(l)} ${f(y)} ${bow(a)}`;
  return {
    outline: `${lids} C${f(r)} ${f(b)} ${f(l)} ${f(b)} ${f(l)} ${f(y)}Z`,
    lid: lids,
    lash: `M${f(l)} ${f(y)} ${bow(middle)}`,
    shut: clamp(1.8 - (up + down) / 2.6),
    at: move(p.turnX * 3.2 - side * Math.abs(p.turnX) * 0.7, p.turnY * 2.6),
    look: move(p.lookX * 2.5, p.lookY * 3.1),
    pupil: f(p.pupil),
  };
}

function brow(side: -1 | 1, p: Pose): string {
  const joy = clamp(p.smile, 0, 1.2);
  const grief = clamp(-p.smile);
  const lift = side < 0 ? p.browLeft : p.browRight;
  // An arch when it is glad, the inner ends up when it is sad.
  const outer = -19.6 - joy * 0.8 + grief * 2.8 - lift;
  const inner = -19.6 - joy * 0.8 - grief * 3.4 - lift - p.worry * 3.2;
  const top = -21.4 - joy * 4.4 - grief * 0.6 - lift * 1.35 - p.worry * 1.4;
  return `M${f(19.5 * side)} ${f(outer)} Q${f(12.5 * side)} ${f(top)} ${f(5.5 * side)} ${f(inner)}`;
}

function mouth(p: Pose): Drawing["mouth"] {
  const open = clamp(p.open);
  const grief = clamp(-p.smile);
  const joy = clamp(p.smile, 0, 1.2);
  // Shut it is one line; open, the corners come in a little, and an "o" is no smile any more.
  const w = 21 * p.wide * (1 - 0.14 * open * (1 - p.round));
  const o = p.round * clamp(open * 4);
  const ends = lerp(8 - 5 * p.smile * clamp(p.wide, 0.4, 1), 13, o);
  const [left, right] = [ends + 3 * p.smirk, ends - 3 * p.smirk];
  const deep = lerp(8 + 21 * p.smile * clamp(p.wide, 0.3, 1.1), ends, o);
  const line = (end: number) => end + (2 / 3) * (deep - end);
  // A wail is a grin upside down.
  const high = lerp(lerp(3.3, -13.5, grief), -12.8, p.round);
  const low = lerp(lerp(26.7, 5, grief), 14.6, p.round);
  const above = (end: number) => lerp(line(end), end + high, open);
  const below = (end: number) => lerp(line(end), end + low, open);
  const parts = clamp(open * 3);
  const a = w * lerp(1 / 3, 1, p.round * parts);
  const b = w * lerp(1 / 3, lerp(0.92, 1, p.round), parts);
  const upper = `M${f(-w)} ${f(left)} C${f(-a)} ${f(above(left))} ${f(a)} ${f(above(right))} ${f(w)} ${f(right)}`;
  // The middle of the lower lip: there the tongue comes out.
  const lip = ends / 4 + (below(ends) * 3) / 4;
  const t = clamp(p.tongue);
  const tip = lip + 11 * t;
  const y = ends - 1;
  const [near, far] = [w - 1.4, w + 4.5];
  const fold = (s: -1 | 1, dy: number) =>
    `M${f(far * s)} ${f(y + dy + 1.5)} Q${f((near + 4) * s)} ${f(y + dy - 3.4)} ${f(near * s)} ${f(y + dy - 4)}`;
  return {
    outline: `${upper} C${f(b)} ${f(below(right))} ${f(-b)} ${f(below(left))} ${f(-w)} ${f(left)}Z`,
    upper,
    at: move(p.turnX * 2.6, p.turnY * 2.3),
    hollow: clamp(open * 6),
    edge: lerp(7.4, 5.6, clamp(open * 2)),
    lip: lerp(4, 2.8, clamp(open * 2)),
    teeth: 12.5 * open * (1 - 0.8 * p.round) * (1 - 0.7 * grief),
    tongue: { x: p.turnX * 1.5, y: lip - 0.5, rx: w * 0.52, ry: 7.4 * open },
    out: t
      ? `M-4.4 ${f(lip - 1)} C-5.6 ${f(lip + 7 * t)} -3.4 ${f(tip)} 0 ${f(tip)} C3.4 ${f(tip)} 5.6 ${f(lip + 7 * t)} 4.4 ${f(lip - 1)} M0 ${f(lip)} V${f(lip + 6 * t)}`
      : "",
    dimples: `${fold(-1, 3 * p.smirk)} ${fold(1, -3 * p.smirk)}`,
    dimple: clamp(joy * 1.6 - 0.6) * clamp(1 - open * 3) * clamp(p.wide * 4 - 3),
  };
}

/** From a pose to everything that is drawn. */
export function drawFace(p: Pose): Drawing {
  const hand = (x: number, y: number, turn: number, k: number): Hand => ({
    at: `${move(x, y)} rotate(${f(turn)}deg) scale(${f(k)})`,
    seen: clamp((k - 0.52) * 5),
  });
  return {
    eyes: [eye(-1, p), eye(1, p)],
    brows: [brow(-1, p), brow(1, p)],
    browsAt: move(p.turnX * 3.7, p.turnY * 3),
    mouth: mouth(p),
    cheeks: {
      at: move(p.turnX * 2, 3 - 3 * clamp(p.smile, 0, 1.2) + p.turnY * 2),
      blush: clamp(p.blush),
    },
    hands: [hand(p.lx, p.ly, p.lr, p.lk), hand(p.rx, p.ry, p.rr, p.rk)],
    // It keeps its size: what grows taller grows thinner.
    body: `${move(p.x, p.y)} rotate(${f(p.tilt)}deg) scale(${f(1 / p.tall)}, ${f(p.tall)})`,
  };
}

/** How a channel follows its goal: turns in a second, and how much of a swing is damped (1: none). */
export type Spring = readonly [speed: number, damping: number];

/** One step of a damped spring: `v` is how fast it goes. Long steps are cut into short ones. */
export function follow(
  now: { at: number; v: number },
  goal: number,
  [speed, damping]: Spring,
  dt: number,
): void {
  const w = 2 * Math.PI * speed;
  const parts = Math.max(1, Math.ceil(dt * w * 4));
  const h = dt / parts;
  for (let i = 0; i < parts; i++) {
    now.v += ((goal - now.at) * w * w - 2 * damping * w * now.v) * h;
    now.at += now.v * h;
  }
}

/** Something the face does: what changes and when. A key holds until a later one names it again. */
export interface Act {
  /** How long it takes, ms; a manner has none and goes on until it is told to stop. */
  ms?: number;
  /** A manner that comes round: its keys start again after this long, ms. */
  round?: number;
  keys: readonly (readonly [at: number, pose: Partial<Pose>])[];
  /** The hand points with a finger instead of being open. */
  points?: "left" | "right" | "both";
  /** Signs that fly up from it, and when. */
  marks?: readonly (readonly [at: number, mark: Mark])[];
}

export type Mark = "note" | "z" | "bang" | "what" | "star" | "drop";

/** What an act asks for at `t` ms. */
export function during(act: Act, t: number): Partial<Pose> {
  const now = act.round ? t % act.round : t;
  const pose: Partial<Pose> = {};
  for (const [at, part] of act.keys) if (at <= now) Object.assign(pose, part);
  return pose;
}

/** The same keys again and again: `poses` in turn, `times` in all. */
export function beat(
  from: number,
  every: number,
  times: number,
  ...poses: readonly Partial<Pose>[]
): [number, Partial<Pose>][] {
  return Array.from({ length: times }, (_, i) => [
    from + i * every,
    poses[i % poses.length] as Partial<Pose>,
  ]);
}
