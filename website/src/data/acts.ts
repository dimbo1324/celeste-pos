/**
 * What the smiley can do with its face and hands, as data: a gesture takes a moment and passes, a manner
 * goes on until it is told to stop. The numbers are those of `Pose` in src/lib/face.ts; springs run
 * from one key to the next, so a key only says where to go. Times are in ms.
 */
import { type Act, type Pose, beat } from "../lib/face.ts";

/** Both hands up at the sides. */
const UP = { lx: -35, ly: -14, lr: -14, lk: 1, rx: 35, ry: -14, rr: 14, rk: 1 };

/** A finger that points: it goes to and fro at the end of the arm. */
const there = (
  hand: "left" | "right",
  to: Partial<Pose>,
  near: Partial<Pose>,
  far: Partial<Pose>,
) =>
  ({
    ms: 2600,
    points: hand,
    keys: [
      [0, { browLeft: 2.5, browRight: 2.5, ...to, ...near }],
      ...beat(220, 190, 11, far, near),
    ],
  }) satisfies Act;

export const ACTS = {
  /** A hello with the right hand. */
  wave: {
    ms: 1750,
    keys: [
      [0, { rx: 36, ry: -4, rr: -12, rk: 1.08, tilt: 5, browLeft: 2, browRight: 2 }],
      ...beat(170, 170, 8, { rr: 27 }, { rr: -15 }),
    ],
  },
  hop: {
    ms: 640,
    keys: [
      [0, { tall: 0.84, y: 2 }],
      [120, { tall: 1.17, y: -13 }],
      [330, { tall: 0.88, y: 0 }],
      [450, { tall: 1.05 }],
      [540, { tall: 1 }],
    ],
  },
  /** Two jumps with both hands up: the best news there is. */
  cheer: {
    ms: 1500,
    keys: [
      [0, { tall: 0.82, y: 3, lk: 1, rk: 1, lx: -30, ly: 16, rx: 30, ry: 16 }],
      [130, { ...UP, tall: 1.18, y: -15, open: 0.95, squint: 0.3, browLeft: 3, browRight: 3 }],
      [350, { tall: 0.86, y: 0 }],
      [480, { tall: 1.15, y: -11, lr: 14, rr: -14 }],
      [700, { tall: 0.9, y: 0, lr: -16, rr: 16 }],
      [820, { tall: 1.03 }],
      [920, { tall: 1, lr: 10, rr: -10 }],
      [1100, { lr: -14, rr: 14 }],
    ],
    marks: [
      [150, "star"],
      [260, "star"],
      [520, "star"],
      [640, "star"],
    ],
  },
  nod: {
    ms: 640,
    keys: [
      [0, { turnY: 1, y: 2 }],
      [150, { turnY: -0.3, y: -1 }],
      [300, { turnY: 0.8, y: 2 }],
      [450, { turnY: 0, y: 0 }],
    ],
  },
  shake: {
    ms: 900,
    keys: [...beat(0, 150, 5, { turnX: -0.9 }, { turnX: 0.9 }), [750, { turnX: 0 }]],
  },
  /** A hand on the heart and a bow. */
  bow: {
    ms: 1500,
    keys: [
      [0, { rx: 7, ry: 27, rr: -62, rk: 1 }],
      [260, { turnY: 1.3, y: 5, tilt: 3, left: 0, right: 0, tall: 0.95 }],
      [950, { turnY: 0, y: 0, tilt: 0, left: 1, right: 1, tall: 1 }],
    ],
  },
  /** Something does not look right to it. */
  doubt: {
    ms: 1500,
    keys: [
      [0, { tilt: -12, browRight: 4.6, browLeft: -1.2, smirk: -0.5, wide: 0.8 }],
      [260, { left: 0.72 }],
      [900, { left: 1 }],
    ],
    marks: [[120, "what"]],
  },
  /** A finger at the chin, the eyes on the ceiling. */
  wonder: {
    ms: 2300,
    points: "right",
    keys: [
      [0, { rx: 11, ry: 28, rr: -24, rk: 1, tilt: -7, browRight: 4, browLeft: 1, wide: 0.7 }],
      [0, { lookX: 0.7, lookY: -0.9, smirk: 0.5 }],
      ...beat(500, 170, 6, { ry: 25.5 }, { ry: 28 }),
      [1000, { lookX: -0.6, lookY: -0.9 }],
      [1650, { lookX: 0, lookY: 0 }],
    ],
  },
  /** A hand behind the ear. */
  listen: {
    ms: 1900,
    keys: [
      [0, { rx: 34, ry: -5, rr: 14, rk: 1.12, tilt: 12, turnX: -0.5, x: 3 }],
      [0, { browLeft: 2, browRight: 4.2, lookX: -0.2, lookY: 0 }],
      ...beat(420, 210, 5, { rx: 32 }, { rx: 34.5 }),
    ],
  },
  /** Music to its ears: the eyes shut, from side to side. */
  music: {
    ms: 2300,
    keys: [
      [0, { squint: 1, blush: 1, tilt: 8, x: 2 }],
      ...beat(280, 290, 6, { tilt: -9, x: -3, y: -2.5 }, { tilt: 9, x: 3, y: 0 }),
      [2050, { tilt: 0, x: 0, y: 0 }],
    ],
    marks: [
      [60, "note"],
      [560, "note"],
      [1100, "note"],
      [1600, "note"],
    ],
  },
  clap: {
    ms: 1500,
    keys: [
      [0, { ly: 26, ry: 26, lr: 26, rr: -26, lk: 1, rk: 1, lx: -15, rx: 15, open: 0.8 }],
      ...beat(150, 105, 11, { lx: -5, rx: 5, y: -1.5 }, { lx: -14, rx: 14, y: 0.5 }),
    ],
  },
  wink: {
    ms: 950,
    keys: [
      [140, { right: 0, smirk: 0.75, tilt: 5, browRight: -1.6, browLeft: 1.5 }],
      [640, { right: 1 }],
    ],
  },
  /** A finger touches it. */
  giggle: {
    ms: 1300,
    keys: [
      [0, { squint: 1, open: 0.8, blush: 1, tilt: -7 }],
      ...beat(0, 85, 13, { y: -2.6, tall: 1.05 }, { y: 1.4, tall: 0.95 }),
      [520, { tilt: 7 }],
      [1120, { y: 0, tall: 1, tilt: 0 }],
    ],
  },
  /** And again and again: it laughs till it cries. */
  roar: {
    ms: 2100,
    keys: [
      [0, { squint: 1, open: 1, blush: 1, lx: -10, ly: 28, lr: 40, lk: 1 }],
      [0, { rx: 10, ry: 28, rr: -40, rk: 1 }],
      ...beat(0, 90, 21, { y: -3.4, tall: 1.07 }, { y: 2, tall: 0.93 }),
      ...beat(0, 360, 5, { tilt: -13 }, { tilt: 13 }),
      [1900, { y: 0, tall: 1, tilt: 0 }],
    ],
    marks: [
      [250, "drop"],
      [600, "drop"],
      [950, "drop"],
      [1300, "drop"],
    ],
  },
  /** Too much of it: the head goes round. */
  dizzy: {
    ms: 2700,
    keys: [
      [0, { open: 0.3, round: 0.5, wide: 0.6, smile: -0.1, browLeft: 3, browRight: 1, blush: 0.7 }],
      ...beat(
        0,
        170,
        15,
        { turnX: 0.9, turnY: 0, tilt: 9 },
        { turnX: 0, turnY: 0.9, tilt: 0 },
        { turnX: -0.9, turnY: 0, tilt: -9 },
        { turnX: 0, turnY: -0.9, tilt: 0 },
      ),
      [2550, { turnX: 0, turnY: 0, tilt: 0 }],
    ],
    marks: [
      [200, "star"],
      [800, "star"],
      [1400, "star"],
      [2000, "star"],
    ],
  },
  /** The tongue out, one eye shut. */
  tease: {
    ms: 1500,
    keys: [
      [0, { tongue: 1, smile: 0.9, open: 0.1, left: 0.15, tilt: -9, squint: 0.15, blush: 1 }],
      ...beat(420, 150, 5, { tongue: 0.75 }, { tongue: 1 }),
      [1280, { tongue: 0, open: 0 }],
    ],
  },
  /** The back of a hand over the forehead: that was close. */
  wipe: {
    ms: 1700,
    keys: [
      [0, { rx: -17, ry: -21, rr: -44, rk: 1.05, left: 0.12, right: 0.12, worry: 0.9, tilt: -4 }],
      [260, { rx: -3, ry: -23, rr: -20 }],
      [430, { rx: 13, ry: -22, rr: 4 }],
      [600, { rx: 32, ry: -15, rr: 30 }],
      [720, { open: 0.36, round: 1, wide: 0.28, tall: 0.95, y: 2 }],
      [1150, { open: 0, round: 0, wide: 1, tall: 1, y: 0, left: 1, right: 1, worry: 0, tilt: 0 }],
    ],
    marks: [[560, "drop"]],
  },
  /** Wipes its tears, first one eye, then the other. */
  sniff: {
    ms: 2000,
    keys: [
      [0, { lx: -10, ly: 0, lr: 26, lk: 1, left: 0, worry: 0.6 }],
      [300, { lx: -17, ly: 2 }],
      [560, { lx: -31, ly: 22, lk: 0.5, left: 1, rx: 10, ry: 0, rr: -26, rk: 1, right: 0 }],
      [860, { rx: 17, ry: 2 }],
      [1150, { rx: 31, ry: 22, rk: 0.5, right: 1, tall: 1.07, y: -2 }],
      [1500, { tall: 0.96, y: 1.5 }],
      [1750, { tall: 1, y: 0, worry: 0 }],
    ],
  },
  yawn: {
    ms: 2700,
    keys: [
      [0, { left: 0.55, right: 0.55, turnY: -0.3 }],
      [280, { open: 0.5, round: 0.8, wide: 0.55 }],
      [560, { open: 1, round: 0.9, wide: 0.54, left: 0, right: 0, turnY: -1, tall: 1.07 }],
      [600, { browLeft: 4, browRight: 4 }],
      [820, { rx: 13, ry: 16, rr: -26, rk: 1.05 }],
      [1750, { open: 0.15, tall: 1, turnY: 0.1, browLeft: 0, browRight: 0 }],
      [1950, { open: 0, left: 0.5, right: 0.5, rk: 0.5, rx: 31, ry: 22 }],
      [2150, { open: 0.14 }],
      [2320, { open: 0 }],
    ],
  },
  /** Woken up, or taken by surprise. */
  start: {
    ms: 950,
    keys: [
      [0, { y: -15, tall: 1.2, left: 1.25, right: 1.25, pupil: 0.55, browLeft: 6, browRight: 6 }],
      [0, { open: 0.62, round: 0.9, wide: 0.46, lx: -34, ly: -2, lr: -10, lk: 1 }],
      [0, { rx: 34, ry: -2, rr: 10, rk: 1 }],
      [190, { y: 0, tall: 0.86 }],
      [310, { tall: 1 }],
    ],
    marks: [[0, "bang"]],
  },
  /** That many words, or that much money: it is impressed. */
  wow: {
    ms: 1400,
    keys: [
      [0, { left: 1.2, right: 1.2, pupil: 1.28, open: 0.55, round: 1, wide: 0.38 }],
      [0, { browLeft: 5, browRight: 5, y: -4, tall: 1.05 }],
      [1050, { open: 0, round: 0, wide: 1, y: 0, tall: 1 }],
    ],
  },
  /** Both palms up: who knows. */
  shrug: {
    ms: 1700,
    keys: [
      [0, { lx: -35, ly: 10, lr: -64, lk: 1.05, rx: 35, ry: 10, rr: 64, rk: 1.05 }],
      [0, { y: -3.5, tall: 1.06, browLeft: 5, browRight: 5, tilt: 7, smirk: 0.4, wide: 0.8 }],
      [1200, { y: 0, tall: 1, tilt: 0 }],
    ],
  },
  /** It has all the time in the world. */
  whistle: {
    ms: 2700,
    keys: [
      [0, { open: 0.34, round: 1, wide: 0.2, browLeft: 3, browRight: 3, lookY: -0.8 }],
      ...beat(
        0,
        640,
        4,
        { tilt: 6, lookX: 0.8, turnX: 0.4 },
        { tilt: -6, lookX: -0.8, turnX: -0.4 },
      ),
      ...beat(200, 210, 11, { wide: 0.16 }, { wide: 0.24 }),
      [2560, { tilt: 0, turnX: 0 }],
    ],
    marks: [
      [120, "note"],
      [700, "note"],
      [1350, "note"],
      [1950, "note"],
    ],
  },
  /** Look there: to the right, to the left, up. */
  right: there(
    "right",
    { ry: 6, rr: 84, rk: 1.15, lookX: 1, turnX: 0.6, tilt: 4 },
    { rx: 33 },
    { rx: 38 },
  ),
  left: there(
    "left",
    { ly: 6, lr: -84, lk: 1.15, lookX: -1, turnX: -0.6, tilt: -4 },
    { lx: -33 },
    { lx: -38 },
  ),
  up: there(
    "right",
    { rx: 31, rr: 4, rk: 1.15, lookY: -1, turnY: -0.6, tilt: -3 },
    { ry: -6 },
    { ry: -11 },
  ),
  /** Somebody types: a small beat for every key. */
  key: {
    ms: 170,
    keys: [
      [0, { y: -2.6, tall: 1.03 }],
      [80, { y: 0, tall: 1 }],
    ],
  },
  /** Something is being rubbed out: it winces with every letter. */
  wince: {
    ms: 420,
    keys: [
      [0, { left: 0.35, right: 0.35, worry: 1, tall: 0.95, y: 1.5, wide: 0.75 }],
      [170, { tall: 1, y: 0 }],
    ],
  },
  /** Reads what is written, line after line. */
  read: {
    ms: 2200,
    keys: [
      [0, { left: 0.86, right: 0.86, browLeft: 1, browRight: 1 }],
      ...beat(0, 340, 6, { lookX: -0.75, lookY: 0.2 }, { lookX: 0.75, lookY: 0.3 }),
    ],
  },
} satisfies Record<string, Act>;

