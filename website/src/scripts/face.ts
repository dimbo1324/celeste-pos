/**
 * The living face of the smiley (components/mate/Face.astro). Every part of it hangs on a spring and
 * follows what is asked of it, from the bottom up: a mood, a manner that lasts (it holds on to an edge,
 * covers its eyes, sleeps), a gesture that passes, the eyes, the lips while it speaks, a blink. The
 * numbers are in src/lib/face.ts, the gestures in src/data/acts.ts. While nothing moves nothing is
 * drawn: the breath is the browser's own work.
 */
import { ACTS, type ActName, MANNERS, MARKS, type Manner } from "../data/acts";
import {
  type Act,
  CHANNELS,
  type Mark,
  type Pose,
  REST,
  type Spring,
  drawFace,
  during,
  follow,
} from "../lib/face";
import type { Spot } from "../lib/room";
import { clamp, reducedMotion } from "./motion";

/** How each part follows: the eyes dart, the lids snap, the hands and the head swing a little. */
const BODY: Spring = [3.4, 0.46];
const HAND: Spring = [3.1, 0.6];
const SPRINGS: Partial<Record<keyof Pose, Spring>> = {
  smile: [2.1, 0.42],
  open: [4.6, 0.7],
  round: [4.2, 0.9],
  wide: [3.8, 0.62],
  smirk: [3, 0.6],
  tongue: [3.6, 0.55],
  left: [9, 0.95],
  right: [9, 0.95],
  squint: [5, 0.85],
  pupil: [4, 0.6],
  lookX: [7.5, 0.95],
  lookY: [7.5, 0.95],
  turnX: [2.4, 0.72],
  turnY: [2.6, 0.66],
  browLeft: [3.6, 0.5],
  browRight: [3.3, 0.5],
  worry: [3.4, 0.6],
  blush: [1.1, 1],
  lx: HAND,
  ly: HAND,
  lr: HAND,
  lk: [4.4, 0.8],
  rx: HAND,
  ry: HAND,
  rr: HAND,
  rk: [4.4, 0.8],
};
/** Below this nobody sees it move; degrees and px are bigger numbers than shares. */
const STILL: Partial<Record<keyof Pose, number>> = {
  tilt: 0.05,
  x: 0.04,
  y: 0.04,
  lx: 0.05,
  ly: 0.05,
  rx: 0.05,
  ry: 0.05,
  lr: 0.1,
  rr: 0.1,
};

const SHUT = 85; // ms the lids stay down in a blink
const TWICE = 0.16; // one blink in six is a double one
/** The eyes go all the way to a side for something this far off, px. */
const FAR = 120;
/** A word of its lips, ms, and how wide they open for it. */
const SYLLABLE = 118;
const LIPS = [0.42, 0.12, 0.5, 0.2, 0.34, 0.08, 0.46, 0.16];

export interface Face {
  /** The mood: -1 in tears .. 0 flat .. 1 glad. */
  feel: (mood: number) => void;
  readonly mood: () => number;
  /** A wide open smile, as long as it is on. */
  grin: (on: boolean) => void;
  /** What it goes on doing until it is told otherwise. */
  keep: (manner: Manner | null) => void;
  readonly manner: () => Manner | null;
  /** A gesture, now or `wait` ms from now. A new one takes the place of the last. */
  act: (name: ActName, wait?: number) => void;
  /** Is a gesture going on, other than the small beat of a key? */
  readonly busy: () => boolean;
  /** Looks at something: how far it is from its own middle, px. Null: wherever it likes. */
  look: (at: Spot | null) => void;
  /** Its lips move for `ms`. */
  talk: (ms: number) => void;
  /** Its nearer hand stretches out towards an angle; null: no more. */
  reach: (angle: number | null) => void;
  /** Something shakes it: px/s down or up. */
  push: (speed: number) => void;
  /** Awake it blinks and looks about; asleep nothing of it runs. */
  live: (on: boolean) => void;
}

