/**
 * A stretched string: the line of the first screen and the rope of the languages. A wave runs along
 * it and comes back from its ends, its resting shape goes from flat to a smile, a hand holds it down
 * at one place, and what lies on it presses it down.
 */
import { clamp, lerp } from "../scripts/motion.ts";

/** Parts of the string: fine enough for the fastest wave. */
const PARTS = 48;
/** How soon the whole string comes to rest, and how much sooner its small ripples do. */
const CALM = 2.1;
const FRICTION = 130;
/** How the resting shape goes from flat to a smile: turns in a second, and how it settles. */
const BEND = 2 * Math.PI * 1.9;
const SETTLE = 0.42;

/** The held line: a point at its lowest, not a curve. `k` is where on the line, `at` where it is held. */
export function tent(k: number, at: number): number {
  const u = Math.min(
    1.2,
    k < at ? (at - k) / Math.max(0.01, at) : (k - at) / Math.max(0.01, 1 - at),
  );
  return lerp(1 - u * u, Math.max(0, 1 - u) ** 1.12, 0.85);
}

/** The smile, 1 deep in the middle. */
const smile = (k: number) => 1 - (2 * k - 1) ** 2;

export interface Held {
  /** Where on the line, 0..1, and how far down. */
  readonly at: number;
  readonly deep: number;
}

export function stringed() {
  let width = 1;
  let level = 0;
  let waves = 4; // how often a wave runs over the whole string in a second
  const u = new Float64Array(PARTS + 1); // how far each part is from the resting shape
  const v = new Float64Array(PARTS + 1);
  const load = new Float64Array(PARTS + 1);
  const bend = { now: 0, speed: 0, to: 0 };
  let hold: Held | null = null;

  const between = (values: Float64Array, k: number) => {
    const at = clamp(k) * PARTS;
    const i = Math.min(PARTS - 1, Math.floor(at));
    return lerp(values[i] as number, values[i + 1] as number, at - i);
  };
  /** The height of the line at `x`, px from the top of the stage. */
  const line = (x: number) => {
    const k = x / width;
    return level + bend.now * smile(k) + (hold ? hold.deep * tent(k, hold.at) : 0) + between(u, k);
  };

  return {
    line,
    /** The height it comes to rest at. */
    rest: (x: number) => level + bend.to * smile(x / width),
    /** How fast it moves at `x`, px/s, down is above zero. */
    speed: (x: number) => between(v, x / width) + bend.speed * smile(x / width),
    /** How steep it is at `x`, looked at over `reach` px: above zero it goes down to the right. */
    slope: (x: number, reach: number) => (line(x + reach / 2) - line(x - reach / 2)) / reach,
    get bend() {
      return bend.now;
    },
    get held() {
      return hold;
    },
    /** Whether anything about it still moves. */
    get moves() {
      let most = 0;
      for (const speed of v) most = Math.max(most, Math.abs(speed));
      return (
        most > 6 || Math.abs(bend.speed) > 3 || Math.abs(bend.to - bend.now) > 0.2 || hold !== null
      );
    },
    size(next: { width: number; level: number; waves: number }) {
      ({ width, level, waves } = next);
    },
    /** The resting shape: 0 flat, or a smile this deep. At once, or on the way there. */
    shape(deep: number, now = false) {
      bend.to = deep;
      if (now) Object.assign(bend, { now: deep, speed: 0 });
    },
    /** Holds the line `deep` px down at `x`. */
    hold(x: number, deep: number) {
      hold = { at: clamp(x / width, 0.02, 0.98), deep };
    },
    /** Lets it go: from here on the held shape is a wave. */
    release() {
      if (hold)
        for (let i = 1; i < PARTS; i++)
          u[i] = (u[i] as number) + hold.deep * tent(i / PARTS, hold.at);
      hold = null;
    },
    /** Something runs over the string: a small wave starts there. */
    flick(x: number, speed: number) {
      const at = Math.round(clamp(x / width, 0.06, 0.94) * PARTS);
      for (let i = -2; i <= 2; i++)
        v[at + i] = (v[at + i] as number) + speed * (1 - Math.abs(i) / 3);
    },
    /** What lies at `x`, `reach` px wide, presses with this force on the parts under it. */
    press(x: number, reach: number, force: number) {
      const at = clamp(x / width) * PARTS;
      const wide = Math.max(1.5, (reach / width) * PARTS);
      let share = 0;
      for (let i = 1; i < PARTS; i++) share += Math.max(0, 1 - Math.abs(i - at) / wide);
      for (let i = 1; i < PARTS; i++)
        load[i] = (Math.max(0, 1 - Math.abs(i - at) / wide) / share) * force * PARTS;
    },
    /** Every wave dies at once. */
    calm() {
      u.fill(0);
      v.fill(0);
      hold = null;
    },
    step(dt: number) {
      bend.speed += (BEND ** 2 * (bend.to - bend.now) - 2 * SETTLE * BEND * bend.speed) * dt;
      bend.now += bend.speed * dt;
      // Every part is pulled straight by its neighbours.
      const pull = (waves * PARTS) ** 2;
      const held = hold ? Math.round(hold.at * PARTS) : 0;
      let [before, own] = [0, 0]; // speeds of the parts as they were
      for (let i = 1; i < PARTS; i++) {
        before = own;
        own = v[i] as number;
        const here = u[i] as number;
        v[i] =
          own +
          dt *
            (pull * ((u[i - 1] as number) - 2 * here + (u[i + 1] as number)) +
              FRICTION * (before - 2 * own + (v[i + 1] as number)) -
              2 * CALM * own +
              (load[i] as number));
      }
      if (held) v[held] = 0;
      for (let i = 1; i < PARTS; i++) u[i] = (u[i] as number) + (v[i] as number) * dt;
      if (held) u[held] = (u[held] as number) * Math.exp(-40 * dt);
      load.fill(0);
    },
  };
}