export type ActName = keyof typeof ACTS;

/** Somebody wants to go: wide eyes, small pupils, a cry. */
const FRIGHT = {
  left: 1.24,
  right: 1.24,
  pupil: 0.62,
  browLeft: 5,
  browRight: 5,
  worry: 0.9,
  open: 0.95,
  round: 0.85,
  wide: 0.46,
  smile: -0.2,
  blush: 0,
  squint: 0,
};
/** Both hands on an edge below it, the fingers over it. */
const HOLD = { lx: -27, ly: 30, lr: 184, lk: 0.92, rx: 27, ry: 30, rr: 176, rk: 0.92 };

export const MANNERS = {
  grips: { keys: [[0, HOLD]] },
  scared: {
    keys: [[0, { ...FRIGHT, lx: -25, ly: 9, lr: 12, lk: 1.05, rx: 25, ry: 9, rr: -12, rk: 1.05 }]],
  },
  /** Frightened, and it will not let go of the edge. */
  clings: { keys: [[0, { ...FRIGHT, ...HOLD }]] },
  /** A phone number is a private thing: it covers its eyes. Now and then a finger moves aside. */
  peek: {
    round: 5200,
    keys: [
      [0, { lx: -12.5, ly: -6, lr: 7, lk: 1.42, rx: 12.5, ry: -6, rr: -7, rk: 1.42 }],
      [0, { left: 0, right: 0, tilt: 0, turnY: 0.2, turnX: 0 }],
      [2700, { rx: 17, ry: 3, rr: 14, right: 1, lookX: -0.3, tilt: 4 }],
      [3250, { lookX: 0.4 }],
      [3650, { rx: 12.5, ry: -6, rr: -7, right: 0, lookX: 0, tilt: 0 }],
    ],
  },
  /** Asleep: slow breath, and what one hears in a comic. */
  sleep: {
    round: 3600,
    keys: [
      [0, { left: 0, right: 0, turnY: 0.7, turnX: 0.15, tilt: 9, browLeft: -1, browRight: -1 }],
      [0, { open: 0.12, round: 1, wide: 0.22, smile: 0.4, tall: 0.965, y: 2.5 }],
      [1700, { tall: 1.045, y: 0, open: 0.3 }],
    ],
    marks: [
      [1750, "z"],
      [2350, "z"],
    ],
  },
  /** Not a word now: a finger at the lips. */
  shush: {
    points: "right",
    keys: [
      [0, { rx: 1.5, ry: 19, rr: -5, rk: 1.08, open: 0.16, round: 1, wide: 0.24, tilt: -4 }],
      [0, { browLeft: 3, browRight: 3 }],
    ],
  },
  /** One of these two: a finger of each hand at the button below it, in turn. */
  choose: {
    round: 2200,
    points: "both",
    keys: [
      [0, { lx: -27, ly: 27, lr: 190, lk: 1.15, rx: 27, ry: 21, rr: 170, rk: 1 }],
      [
        0,
        { lookX: -0.7, lookY: 0.95, turnX: -0.5, turnY: 0.4, tilt: -6, browLeft: 3, browRight: 1 },
      ],
      ...beat(170, 170, 4, { ly: 23 }, { ly: 28 }),
      [850, { ly: 21, lk: 1, lookX: 0, lookY: 0, turnX: 0, turnY: 0, tilt: 0 }],
      [1100, { rx: 27, ry: 27, rk: 1.15, browLeft: 1, browRight: 3 }],
      [1100, { lookX: 0.7, lookY: 0.95, turnX: 0.5, turnY: 0.4, tilt: 6 }],
      ...beat(1270, 170, 4, { ry: 23 }, { ry: 28 }),
      [1950, { ry: 21, rk: 1, lookX: 0, lookY: 0, turnX: 0, turnY: 0, tilt: 0 }],
    ],
  },
} satisfies Record<string, Act>;

export type Manner = keyof typeof MANNERS;

/** The signs, as paths around 0,0. */
export const MARKS = {
  note: "M3 5 a3.3 2.6 -20 1 1 -0.01 -0.4 V-7.500 Q8.500 -5.500 7.200 -0.500",
  z: "M-3.400 -4 H3.400 L-3.400 4 H3.400",
  bang: "M-1.900 -8 H1.900 L0.900 2 H-0.900Z M0 5.200 a1.500 1.500 0 1 0 0.010 0Z",
  what: "M-3.800 -4.800 C-3.800 -9.800 3.800 -9.800 3.800 -4.800 C3.800 -1.800 0 -1.600 0 2 M0 6 V6.200",
  star: "M0 -6 Q0.900 -0.900 6 0 Q0.900 0.900 0 6 Q-0.900 0.900 -6 0 Q-0.900 -0.900 0 -6Z",
  drop: "M0 -4.600 C2.900 -0.600 3.200 1.500 1.900 3 C0.800 4.300 -0.800 4.300 -1.900 3 C-3.200 1.500 -2.900 -0.600 0 -4.600Z",
} as const;