/** `host` carries the classes of its state, `body` moves as a whole; both hold the face. */
export function makeFace(host: HTMLElement, body: HTMLElement): Face | null {
  const svg = host.querySelector<SVGSVGElement>("[data-mate-face]");
  const marks = svg?.querySelector<SVGGElement>('[data-face="marks"]');
  if (!svg || !marks) return null;
  const parts = new Map(
    [...svg.querySelectorAll<SVGElement>("[data-face]")].map((el) => [el.dataset.face, el]),
  );
  const looks = [...svg.querySelectorAll<SVGElement>("[data-mate-look]")];
  const reduce = reducedMotion();

  const now = Object.fromEntries(CHANNELS.map((key) => [key, { at: REST[key], v: 0 }])) as Record<
    keyof Pose,
    { at: number; v: number }
  >;
  now.smile.at = 1;

  let mood = 1;
  let grins = false;
  let manner: Manner | null = null;
  let since = 0;
  let act: { name: ActName; act: Act; from: number; shown: number } | null = null;
  let gaze: Spot | null = null;
  let glance: Spot = { x: 0, y: 0 };
  let speaking = { from: 0, until: 0 };
  let arm: number | null = null;
  let blink = 0;
  let alive = false;
  let frame = 0;
  let last = 0;

  // ---- what is asked of it ----
  const goal = (t: number): Pose => {
    const to: Pose = { ...REST };
    const joy = clamp(mood, 0, 1);
    to.smile = mood;
    to.blush = clamp(joy * 1.3 - 0.35);
    if (grins) Object.assign(to, { open: 0.86, squint: 0.12 });
    // The eyes go first, the head comes after them.
    const eyes = gaze ?? glance;
    to.lookX = eyes.x;
    to.lookY = eyes.y;
    to.turnX = eyes.x * 0.5;
    to.turnY = eyes.y * 0.42;
    if (manner) {
      const kept: Act = MANNERS[manner];
      Object.assign(to, during(kept, t - since));
    }
    if (arm !== null) {
      const [cx, cy] = [Math.cos(arm), Math.sin(arm)];
      if (cx >= 0)
        Object.assign(to, { rx: 29 + cx * 13, ry: 5 + cy * 17, rr: cy * 34 + 12, rk: 1.14 });
      else Object.assign(to, { lx: -29 + cx * 13, ly: 5 + cy * 17, lr: cy * -34 - 12, lk: 1.14 });
    }
    if (act) Object.assign(to, during(act.act, t - act.from));
    // It speaks, unless its mouth has something else to do.
    if (t < speaking.until && !(act && "open" in during(act.act, act.act.ms ?? 0))) {
      const lips = LIPS[Math.floor((t - speaking.from) / SYLLABLE) % LIPS.length] ?? 0;
      to.open = to.round > 0.5 ? to.open : lips * (0.7 + 0.3 * joy) * (grins ? 1.7 : 1);
    }
    if (blink && t - blink < SHUT) {
      to.left = Math.min(to.left, 0);
      to.right = Math.min(to.right, 0);
    }
    return to;
  };

  // ---- the drawing: only what has changed is written ----
  const written = new Map<string, string>();
  const put = (part: string, name: string, value: string) => {
    const key = `${part} ${name}`;
    if (written.get(key) === value) return;
    written.set(key, value);
    const el = parts.get(part);
    if (!el) return;
    if (name === "d" || name[0] === "r" || name[0] === "c") el.setAttribute(name, value);
    else el.style.setProperty(name, value);
  };
  const draw = () => {
    const pose = Object.fromEntries(CHANNELS.map((key) => [key, now[key].at])) as unknown as Pose;
    const d = drawFace(pose);
    (["left", "right"] as const).forEach((side, i) => {
      const eye = d.eyes[i as 0 | 1];
      const hand = d.hands[i as 0 | 1];
      put(side, "transform", eye.at);
      put(`${side}-white`, "d", eye.outline);
      put(`${side}-clip`, "d", eye.outline);
      put(`${side}-lid`, "d", eye.lid);
      put(`${side}-lash`, "d", eye.lash);
      put(`${side}-lash`, "opacity", eye.shut.toFixed(2));
      put(`${side}-pupil`, "transform", `scale(${eye.pupil})`);
      put(`${side}-brow`, "d", d.brows[i as 0 | 1]);
      put(`${side}-hand`, "transform", hand.at);
      put(`${side}-hand`, "opacity", hand.seen.toFixed(2));
      const look = looks[i];
      if (look && look.style.transform !== eye.look) look.style.transform = eye.look;
    });
    put("brows", "transform", d.browsAt);
    const m = d.mouth;
    put("mouth", "transform", m.at);
    for (const part of ["hollow", "edge", "lip", "mouth-clip"]) put(part, "d", m.outline);
    put("hollow", "opacity", m.hollow.toFixed(2));
    put("edge", "stroke-width", m.edge.toFixed(2));
    put("lip", "stroke-width", m.lip.toFixed(2));
    put("teeth", "d", m.upper);
    put("teeth", "stroke-width", m.teeth.toFixed(2));
    put("tongue", "cx", m.tongue.x.toFixed(2));
    put("tongue", "cy", m.tongue.y.toFixed(2));
    put("tongue", "rx", m.tongue.rx.toFixed(2));
    put("tongue", "ry", m.tongue.ry.toFixed(2));
    put("tongue-out", "d", m.out);
    put("dimples", "d", m.dimples);
    put("dimples", "opacity", m.dimple.toFixed(2));
    put("cheeks", "transform", d.cheeks.at);
    put("cheeks", "opacity", d.cheeks.blush.toFixed(2));
    if (body.style.transform !== d.body) body.style.transform = d.body;
  };

  /** A finger or an open hand: they change while the hand is small. */
  const points = () => {
    const doing: Act | null = act?.act.points ? act.act : manner ? MANNERS[manner] : null;
    for (const side of ["left", "right"] as const)
      parts
        .get(`${side}-hand`)
        ?.classList.toggle("points", doing?.points === side || doing?.points === "both");
  };

  let turn = 1;
  const fly = (mark: Mark) => {
    if (reduce) return;
    const sign = document.createElementNS("http://www.w3.org/2000/svg", "path");
    sign.setAttribute("d", MARKS[mark]);
    sign.setAttribute("class", `mark ${mark}`);
    turn = -turn;
    // A sigh and a z go up on one side, a tear and a star to both.
    const side = mark === "z" || mark === "bang" || mark === "what" ? 1 : turn;
    const wide = mark === "drop" ? 15 : mark === "bang" || mark === "what" ? 31 : 29;
    const from = mark === "drop" ? -6 : -16;
    const set = (name: string, value: string) => sign.style.setProperty(name, value);
    set("--x", `${side * (wide + Math.random() * 5)}px`);
    set("--y", `${from - Math.random() * 7}px`);
    set("--dx", `${side * (4 + Math.random() * 11)}px`);
    set("--r", `${side * (8 + Math.random() * 16)}deg`);
    sign.addEventListener("animationend", () => sign.remove());
    marks.append(sign);
  };
  let rounds = 0;
  /** The signs of what it does: each comes once, a manner brings its own back every round. */
  const signs = (t: number) => {
    if (act) {
      const all = act.act.marks ?? [];
      while (act.shown < all.length && (all[act.shown]?.[0] ?? 0) <= t - act.from)
        fly(all[act.shown++]?.[1] as Mark);
    }
    const kept: Act | null = manner ? MANNERS[manner] : null;
    if (!kept?.marks || !kept.round) return;
    const past = (t - since) / kept.round;
    const due = kept.marks.filter(([at]) => at <= (past % 1) * (kept.round ?? 1)).length;
    const count = Math.floor(past) * kept.marks.length + due;
    if (count > rounds) fly(kept.marks[(count - 1) % kept.marks.length]?.[1] as Mark);
    rounds = count;
  };

  // ---- time ----
  const tick = (t: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    if (act && t - act.from > (act.act.ms ?? 0)) {
      act = null;
      host.classList.remove("dizzy");
      points();
    }
    signs(t);
    const to = goal(t);
    let still = true;
    for (const key of CHANNELS) {
      const one = now[key];
      follow(one, to[key], SPRINGS[key] ?? BODY, dt);
      const near = STILL[key] ?? 0.004;
      if (Math.abs(to[key] - one.at) < near && Math.abs(one.v) < near * 8) {
        one.at = to[key];
        one.v = 0;
      } else still = false;
    }
    draw();
    const comes = manner && MANNERS[manner];
    const again = Boolean(comes && "round" in comes) || t < speaking.until;
    if (still && !act && !again && !(blink && t - blink < SHUT)) last = 0;
    else frame = requestAnimationFrame(tick);
  };
  const run = () => {
    if (reduce) {
      // Less motion: it is there at once, and stays.
      const to = goal(performance.now());
      for (const key of CHANNELS) now[key] = { at: to[key], v: 0 };
      draw();
    } else if (alive && !frame) frame = requestAnimationFrame(tick);
  };

  // ---- small life of its own ----
  let blinking = 0;
  let glancing = 0;
  const closeEyes = () => {
    blink = performance.now();
    run();
  };
  const plan = () => {
    clearTimeout(blinking);
    if (!alive || reduce) return;
    blinking = window.setTimeout(
      () => {
        if (!document.hidden) closeEyes();
        if (Math.random() < TWICE) window.setTimeout(closeEyes, 230);
        plan();
      },
      1700 + Math.random() * 4300,
    );
  };
  const wander = () => {
    clearTimeout(glancing);
    if (!alive || reduce) return;
    glancing = window.setTimeout(
      () => {
        // Half of the time it looks at the visitor.
        glance =
          Math.random() < 0.5
            ? { x: 0, y: 0 }
            : { x: Math.random() * 1.5 - 0.75, y: Math.random() * 1.1 - 0.5 };
        if (!gaze && !document.hidden) run();
        wander();
      },
      1100 + Math.random() * 3200,
    );
  };

  draw();
  let soon = 0;
  return {
    feel(to) {
      mood = to;
      run();
    },
    mood: () => mood,
    grin(on) {
      if (grins === on) return;
      grins = on;
      run();
    },
    keep(next) {
      if (manner === next) return;
      manner = next;
      since = performance.now();
      rounds = 0;
      points();
      run();
    },
    manner: () => manner,
    act(name, wait = 0) {
      if (reduce) return;
      clearTimeout(soon);
      const start = () => {
        act = { name, act: ACTS[name], from: performance.now(), shown: 0 };
        host.classList.toggle("dizzy", name === "dizzy");
        points();
        run();
      };
      if (wait) soon = window.setTimeout(start, wait);
      else start();
    },
    busy: () => Boolean(act && act.name !== "key" && act.name !== "wince"),
    look(at) {
      const was = gaze;
      if (at) {
        const far = Math.hypot(at.x, at.y) || 1;
        const k = Math.min(1, 0.25 + (0.75 * far) / FAR) / far;
        gaze = { x: at.x * k, y: at.y * k };
      } else gaze = null;
      // A long way for the eyes goes with a blink, as with people.
      if (was && gaze && Math.hypot(was.x - gaze.x, was.y - gaze.y) > 1.1 && Math.random() < 0.5)
        blink = performance.now();
      run();
    },
    talk(ms) {
      const t = performance.now();
      speaking = { from: t, until: t + ms };
      run();
    },
    reach(angle) {
      if (arm === angle) return;
      arm = angle;
      run();
    },
    push(speed) {
      now.y.v += speed;
      now.tilt.v += speed * 0.35;
      run();
    },
    live(on) {
      if (alive === on) return;
      alive = on;
      if (on) {
        plan();
        wander();
        run();
        return;
      }
      for (const timer of [blinking, glancing, soon]) clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = last = 0;
      act = null;
      gaze = null;
      arm = null;
      grins = false;
      speaking = { from: 0, until: 0 };
      host.classList.remove("dizzy");
      marks.replaceChildren();
    },
  };
}
